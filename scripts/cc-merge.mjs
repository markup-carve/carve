// Merges the clause cases of two branches case by case, during a merge or rebase that stopped on
// spec/0.2/conformance/clause-cases/ or gave two cases one id. Cases already on the target branch keep their ids;
// a case the moving side added under an id the target already uses gets the next free id, and references to it are
// rewritten in the files the moving side changed. A moving branch from before the split still holds the single
// clause-cases.json; its cases land in the split files.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CASES_DIR, caseNumber, parseCases, renderCaseFile, writeCaseFiles } from './clause-cases.mjs'

export const SINGLE_FILE = 'spec/0.2/conformance/clause-cases.json'

export const isCaseFile = (path) => path === SINGLE_FILE || path.startsWith(`${CASES_DIR}/`)

const formatId = (n, width) => `CC-${String(n).padStart(width, '0')}`

const byId = (cases) => new Map(cases.map((entry) => [entry.id, entry]))

function takeAdded(entry, target, state) {
  const { result, renames } = state
  if (target.get(entry.id)?.body === entry.body) return
  if (!target.has(entry.id)) {
    result.set(entry.id, entry)
    return
  }
  const id = formatId(state.next++, state.width)
  renames[entry.id] = id
  result.set(id, { ...entry, id, body: entry.body.replace(`"id": "${entry.id}"`, `"id": "${id}"`) })
}

function takeKnown(entry, before, target, { result, conflicts }) {
  if (entry.body === before.body) return
  const kept = target.get(entry.id)
  if (!kept) conflicts.push(`${entry.id}: changed on the moving side, removed on the target`)
  else if (kept.body === before.body) result.set(entry.id, entry)
  else if (kept.body !== entry.body) conflicts.push(`${entry.id}: changed on both sides`)
}

// base: the common ancestor, keep: the target branch, move: the side whose new ids yield. Each is a list of
// parseCases entries; so is `cases` in the result, the target's order first and the moving side's new cases last.
export function mergeCases(base, keep, move) {
  const [before, target, moved] = [byId(base), byId(keep), byId(move)]
  const numbers = [...keep, ...move].map(({ id }) => caseNumber(id))
  const state = {
    result: new Map(target),
    renames: {},
    conflicts: [],
    next: numbers.reduce((a, b) => Math.max(a, b), 0) + 1,
    width: keep.reduce((a, { id }) => Math.min(a, id.length - 3), Infinity),
  }
  for (const entry of move) {
    if (before.has(entry.id)) takeKnown(entry, before.get(entry.id), target, state)
    else takeAdded(entry, target, state)
  }
  for (const [id, { body }] of before) {
    if (moved.has(id) || !target.has(id)) continue
    if (target.get(id).body === body) state.result.delete(id)
    else state.conflicts.push(`${id}: removed on the moving side, changed on the target`)
  }
  if (state.conflicts.length) return { conflicts: state.conflicts, renames: {}, cases: null }
  return { conflicts: [], renames: state.renames, cases: [...state.result.values()] }
}

/** The text of each case file, and null for a file of `names` that no longer holds a case. */
export function caseFiles(cases, names = []) {
  const files = new Map([...names].map((name) => [name, []]))
  for (const { file, body } of cases) files.set(file, [...(files.get(file) ?? []), body])
  return new Map([...files].map(([name, bodies]) => [name, bodies.length ? renderCaseFile(bodies) : null]))
}

// Rewrites CC ids in text in one pass, so a chain of renames never applies twice.
export function rewriteIds(text, renames) {
  const keys = Object.keys(renames)
  if (!keys.length) return text
  const re = new RegExp(`\\b(${keys.map((k) => k.replace('-', '\\-')).join('|')})\\b`, 'g')
  return text.replace(re, (m) => renames[m])
}

function git(args, cwd) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 1 << 28 })
}

const lines = (text) => text.split('\n').filter(Boolean)

/** The cases of a commit in either layout. */
export function casesAt(rev, root) {
  const files = lines(git(['ls-tree', '-r', '--name-only', rev, '--', CASES_DIR, SINGLE_FILE], root))
  if (!files.length) return []
  // One `git cat-file --batch` for all files: a `git show` per file takes seconds.
  const out = execFileSync('git', ['cat-file', '--batch'], { cwd: root, maxBuffer: 1 << 28, input: files.map((f) => `${rev}:${f}\n`).join('') })
  const cases = []
  for (let at = 0; at < out.length;) {
    const headerEnd = out.indexOf(10, at)
    const size = Number(out.toString('utf8', at, headerEnd).split(' ')[2])
    cases.push(...parseCases(out.toString('utf8', headerEnd + 1, headerEnd + 1 + size)))
    at = headerEnd + 1 + size + 1
  }
  return cases
}

/** The commits of the merge or rebase in progress: `keep` is the side whose ids stay. */
function sides(root) {
  const gitDir = git(['rev-parse', '--absolute-git-dir'], root).trim()
  if (existsSync(join(gitDir, 'rebase-merge')) || existsSync(join(gitDir, 'rebase-apply'))) {
    return { base: 'REBASE_HEAD^', keep: 'HEAD', move: 'REBASE_HEAD' }
  }
  if (!existsSync(join(gitDir, 'MERGE_HEAD'))) throw new Error('no rebase or merge in progress')
  const base = git(['merge-base', 'HEAD', 'MERGE_HEAD'], root).trim()
  const flag = process.argv.find((a) => a.startsWith('--keep='))?.slice(7)
  const target = process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'origin/main'
  const inTarget = (rev) => {
    try { git(['merge-base', '--is-ancestor', rev, target], root); return true } catch { return false }
  }
  if (flag === 'theirs' || (!flag && inTarget('MERGE_HEAD'))) return { base, keep: 'MERGE_HEAD', move: 'HEAD' }
  if (flag === 'ours' || (!flag && inTarget('HEAD'))) return { base, keep: 'HEAD', move: 'MERGE_HEAD' }
  throw new Error(`neither side is in ${target}; pass --keep=ours or --keep=theirs`)
}

// Ids are rewritten only in files the moving side changed and the target did not:
// in a file both sides changed, a target reference to the old id would be redirected.
function rewriteReferences(root, { base, keep, move }, renames) {
  const changed = (from, to) => lines(git(['diff', '--name-only', from, to], root)).filter((f) => !isCaseFile(f))
  const keepFiles = new Set(changed(git(['merge-base', move, keep], root).trim(), keep))
  const manual = []
  for (const file of changed(base, move)) {
    const path = join(root, file)
    if (!existsSync(path)) continue
    const before = readFileSync(path, 'utf8')
    const after = rewriteIds(before, renames)
    if (after === before) continue
    if (keepFiles.has(file)) manual.push(file)
    else writeFileSync(path, after)
  }
  return manual
}

// The files this merge changes. Any other file stays as it is, so an edit there and a file no commit holds survive.
function changedFiles(cases, sides, directory) {
  const before = sides.map((side) => caseFiles(side))
  return new Map([...caseFiles(cases, before.flatMap((side) => [...side.keys()]))].filter(([name, text]) =>
    before.some((side) => (side.get(name) ?? null) !== text) || !existsSync(join(directory, name))))
}

/** The files the merge would write or remove although they hold uncommitted work. */
function localWork(root, files) {
  const paths = (...args) => git([...args, '-z', '--', CASES_DIR, SINGLE_FILE], root).split('\0').filter(Boolean)
  const unmerged = new Set(paths('diff', '--name-only', '--diff-filter=U'))
  const local = [...paths('diff', '--name-only'), ...paths('ls-files', '--others')]
  return [...new Set(local)].filter((path) => {
    const name = path.slice(CASES_DIR.length + 1)
    if (unmerged.has(path) || (path !== SINGLE_FILE && !files.has(name))) return false
    const text = existsSync(join(root, path)) ? readFileSync(join(root, path), 'utf8') : null
    return text !== (files.get(name) ?? null)
  })
}

function main() {
  const root = git(['rev-parse', '--show-toplevel']).trim()
  const commits = sides(root)
  if (!git(['ls-tree', commits.keep, '--', CASES_DIR], root)) throw new Error(`the target has no ${CASES_DIR}/`)
  const sideCases = [casesAt(commits.keep, root), casesAt(commits.move, root)]
  const { conflicts, renames, cases } = mergeCases(casesAt(commits.base, root), ...sideCases)
  if (conflicts.length) {
    console.error(`cc-merge: ${conflicts.length} case(s) need a manual merge:\n  ${conflicts.join('\n  ')}`)
    process.exit(2)
  }
  // The working tree may hold conflict markers, so the files are written from the merged cases.
  const directory = join(root, CASES_DIR)
  mkdirSync(directory, { recursive: true })
  const files = changedFiles(cases, sideCases, directory)
  const local = localWork(root, files)
  if (local.length) throw new Error(`uncommitted changes would be lost, commit or move them first:\n  ${local.join('\n  ')}`)
  writeCaseFiles(files, directory)
  git(['rm', '--quiet', '-f', '--ignore-unmatch', SINGLE_FILE], root)
  const manual = Object.keys(renames).length ? rewriteReferences(root, commits, renames) : []
  if (manual.length) console.log(`cc-merge: both sides changed ${manual.join(', ')}; rewrite the renamed ids there by hand`)
  const pairs = Object.entries(renames)
  console.log(pairs.length ? `cc-merge: renumbered ${pairs.map(([a, b]) => `${a} -> ${b}`).join(', ')}` : 'cc-merge: no renumbering needed')
  console.log(`cc-merge: ${CASES_DIR}/ written; check other conflicted files, then git add`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main() } catch (error) { console.error(`cc-merge: ${error.message}`); process.exit(64) }
}
