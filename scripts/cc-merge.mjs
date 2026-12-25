// Merges the clause cases of two branches case by case, during a merge or rebase that stopped on
// spec/0.2/conformance/clause-cases/ or gave two cases one id. Cases already on the target branch keep their ids;
// a case the moving side added under an id the target already uses gets the next free id, and references to it are
// rewritten in the files the moving side changed. The same holds for a second case that an earlier pick or merge
// without a conflict left under a used id. No case may go: a merge that would lose one stops and names it. A moving branch from before the split still holds the single
// clause-cases.json; its cases land in the split files.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { CASES_DIR, caseNumber, parseCases, renderCaseFile, writeCaseFiles } from './clause-cases.mjs'

export const SINGLE_FILE = 'spec/0.2/conformance/clause-cases.json'

/** Marks the files whose references a person has to rewrite. */
export const BY_HAND = 'rewrite the renumbered ids by hand where they mean the renumbered case'

export const isCaseFile = (path) => path === SINGLE_FILE || path.startsWith(`${CASES_DIR}/`)

const formatId = (n, width) => `CC-${String(n).padStart(width, '0')}`

// A case is hand-formatted and may hold other "id" members, so the result is read back.
function withId(entry, id) {
  if (entry.id === id) return entry
  for (const { 0: member, index } of entry.body.matchAll(new RegExp(`"id"\\s*:\\s*"${entry.id}"`, 'g'))) {
    const body = entry.body.slice(0, index) + member.replace(entry.id, id) + entry.body.slice(index + member.length)
    if (JSON.parse(body).id === id) return { ...entry, id, body }
  }
  throw new Error(`${entry.id}: its id cannot be rewritten`)
}

const same = (a) => (b) => a.id === b.id && a.body === b.body

const groupById = (cases) => {
  const groups = new Map()
  for (const entry of cases) {
    const group = groups.get(entry.id) ?? []
    if (!group.some(same(entry))) groups.set(entry.id, [...group, entry])
  }
  return groups
}

// The merged cases. A slot is one case: `from` as its side holds it, `entry` as the result holds it. A clean pick
// or merge can leave two cases under one id, so a slot is found by id and text, never by id alone.
class Merge {
  slots = []
  used = new Set()
  conflicts = []
  unclear = []

  constructor(keep, move) {
    this.next = [...keep, ...move].reduce((a, { id }) => Math.max(a, caseNumber(id)), 0) + 1
    this.width = keep.reduce((a, { id }) => Math.min(a, id.length - 3), Infinity)
  }

  /** Adds a case; returns its rename when another case holds its id. */
  add(from) {
    const id = this.used.has(from.id) ? formatId(this.next++, this.width) : from.id
    this.used.add(id)
    this.slots.push({ from, entry: withId(from, id) })
    return id === from.id ? [] : [[from.id, id]]
  }

  // Of two target cases with one id, the one the settled branch holds keeps it.
  addKept(group, settled) {
    const [{ id }] = group
    const first = group.find((entry) => settled.some(same(entry))) ?? (settled.length ? null : group[0])
    if (group.length > 1 && !first) this.conflicts.push(`${id}: ${group.length} cases of the target hold it, and none is the one of the settled branch`)
    const order = first ? [first, ...group.filter((entry) => entry !== first)] : group
    return order.flatMap((entry) => this.add(entry))
  }

  edit(before, after) {
    const slots = this.slots.filter(({ from }) => from.id === before.id)
    if (slots.some(({ from }) => from.body === after.body)) return
    const slot = slots.find(({ from }) => from.body === before.body)
    if (slot) slot.entry = withId(after, slot.entry.id)
    else this.conflicts.push(`${before.id}: changed on ${slots.length ? 'both sides' : 'the moving side, removed on the target'}`)
  }

  remove(before, ancestors) {
    const slots = this.slots.filter(({ from }) => from.id === before.id)
    // The target removed or renumbered it too when only other cases of the ancestor still hold the id.
    if (slots.every(({ from }) => from.body !== before.body && ancestors.some(same(from)))) return
    const slot = slots.find(({ from }) => from.body === before.body)
    if (slot) this.slots.splice(this.slots.indexOf(slot), 1)
    else this.conflicts.push(`${before.id}: removed on the moving side, changed on the target`)
  }

  /** Applies what the moving side did to the cases of one id; returns the renames of its new cases. */
  applyMoved(id, before, moved, target) {
    const gone = before.filter((entry) => !moved.some(same(entry)))
    const fresh = moved.filter((entry) => !before.some(same(entry)))
    if (gone.length && fresh.length > 1) {
      this.conflicts.push(`${id}: ${moved.length} cases of the moving side hold it, and none is the one of the common ancestor`)
    } else if (gone.length > 1 && fresh.length) {
      this.conflicts.push(`${id}: changed on the moving side, and ${before.length} cases of the common ancestor hold it`)
    } else if (gone.length && fresh.length) this.edit(gone[0], fresh[0])
    else {
      gone.forEach((entry) => this.remove(entry, before))
      const added = fresh.filter((entry) => !target.some(same(entry)))
      if (added.length && fresh.length > 1) this.unclear.push(id)
      return added.flatMap((entry) => this.add(entry))
    }
    return []
  }
}

// base: the common ancestor, keep: the target branch, move: the side whose new ids yield, settled: the branch whose
// ids are published, which decides between two cases of `keep` with one id. Each is a list of parseCases entries; so
// is `cases` in the result, the target's order first and the moving side's new cases last. `moved` and
// `kept` are the [old id, new id] pairs of the moving side and of the target. Several new cases of the moving side
// held an id of `unclear`; `renames` maps the other renumbered ids of that side.
export function mergeCases(base, keep, move, settled = []) {
  const [before, target, moved, published] = [base, keep, move, settled].map(groupById)
  const merge = new Merge(keep, move)
  const kept = [...target].flatMap(([id, group]) => merge.addKept(group, published.get(id) ?? []))
  const renamed = [...new Set([...moved.keys(), ...before.keys()])].flatMap((id) =>
    merge.applyMoved(id, before.get(id) ?? [], moved.get(id) ?? [], target.get(id) ?? []))
  const { conflicts, unclear } = merge
  if (conflicts.length) return { conflicts, renames: {}, moved: [], kept: [], unclear: [], cases: null }
  const renames = Object.fromEntries(renamed.filter(([id]) => !unclear.includes(id)))
  return { conflicts, renames, moved: renamed, kept, unclear, cases: merge.slots.map(({ entry }) => entry) }
}

/**
 * The ids of the cases that `merged` lacks, whatever mergeCases did. It looks for every text of a case, and for every
 * id that names one case on each side; an id that names two may go when one is renumbered and the other removed.
 */
export function lostCases(base, keep, move, merged) {
  const twice = new Set([base, keep, move].flatMap((side) => [...groupById(side)].filter(([, group]) => group.length > 1).map(([id]) => id)))
  const lost = [({ id }) => id, (entry) => withId(entry, 'CC-0').body].flatMap((key) => {
    const [before, target, moved, after] = [base, keep, move, merged].map((side) => new Map(side.map((entry) => [key(entry), entry.id])))
    // Only the other side may have taken a case away, and only one the ancestor held.
    const expected = (own, other) => [...own].filter(([value]) => !twice.has(value) && (other.has(value) || !before.has(value)))
    return [...expected(target, moved), ...expected(moved, target)].filter(([value]) => !after.has(value)).map(([, id]) => id)
  })
  return [...new Set(lost)]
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

const settledBranch = () => process.argv.find((a) => a.startsWith('--base='))?.slice(7) ?? 'origin/main'

const commitExists = (rev, root) => {
  try { git(['rev-parse', '--verify', '--quiet', `${rev}^{commit}`], root); return true } catch { return false }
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
  const target = settledBranch()
  const inTarget = (rev) => {
    try { git(['merge-base', '--is-ancestor', rev, target], root); return true } catch { return false }
  }
  if (flag === 'theirs' || (!flag && inTarget('MERGE_HEAD'))) return { base, keep: 'MERGE_HEAD', move: 'HEAD' }
  if (flag === 'ours' || (!flag && inTarget('HEAD'))) return { base, keep: 'HEAD', move: 'MERGE_HEAD' }
  throw new Error(`neither side is in ${target}; pass --keep=ours or --keep=theirs`)
}

const changedPaths = (root, from, to) => lines(git(['diff', '--name-only', from, to], root)).filter((file) => !isCaseFile(file))

const mentions = (text, ids) => ids.some((id) => rewriteIds(text, { [id]: '' }) !== text)

function textAt(rev, file, root) {
  const known = git(['ls-tree', '--name-only', rev, '--', file], root)
  return known ? git(['show', `${rev}:${file}`], root) : ''
}

// Ids are rewritten only in files the moving side changed and the target did not: in a file both sides changed,
// a target reference to the old id would be redirected. The same holds for a file that named the id before.
function rewriteReferences(root, { base, keep, move }, renames) {
  const keepFiles = new Set(changedPaths(root, git(['merge-base', move, keep], root).trim(), keep))
  const manual = []
  for (const file of changedPaths(root, base, move)) {
    const path = join(root, file)
    if (!existsSync(path)) continue
    const before = readFileSync(path, 'utf8')
    const after = rewriteIds(before, renames)
    if (after === before) continue
    if (keepFiles.has(file) || mentions(textAt(base, file, root), Object.keys(renames))) manual.push(file)
    else writeFileSync(path, after)
  }
  return manual
}

/** The changed files that name a renumbered case of the target; which of its cases they mean is open. */
function keptReferences(root, { base, keep, move }, settled, kept) {
  const ids = kept.map(([id]) => id)
  if (!ids.length) return []
  const from = settled ? git(['merge-base', settled, keep], root).trim() : `${keep}^`
  const naming = (start, end) => changedPaths(root, start, end).filter((file) => mentions(textAt(end, file, root), ids))
  return [...naming(from, keep), ...naming(base, move)]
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
  const settled = commitExists(settledBranch(), root) ? settledBranch() : null
  const base = casesAt(commits.base, root)
  const sideCases = [casesAt(commits.keep, root), casesAt(commits.move, root)]
  const { conflicts, renames, moved, kept, unclear, cases } = mergeCases(base, ...sideCases, settled ? casesAt(settled, root) : [])
  if (conflicts.length) {
    console.error(`cc-merge: ${conflicts.length} case(s) need a manual merge:\n  ${conflicts.join('\n  ')}`)
    process.exit(2)
  }
  const lost = lostCases(base, ...sideCases, cases)
  if (lost.length) throw new Error(`the merge would lose ${lost.join(', ')}; nothing was written`)
  // The working tree may hold conflict markers, so the files are written from the merged cases.
  const directory = join(root, CASES_DIR)
  mkdirSync(directory, { recursive: true })
  const files = changedFiles(cases, sideCases, directory)
  const local = localWork(root, files)
  if (local.length) throw new Error(`uncommitted changes would be lost, commit or move them first:\n  ${local.join('\n  ')}`)
  writeCaseFiles(files, directory)
  git(['rm', '--quiet', '-f', '--ignore-unmatch', SINGLE_FILE], root)
  const manual = Object.keys(renames).length ? rewriteReferences(root, commits, renames) : []
  manual.push(...keptReferences(root, commits, settled, kept), ...unclear.map((id) => `every mention of ${id}`))
  if (manual.length) console.log(`cc-merge: ${BY_HAND}: ${[...new Set(manual)].join(', ')}`)
  const list = (pairs) => pairs.map(([a, b]) => `${a} -> ${b}`).join(', ')
  if (kept.length) console.log(`cc-merge: the target held several cases under one id, renumbered there: ${list(kept)}`)
  console.log(moved.length ? `cc-merge: renumbered ${list(moved)}` : 'cc-merge: no renumbering needed')
  console.log(`cc-merge: ${CASES_DIR}/ written with ${cases.length} cases (target ${sideCases[0].length}, moving side ${sideCases[1].length}); check other conflicted files, then git add`)
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { main() } catch (error) { console.error(`cc-merge: ${error.message}`); process.exit(64) }
}
