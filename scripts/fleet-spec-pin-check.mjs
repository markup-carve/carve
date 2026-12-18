#!/usr/bin/env node
// Compare all three engine pins at origin/main (default), --ref <revision>,
// or --ref worktree (the index). --no-fetch uses local refs.
// --report-divergence makes disagreement informational, never read errors.

import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const argv = process.argv.slice(2)
const ref = (() => {
  const i = argv.indexOf('--ref')
  if (i === -1) return 'origin/main'
  const value = argv[i + 1]
  if (!value) {
    console.error('--ref requires a revision (or the word `worktree`)')
    process.exit(2)
  }
  return value
})()
const doFetch = !argv.includes('--no-fetch') && ref === 'origin/main'
const reportDivergence = argv.includes('--report-divergence')

const SPEC_REMOTE = /(?:^|[/:])markup-carve\/carve(\.git)?$/
const SPEC_BRANCH = process.env.SPEC_DEFAULT_BRANCH ?? 'main'

/* ------------------------------------------------------------------ repos */

function siblingRoots() {
  const roots = [resolve(repoRoot, '..')]
  try {
    const common = execFileSync(
      'git',
      ['-C', repoRoot, 'rev-parse', '--path-format=absolute', '--git-common-dir'],
      { encoding: 'utf8' },
    ).trim()
    if (common) roots.push(resolve(common, '../..'))
  } catch {
    /* not a git checkout; the plain sibling guess stands */
  }
  return roots
}

function engineDir(name, override) {
  if (override) return override
  for (const root of siblingRoots()) {
    const candidate = join(root, name)
    if (existsSync(candidate)) return candidate
  }
  return join(siblingRoots()[0], name)
}

const ENGINES = [
  { name: 'carve-js', dir: engineDir('carve-js', process.env.CARVE_JS_DIR) },
  { name: 'carve-rs', dir: engineDir('carve-rs', process.env.CARVE_RS_DIR) },
  { name: 'carve-php', dir: engineDir('carve-php', process.env.CARVE_PHP_DIR) },
]

/* -------------------------------------------------------------- spec side */

function spec(args) {
  return execFileSync('git', ['-C', repoRoot, ...args], { encoding: 'utf8' }).trim()
}

// A FAILED FETCH IS NOT THE SAME FINDING ON BOTH SIDES, so they are handled
// separately rather than under one warning.
//
// Here, a stale tip only moves the DISTANCES and the reachability assertion. It
// cannot turn a divergent fleet into a passing one, because agreement is decided
// by comparing the engines with each other. So it warns and says the numbers may
// understate.
//
// In an ENGINE it is fatal: a stale `origin/main` there shows a pin that engine
// no longer has, and three stale refs that happen to match would approve a
// release the live fleet does not support. That is collected in `fetchFailed`
// below and reported as a finding.
function fetchBranch(dir, branch, deepen = false) {
  const destination = `+refs/heads/${branch}:refs/remotes/origin/${branch}`
  const options = deepen ? ['--unshallow'] : []
  execFileSync('git', ['-C', dir, 'fetch', '--quiet', ...options, 'origin', destination], { stdio: 'ignore' })
}

const fetchFailed = []
if (doFetch) {
  try {
    fetchBranch(repoRoot, SPEC_BRANCH, spec(['rev-parse', '--is-shallow-repository']) === 'true')
  } catch {
    console.error(`  ! could not fetch origin/${SPEC_BRANCH} here - distances are measured against whatever is local, and may understate`)
  }
}

// `origin/main` is what a release run measures against. A checkout that has no
// such remote-tracking ref - a detached CI checkout, a clone of a fork - still
// has the history, so fall back rather than refusing to run, and SAY which ref
// answered. A distance measured against a different ref is a different number,
// and a reader who cannot see which one was used cannot tell.
let tip
let tipRef = `origin/${SPEC_BRANCH}`
for (const candidate of [`origin/${SPEC_BRANCH}`, SPEC_BRANCH, 'HEAD']) {
  try {
    tip = spec(['rev-parse', `${candidate}^{commit}`])
    tipRef = candidate
    break
  } catch {
    /* try the next one */
  }
}
if (!tip) {
  console.error(`cannot resolve origin/${SPEC_BRANCH}, ${SPEC_BRANCH} or HEAD in ${repoRoot}; this script must run from a spec checkout.`)
  process.exit(2)
}

const historyHint = spec(['rev-parse', '--is-shallow-repository']) === 'true'
  ? 'shallow spec history may be incomplete, fetch full history'
  : 'verify the spec commit and its ancestry'

const describe = (sha) => {
  try {
    if (spec(['cat-file', '-t', sha]) !== 'commit') return null
    const [date, subject] = spec(['log', '-1', '--format=%cs%x00%s', sha]).split('\0')
    return { date, subject }
  } catch {
    return null
  }
}

const countBetween = (from, to) => Number(spec(['rev-list', '--count', `${from}..${to}`]))

/* ------------------------------------------------------------ engine side */

const manifests = {
  'carve-php': { path: 'spec/PINNED', pattern: /^carve[ \t]+([a-f0-9]{40})[ \t]+spec\/\d+\.\d+$/ },
  'carve-rs': { path: 'spec-data/SOURCE_COMMIT', pattern: /^([a-f0-9]{40})$/ },
}

function readPin({ name, dir }) {
  const git = (...args) => execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8' }).trim()
  const index = ref === 'worktree'
  const entry = path => index ? git('ls-files', '-s', '--', path) : git('ls-tree', ref, '--', path)
  const blob = path => git('show', `${index ? '' : ref}:${path}`)

  // A malformed manifest must never fall back to an older gitlink.
  const manifest = manifests[name]
  if (manifest && entry(manifest.path)) {
    const { path, pattern } = manifest
    const sha = blob(path).match(pattern)?.[1]
    if (!sha) throw new Error(`invalid spec pin in ${path}`)
    return { sha, path }
  }

  const path = specSubmodulePath(blob('.gitmodules'))
  const sha = entry(path).match(/^160000 (?:commit )?([0-9a-f]{40})(?: 0)?\t/)?.[1]
  if (!sha) throw new Error(`no submodule gitlink at '${path}'`)
  return { sha, path }
}

function specSubmodulePath(modules) {
  let current = null
  const paths = new Map()
  const urls = new Map()
  for (const line of modules.split('\n')) {
    const section = line.match(/^\s*\[submodule\s+"(.+)"\]\s*$/)
    if (section) {
      current = section[1]
      continue
    }
    if (!current) continue
    const entry = line.match(/^\s*(path|url)\s*=\s*(.+?)\s*$/)
    if (!entry) continue
    ;(entry[1] === 'path' ? paths : urls).set(current, entry[2])
  }
  for (const [name, url] of urls) {
    if (SPEC_REMOTE.test(url)) {
      const path = paths.get(name)
      if (path) return path
    }
  }
  throw new Error('no submodule in .gitmodules points at markup-carve/carve')
}

const checkoutRoots = new Set()

function pinOf(engine) {
  if (!existsSync(engine.dir)) {
    return new Error(`no checkout at ${engine.dir} (set ${engine.name.replace('-', '_').toUpperCase()}_DIR)`)
  }
  const worktree = ref === 'worktree'
  const at = worktree ? 'the index' : ref
  if (doFetch) {
    try {
      fetchBranch(engine.dir, 'main')
    } catch {
      fetchFailed.push(engine.name)
    }
  }
  try {
    const root = execFileSync('git', ['-C', engine.dir, 'rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
    if (checkoutRoots.has(root)) return new Error(`duplicate engine checkout at ${root}`)
    checkoutRoots.add(root)
    return readPin(engine)
  } catch (error) {
    return new Error(`${at} unreadable in ${engine.dir}: ${String(error.message).split('\n')[0]}`)
  }
}

/* -------------------------------------------------------------- exemption */

// Overridable so a test can hand the check an exemption file of its own instead
// of writing to the repository's, which a concurrent test run would see.
const EXEMPT_FILE = process.env.FLEET_PIN_EXEMPT_FILE ?? join(repoRoot, '.fleet-pin-exempt')
const EXEMPT_NAME = process.env.FLEET_PIN_EXEMPT_FILE ? EXEMPT_FILE : '.fleet-pin-exempt'

function exemptions() {
  if (!existsSync(EXEMPT_FILE)) return { rows: [], errors: [] }
  const rows = []
  const errors = []
  const seen = new Set()
  const lines = readFileSync(EXEMPT_FILE, 'utf8').split('\n')
  for (const [i, raw] of lines.entries()) {
    const line = raw.trim()
    if (!line || line.startsWith('#')) continue
    const match = line.match(/^([a-z0-9-]+)@([0-9a-f]{7,40})\s*:\s*(\S.*)$/)
    if (!match) {
      errors.push(`${EXEMPT_NAME}:${i + 1}: expected \`<repo>@<sha>: <reason>\`, got \`${line}\``)
      continue
    }
    const [, repo, sha, reason] = match
    if (!ENGINES.some((e) => e.name === repo)) {
      errors.push(`${EXEMPT_NAME}:${i + 1}: '${repo}' is not one of ${ENGINES.map((e) => e.name).join(', ')}`)
      continue
    }
    if (seen.has(repo)) {
      errors.push(`${EXEMPT_NAME}:${i + 1}: '${repo}' is listed twice, so one of the two reasons is silently discarded`)
      continue
    }
    seen.add(repo)
    rows.push({ repo, sha, reason, line: i + 1 })
  }
  return { rows, errors }
}

/* ----------------------------------------------------------------- report */

const short = (sha) => sha.slice(0, 8)
const pad = (s, n) => String(s).padEnd(n)

const measured = ENGINES.map((engine) => ({ ...engine, pin: pinOf(engine) }))
const { rows: exempt, errors: exemptErrors } = exemptions()

let failed = 0
const say = (s = '') => console.log(s)

say(`FLEET SPEC PIN CHECK - engines at ${ref}, distances against ${tipRef} (${short(tip)})`)
say()

for (const error of exemptErrors) {
  say(`  [FAIL] ${error}`)
  failed += 1
}
if (exemptErrors.length > 0) say()

for (const name of fetchFailed) {
  say(
    `  [FAIL] could not fetch origin/main in ${name} - its remote-tracking ref may name a pin ` +
      'that engine no longer has, so the fleet was read from a cache. Fix the network, or pass ' +
      '--no-fetch and say in the release notes that the verdict is from local refs.',
  )
  failed += 1
}
if (fetchFailed.length > 0) say()

const width = Math.max(...measured.map((m) => m.name.length))
const readable = []

for (const m of measured) {
  if (m.pin instanceof Error) {
    say(`  [FAIL] ${pad(m.name, width)}  UNREADABLE  ${m.pin.message}`)
    failed += 1
    continue
  }
  const info = describe(m.pin.sha)
  if (!info) {
    say(`  [FAIL] ${pad(m.name, width)}  ${short(m.pin.sha)}  not a commit in this repository - ${historyHint}`)
    failed += 1
    continue
  }
  let behind
  try {
    behind = countBetween(m.pin.sha, tip)
  } catch {
    behind = null
  }
  const onMain = (() => {
    try {
      execFileSync('git', ['-C', repoRoot, 'merge-base', '--is-ancestor', m.pin.sha, tip], { stdio: 'ignore' })
      return true
    } catch {
      return false
    }
  })()
  if (!onMain) {
    say(`  [FAIL] ${pad(m.name, width)}  ${short(m.pin.sha)}  NOT reachable from ${tipRef} - ${historyHint}`)
    failed += 1
    continue
  }
  readable.push({ ...m, sha: m.pin.sha, path: m.pin.path, behind, info })
  say(`         ${pad(m.name, width)}  ${short(m.pin.sha)}  ${info.date}  ${behind} behind ${tipRef}  (${m.pin.path})`)
}
say()

const exemptFor = new Map(exempt.map((row) => [row.repo, row]))
const applied = []

for (const row of exempt) {
  const engine = readable.find((m) => m.name === row.repo)
  if (!engine) {
    say(`  [FAIL] .fleet-pin-exempt:${row.line}: ${row.repo} could not be measured, so the exemption cannot be judged`)
    failed += 1
    continue
  }
  if (!engine.sha.startsWith(row.sha)) {
    say(
      `  [FAIL] .fleet-pin-exempt:${row.line}: ${row.repo} is pinned at ${short(engine.sha)}, ` +
        `not ${row.sha} - the pin moved, so renew the line or delete it`,
    )
    failed += 1
    continue
  }
  const others = readable.filter((m) => m.name !== row.repo && !exemptFor.has(m.name))
  if (others.length > 0 && others.every((m) => m.sha === engine.sha)) {
    say(
      `  [FAIL] .fleet-pin-exempt:${row.line}: ${row.repo} agrees with the rest of the fleet at ` +
        `${short(engine.sha)} - the divergence this line declares is gone, delete it`,
    )
    failed += 1
    continue
  }
  applied.push({ row, engine })
}

const judged = readable.filter((m) => !applied.some((a) => a.engine.name === m.name))

if (readable.length === measured.length && judged.length < 2) {
  say(
    `  [FAIL] ${judged.length} engine(s) left after exemptions - a fleet verdict needs at least two, ` +
      'so nothing was compared',
  )
  failed += 1
} else if (judged.length >= 2) {
  const pins = new Set(judged.map((m) => m.sha))
  if (pins.size === 1 && readable.length < measured.length) {
    // NOT an [ok]. The engines that could be read agree, and the one that could
    // not is exactly where a divergence would sit. Saying "ok" here is the
    // sentence this whole gate exists because someone believed.
    say(`         ${judged.map((m) => m.name).join(', ')} agree at ${short(judged[0].sha)}, but the fleet was not fully read`)
  } else if (pins.size === 1) {
    say(`  [ok]   ${judged.map((m) => m.name).join(', ')} all pin ${short(judged[0].sha)}`)
  } else {
    const newest = judged.reduce((a, b) => (a.behind <= b.behind ? a : b))
    say(`  ${reportDivergence ? '[info]' : '[FAIL]'} the engines do not implement the same spec:`)
    for (const m of judged) {
      const gap = m.sha === newest.sha ? 'the newest pin' : `${countBetween(m.sha, newest.sha)} behind ${newest.name}`
      say(`           ${pad(m.name, width)}  ${short(m.sha)}  ${m.info.date}  ${gap}`)
      say(`           ${pad('', width)}            ${m.info.subject}`)
    }
    say()
    say('         Move every engine to one spec commit before tagging, or declare the')
    say('         divergence in .fleet-pin-exempt with the reason it is deliberate.')
    if (reportDivergence) say('         INFO, not gating (--report-divergence).')
    else failed += 1
  }
}

if (applied.length > 0) {
  say()
  say('EXEMPT - divergence declared deliberate:')
  for (const { row, engine } of applied) {
    say(`  ${row.repo} at ${short(engine.sha)} (${engine.behind} behind ${tipRef}): ${row.reason}`)
  }
}

say()
if (failed > 0) {
  say(`FLEET SPEC PIN CHECK FAILED - ${failed} finding(s). Not clear to tag.`)
  process.exit(1)
}
say(reportDivergence
  ? 'FLEET SPEC PIN CHECK PASSED - every engine was read; see above for reported divergence.'
  : 'FLEET SPEC PIN CHECK PASSED - every judged engine pins the same spec commit.')
