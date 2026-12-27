// Checks resources/compat/01-assertions/: every 0.1 test assertion group is
// ported to a 0.2 test, removed with an upgrade-guide line, or open.
//
//   npm run compat:01 -- [--engines <dir>] [--base <git-ref>] [--no-engines]
//                        [--release [--version <x.y.z>]]
//
// Fails on a broken reference and on more open rows than a file's baseline.
// With --base it also fails on a row removed since that ref, and on more open
// rows or a higher baseline than there.
//
// --release picks its mode from the version being tagged (--version, default
// package.json). Before HARD_FROM the ratchet compares against the latest
// tag with the ledger or the commit that added it. From HARD_FROM onward,
// any open row fails the release.
// Engine references resolve against <engines>/<repo> (default: siblings of
// this checkout); --no-engines skips them.
import { execFileSync } from 'node:child_process'
import { existsSync, readdirSync, readFileSync, realpathSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..')

// Node resolves symlinks in import.meta.url but not in process.argv[1].
export function isMain(moduleUrl, entry = process.argv[1]) {
  return Boolean(entry) && existsSync(entry) && realpathSync(entry) === realpathSync(fileURLToPath(moduleUrl))
}

export const DATA_DIR = 'resources/compat/01-assertions'
export const STATUSES = ['ported', 'removed', 'open']
export const OPEN_REASONS = ['not-audited', 'unpinned', 'undocumented', 'unclear', 'unfiled']
export const HARD_FROM = '0.2.4'
const TICKET = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/(issues|pull)\/\d+$/
const TARGET = /^([\w.-]+):([^:#]+)(?:::(.+)|#(.+))?$/

// One row per line keeps diffs per row.
export function serializeData(data) {
  const head = JSON.stringify({ repo: data.repo, tag: data.tag, baseline: data.baseline })
  const rows = data.rows.map((r) => `    ${JSON.stringify(r)}`).join(',\n')
  return `${head.slice(0, -1)},\n  "rows": [\n${rows}\n  ]\n}\n`
}

function versionKey(version) {
  const m = /^v?(\d+)\.(\d+)\.(\d+)(?:[-+].*)?$/.exec(version ?? '')
  if (!m) throw new Error(`not a version: ${JSON.stringify(version)}`)
  return m.slice(1, 4).map(Number)
}

// A prerelease counts as its base version: 0.2.4-rc.1 is already hard.
export function releaseMode(version) {
  const [a, b] = [versionKey(version), versionKey(HARD_FROM)]
  const i = a.findIndex((n, k) => n !== b[k])
  return i < 0 || a[i] > b[i] ? 'hard' : 'ratchet'
}

function git(root, ...args) {
  try {
    return execFileSync('git', ['-C', root, ...args], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim() || null
  } catch {
    return null
  }
}

// The latest tag, or the commit that added the ledger when that tag predates it.
function ratchetBase(root) {
  const tag = git(root, 'describe', '--tags', '--abbrev=0', 'HEAD')
  if (tag && git(root, 'cat-file', '-t', `${tag}:${DATA_DIR}`)) return tag
  const added = git(root, 'log', '--diff-filter=A', '--format=%H', '--reverse', '--', DATA_DIR)
  if (!added) throw new Error(`no tag or commit holds ${DATA_DIR}; the ratchet needs one (full clone?)`)
  return added.split('\n')[0]
}

// Resolves --release into checkCompat options.
export function releaseOptions({ root = repo, version = null, base = null } = {}) {
  const v = version ?? JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')).version
  const mode = releaseMode(v)
  return { version: v, mode, release: mode === 'hard', base: base ?? (mode === 'ratchet' ? ratchetBase(root) : null) }
}

function readTarget(root, engines, repoName, path, cache) {
  const base = repoName === 'carve' ? root : engines ? join(engines, repoName) : null
  if (!base) return { skipped: true }
  if (!existsSync(base)) return { error: `no checkout of ${repoName} at ${base}` }
  const file = join(base, path)
  if (!cache.has(file)) cache.set(file, existsSync(file) ? readFileSync(file, 'utf8') : null)
  const text = cache.get(file)
  return text === null ? { error: `${repoName}:${path} does not exist` } : { text }
}

function checkTarget(ref, ctx) {
  const m = TARGET.exec(ref)
  if (!m) return `malformed target ${JSON.stringify(ref)}`
  const [, repoName, path, name, anchor] = m
  const t = readTarget(ctx.root, ctx.engines, repoName, path, ctx.cache)
  if (t.skipped) return null
  if (t.error) return t.error
  if (name && !t.text.includes(name)) return `${repoName}:${path} has no ${name}`
  if (anchor) {
    const found = /^U-\d+$/.test(anchor)
      ? new RegExp(`^\\| ${anchor} \\|`, 'm').test(t.text)
      : t.text.includes(anchor)
    if (!found) return `${repoName}:${path} has no ${anchor}`
  }
  return null
}

function checkRow(row, ctx) {
  if (typeof row.file !== 'string' || !row.file) return 'row without a file'
  if (typeof row.test !== 'string' || !row.test) return 'row without a test'
  if (!STATUSES.includes(row.status)) return `unknown status ${JSON.stringify(row.status)}`
  if (typeof row.ref !== 'string' || !row.ref) return 'row without a ref'
  if (row.status === 'open') {
    return TICKET.test(row.ref) || OPEN_REASONS.includes(row.ref)
      ? null
      : `open row needs a ticket URL or one of ${OPEN_REASONS.join(', ')}, not ${JSON.stringify(row.ref)}`
  }
  if (row.status === 'ported' && !/::|#/.test(row.ref)) return `ported row names no test: ${row.ref}`
  if (row.status === 'removed' && !row.ref.includes('#')) return `removed row names no guide line: ${row.ref}`
  return checkTarget(row.ref, ctx)
}

function baseData(root, base, file) {
  try {
    return JSON.parse(execFileSync('git', ['-C', root, 'show', `${base}:${DATA_DIR}/${file}`], {
      encoding: 'utf8',
      maxBuffer: 1 << 28,
      stdio: ['ignore', 'pipe', 'ignore'],
    }))
  } catch {
    return null
  }
}

const rowKey = (row) => JSON.stringify([row.file, row.test, row.input])

// Audited corrections to input identities seeded from the tagged 0.1 tests.
// Keys include file and test so a hash cannot be reused for another assertion.
export const INPUT_CORRECTIONS = new Map([
  ['Sentinel 15. U+E003 in attribute value', '5287e335dd66af94', 'ab930b0957682034'],
  ['Sentinel 31. U+E004 in attribute value', '60cf9f52fe39bb34', '5120812f5b18cce0'],
  ['Sentinel 47. U+E011 in attribute value', '983f841c0cbf3b9b', '0dde74caf279bc7a'],
  ['Sentinel 63. U+E012 in attribute value', '86fd5910cd476f51', 'eb8f018058448bf5'],
].map(([test, oldInput, newInput]) => [
  JSON.stringify(['(Private-use sentinel assertion groups)', test, oldInput]),
  JSON.stringify(['(Private-use sentinel assertion groups)', test, newInput]),
]))

// Rows may change status but never disappear, and the open count only goes down.
function compareWithBase(file, data, openNow, before) {
  const errors = []
  const left = new Map()
  for (const row of data.rows) left.set(rowKey(row), (left.get(rowKey(row)) ?? 0) + 1)
  for (const row of before.rows) {
    const key = rowKey(row)
    const correction = file === 'carve-rs.json' ? INPUT_CORRECTIONS.get(key) : null
    const matched = (left.get(key) ?? 0) > 0 ? key : correction
    const n = matched ? left.get(matched) ?? 0 : 0
    if (n === 0) errors.push(`${file}: row removed since base: ${row.file} ${row.test}`)
    else left.set(matched, n - 1)
  }
  const openBefore = before.rows.filter((r) => r.status === 'open').length
  if (openNow > openBefore) errors.push(`${file}: ${openNow} open rows, ${openBefore} at base`)
  if (data.baseline?.open > before.baseline?.open) {
    errors.push(`${file}: baseline.open rose from ${before.baseline.open} to ${data.baseline.open}`)
  }
  return errors
}

export function checkCompat({ root = repo, engines = dirname(root), base = null, release = false } = {}) {
  const dir = join(root, DATA_DIR)
  const errors = []
  const summary = []
  const ctx = { root, engines, cache: new Map() }
  for (const file of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) {
    const data = JSON.parse(readFileSync(join(dir, file), 'utf8'))
    const counts = { ported: 0, removed: 0, open: 0 }
    const reasons = {}
    data.rows.forEach((row, i) => {
      const error = checkRow(row, ctx)
      if (error) errors.push(`${file} row ${i + 1} (${row.file} ${row.test}): ${error}`)
      if (STATUSES.includes(row.status)) counts[row.status]++
      if (row.status === 'open') {
        const key = TICKET.test(row.ref) ? 'ticket' : row.ref
        reasons[key] = (reasons[key] ?? 0) + 1
      }
    })
    const baseline = data.baseline?.open
    if (!Number.isInteger(baseline)) errors.push(`${file}: baseline.open is not an integer`)
    else if (counts.open > baseline) errors.push(`${file}: ${counts.open} open rows, baseline allows ${baseline}`)
    const before = base ? baseData(root, base, file) : null
    if (before) errors.push(...compareWithBase(file, data, counts.open, before))
    if (release && counts.open > 0) errors.push(`${file}: ${counts.open} open rows block a release`)
    summary.push({ file, rows: data.rows.length, ...counts, baseline, reasons })
  }
  return { errors, summary }
}

function cli() {
  const argv = process.argv.slice(2)
  const value = (flag) => {
    const i = argv.indexOf(flag)
    return i >= 0 ? argv[i + 1] : undefined
  }
  const engines = argv.includes('--no-engines') ? null : resolve(value('--engines') ?? dirname(repo))
  let opts = { base: value('--base') ?? null, release: false }
  if (argv.includes('--release')) {
    const r = releaseOptions({ version: value('--version') ?? null, base: opts.base })
    console.log(`release ${r.version}: ${r.mode} mode${r.base ? `, base ${r.base}` : ''}`)
    opts = { base: r.base, release: r.release }
  }
  const { errors, summary } = checkCompat({ engines, ...opts })
  let open = 0
  for (const s of summary) {
    open += s.open
    const why = Object.entries(s.reasons).map(([k, v]) => `${k} ${v}`).join(', ')
    console.log(`${s.file}: ${s.rows} rows, ${s.ported} ported, ${s.removed} removed, ${s.open} open (baseline ${s.baseline})${why ? `: ${why}` : ''}`)
    if (s.open < s.baseline) console.log(`  lower baseline.open in ${s.file} to ${s.open}`)
  }
  console.log(`open rows: ${open}`)
  for (const e of errors.slice(0, 200)) console.error(`error: ${e}`)
  if (errors.length > 200) console.error(`... ${errors.length - 200} more errors`)
  process.exit(errors.length ? 1 : 0)
}

if (isMain(import.meta.url)) cli()
