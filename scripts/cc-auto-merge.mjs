// Run after main moves. A separate automation token is required: pushes made with
// GITHUB_TOKEN do not start the pull_request checks on the updated head.
import { execFileSync, spawnSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
import { isCaseFile, rewriteIds } from './cc-merge.mjs'
import { CASES_DIR } from './clause-cases.mjs'

export function onlyCaseConflicts(paths) {
  return paths.every(isCaseFile)
}

/** Two new cases with one id in different files merge without a conflict, so a PR that touches cases is always read. */
export function shouldInspect(pr) {
  return pr.mergeable === 'CONFLICTING' || pr.mergeable === 'UNKNOWN' || (pr.files ?? []).some(({ path }) => isCaseFile(path))
}

export function renamesFromLog(log) {
  const line = log.split('\n').find((part) => part.startsWith('cc-merge: renumbered '))
  if (!line) return {}
  return Object.fromEntries([...line.matchAll(/(CC-\d+) -> (CC-\d+)/g)].map((match) => [match[1], match[2]]))
}

function run(command, args, cwd, env) {
  return execFileSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 1 << 26 }).trim()
}

function attempt(pr, root, env) {
  if (pr.headRepositoryOwner?.login !== env.GITHUB_REPOSITORY.split('/')[0] || pr.isCrossRepository) return
  const dir = mkdtempSync(join(tmpdir(), `cc-auto-${pr.number}-`))
  const repo = `https://github.com/${env.GITHUB_REPOSITORY}.git`
  run('git', ['clone', '--quiet', '--no-checkout', repo, dir], root, env)
  run('git', ['fetch', '--quiet', 'origin', `refs/pull/${pr.number}/head:refs/remotes/origin/pr-head`], dir, env)
  run('git', ['checkout', '--quiet', '-B', `cc-auto-${pr.number}`, 'origin/pr-head'], dir, env)
  const merge = spawnSync('git', ['merge', '--no-commit', '--no-ff', 'origin/main'], { cwd: dir, env, encoding: 'utf8' })
  const paths = run('git', ['diff', '--name-only', '--diff-filter=U'], dir, env).split('\n').filter(Boolean)
  if (!onlyCaseConflicts(paths)) return
  const result = spawnSync('node', [join(root, 'scripts/cc-merge.mjs'), '--keep=theirs', '--base=origin/main'], { cwd: dir, env, encoding: 'utf8' })
  if (result.status !== 0 || result.stdout.includes('both sides changed')) return
  if (merge.status === 0 && !Object.keys(renamesFromLog(result.stdout)).length) return // GitHub can merge this PR as is
  run('git', ['add', '-u'], dir, env)
  run('git', ['add', '--', CASES_DIR], dir, env)
  if (run('git', ['diff', '--name-only', '--diff-filter=U'], dir, env)) return
  run('npm', ['ci', '--no-audit', '--no-fund'], dir, env)
  run('npm', ['run', 'spec2:data'], dir, env)
  run('node', ['scripts/spec2-conformance.mjs', '--check'], dir, env)
  const renames = renamesFromLog(result.stdout)
  const body = pr.body ?? ''
  run('git', ['-c', 'user.name=carve-cc-merge', '-c', 'user.email=cc-merge@users.noreply.github.com', 'commit', '-m', `Merge main and renumber clause cases for #${pr.number}`], dir, env)
  // A normal push fails if the contributor changed the branch during validation.
  run('git', ['push', 'origin', `HEAD:refs/heads/${pr.headRefName}`], dir, env)
  const currentBody = JSON.parse(run('gh', ['pr', 'view', String(pr.number), '--repo', env.GITHUB_REPOSITORY, '--json', 'body'], root, env)).body ?? ''
  const updated = currentBody === body ? rewriteIds(currentBody, renames) : currentBody
  if (updated !== currentBody) run('gh', ['pr', 'edit', String(pr.number), '--repo', env.GITHUB_REPOSITORY, '--body', updated], root, env)
  const pairs = Object.entries(renames).map(([a, b]) => `${a} -> ${b}`).join(', ')
  const bodyNote = currentBody === body ? '' : ' The PR body changed during validation, so its IDs were left for the author to update.'
  run('gh', ['pr', 'comment', String(pr.number), '--repo', env.GITHUB_REPOSITORY, '--body', `Automatic clause-case merge after main moved. ${pairs || 'No IDs changed.'}${bodyNote}`], root, env)
}

function main() {
  if (!process.env.CC_MERGE_TOKEN) throw new Error('CC_MERGE_TOKEN is required so updated PR checks run')
  const env = { ...process.env, GH_TOKEN: process.env.CC_MERGE_TOKEN }
  const root = run('git', ['rev-parse', '--show-toplevel'], process.cwd(), env)
  run('gh', ['auth', 'setup-git'], root, env)
  const selected = new Map()
  for (let poll = 0; poll < 3; poll++) {
    const prs = JSON.parse(run('gh', ['pr', 'list', '--repo', env.GITHUB_REPOSITORY, '--state', 'open', '--limit', '200', '--json', 'number,body,headRefName,headRepositoryOwner,isCrossRepository,mergeable,files'], root, env))
    for (const pr of prs.filter((item) => item.mergeable !== 'UNKNOWN' && shouldInspect(item))) selected.set(pr.number, pr)
    if (poll === 2 || !prs.some((item) => item.mergeable === 'UNKNOWN')) {
      for (const pr of prs.filter((item) => item.mergeable === 'UNKNOWN')) selected.set(pr.number, pr)
    }
    if (!prs.some((item) => item.mergeable === 'UNKNOWN')) break
    if (poll < 2) spawnSync('sleep', ['20'])
  }
  for (const pr of selected.values()) {
    try { attempt(pr, root, env) } catch (error) { console.error(`#${pr.number}: ${error.message}`); process.exitCode = 1 }
  }
}

if (process.argv[1] && import.meta.url === new URL(`file://${process.argv[1]}`).href) main()
