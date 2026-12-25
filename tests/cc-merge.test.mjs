import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { BY_HAND, caseFiles, lostCases, mergeCases, rewriteIds, SINGLE_FILE } from '../scripts/cc-merge.mjs'
import { canCommit, mergeTarget, onlyCaseConflicts, renamesFromLog, shouldInspect } from '../scripts/cc-auto-merge.mjs'
import { arrangeCases, CASES_DIR, caseFileProblems, parseCases, readCaseFiles, readClauseCases, renderCaseFile } from '../scripts/clause-cases.mjs'

const mk = (id, summary, clause = 'C2-B-001') => `{\n   "id": "${id}",\n   "clauses": ["${clause}"],\n   "why": "w ] } \\" x",\n   "summary": "${summary}",\n   "from": []\n  }`
const list = (...bodies) => parseCases(renderCaseFile(bodies))
const base = list(mk('CC-001', 'one'), mk('CC-002', 'two'), mk('CC-003', 'three', 'C2-W-001'))
const plus = (cases, ...bodies) => [...cases, ...list(...bodies)]
const ids = ({ cases }) => cases.map(({ id }) => id)

test('a colliding new case on the moving side takes the next free id', () => {
  const r = mergeCases(base, plus(base, mk('CC-901', 'target')), plus(base, mk('CC-901', 'moving', 'C2-W-009')))
  assert.deepEqual(r.conflicts, [])
  assert.deepEqual(r.renames, { 'CC-901': 'CC-902' })
  assert.deepEqual(r.cases.slice(-2).map(({ file, body }) => [file, body]), [
    ['C2-B-001.json', mk('CC-901', 'target')], ['C2-W-009.json', mk('CC-902', 'moving', 'C2-W-009')],
  ])
})

test('a non-colliding new case keeps its id', () => {
  const r = mergeCases(base, plus(base, mk('CC-901', 't')), plus(base, mk('CC-905', 'm')))
  assert.deepEqual(r.renames, {})
  assert.deepEqual(ids(r).slice(-2), ['CC-901', 'CC-905'])
})

test('an edit on the moving side is applied, also when it moves the case to another file', () => {
  const [, ...rest] = base
  const r = mergeCases(base, base, [...list(mk('CC-001', 'edited', 'C2-W-001')), ...rest])
  assert.equal(r.cases[0].file, 'C2-W-001.json')
  assert.match(r.cases[0].body, /edited/)
})

test('an existing case changed on both sides is a conflict', () => {
  const [, ...rest] = base
  const r = mergeCases(base, [...list(mk('CC-001', 'a')), ...rest], [...list(mk('CC-001', 'b')), ...rest])
  assert.equal(r.cases, null)
  assert.match(r.conflicts[0], /CC-001: changed on both sides/)
})

test('the same new case on both sides is kept once', () => {
  const both = plus(base, mk('CC-901', 's'))
  const r = mergeCases(base, both, both)
  assert.deepEqual(r.renames, {})
  assert.equal(ids(r).filter((id) => id === 'CC-901').length, 1)
})

test('a case removed on the moving side goes, and one the target changed is a conflict', () => {
  const [, ...rest] = base
  assert.deepEqual(ids(mergeCases(base, base, rest)), ['CC-002', 'CC-003'])
  assert.match(mergeCases(base, [...list(mk('CC-001', 'a')), ...rest], rest).conflicts[0], /CC-001: removed on the moving side/)
})

test('merged cases go to the files of their lead clauses, and an emptied file goes', () => {
  const files = caseFiles(base.slice(0, 2), ['C2-B-001.json', 'C2-W-001.json'])
  assert.deepEqual([...files.keys()], ['C2-B-001.json', 'C2-W-001.json'])
  assert.equal(files.get('C2-B-001.json'), renderCaseFile([mk('CC-001', 'one'), mk('CC-002', 'two')]))
  assert.equal(files.get('C2-W-001.json'), null)
})

test('rewriteIds applies a rename chain once', () => {
  assert.equal(rewriteIds('CC-10 CC-11 CC-110', { 'CC-10': 'CC-11', 'CC-11': 'CC-12' }), 'CC-11 CC-12 CC-110')
})

test('every case file has the fixed frame and holds the cases of its lead clause', () => {
  const files = readCaseFiles()
  assert.deepEqual(caseFileProblems(files), [])
  assert.deepEqual([...arrangeCases(files)], [...files])
  const cases = readClauseCases()
  assert.ok(cases.length > 3800)
  assert.equal(new Set(cases.map(({ id }) => id)).size, cases.length)
})

test('a misplaced case and a changed frame are reported and repaired', () => {
  const files = new Map([['C2-B-001.json', renderCaseFile([mk('CC-001', 'one', 'C2-W-001')])], ['C2-X-001.json', `${renderCaseFile([mk('CC-002', 'x', 'C2-X-001')])}\n`]])
  const problems = caseFileProblems(files)
  assert.equal(problems.length, 2)
  assert.match(problems[0], /C2-B-001\.json CC-001: its first clause puts it in C2-W-001\.json/)
  const fixed = new Map([...arrangeCases(files)].filter(([, text]) => text !== null))
  assert.deepEqual([...fixed.keys()].sort(), ['C2-W-001.json', 'C2-X-001.json'])
  assert.deepEqual(caseFileProblems(fixed), [])
})

/** A repository whose main holds `target` and whose checked-out branch holds `moving`; both start from `start`. */
function repository(start, target, moving) {
  const dir = mkdtempSync(join(tmpdir(), 'cc-merge-'))
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.org', ...args], { cwd: dir, encoding: 'utf8', stdio: 'pipe' })
  const commit = (files, message) => {
    for (const [name, text] of Object.entries(files)) {
      if (text === null) { git('rm', '-q', name); continue }
      mkdirSync(dirname(join(dir, name)), { recursive: true })
      writeFileSync(join(dir, name), text)
    }
    git('add', '-A')
    git('commit', '-qm', message)
  }
  git('init', '-q', '-b', 'main')
  commit(start, 'start')
  git('checkout', '-q', '-b', 'branch')
  commit(moving, 'moving')
  git('checkout', '-q', 'main')
  commit(target, 'target')
  git('checkout', '-q', 'branch')
  return { dir, git }
}

const ccMerge = (dir) => spawnSync('node', [resolve('scripts/cc-merge.mjs'), '--base=main'], { cwd: dir, encoding: 'utf8' })
const inDirectory = (name) => `${CASES_DIR}/${name}`

test('a branch from before the split lands its cases in the split files', () => {
  const single = (...bodies) => `{\n "cases": [\n  ${bodies.join(',\n  ')}\n ]\n}\n`
  const old = [mk('CC-001', 'one'), mk('CC-002', 'two', 'C2-W-001')]
  const { dir, git } = repository(
    { [SINGLE_FILE]: single(...old) },
    { [SINGLE_FILE]: null, [inDirectory('C2-B-001.json')]: renderCaseFile([old[0]]), [inDirectory('C2-W-001.json')]: renderCaseFile([old[1], mk('CC-003', 'target', 'C2-W-001')]) },
    { [SINGLE_FILE]: single(...old, mk('CC-003', 'moving', 'C2-X-001')), 'notes.md': 'see CC-003\n' },
  )
  assert.throws(() => git('rebase', 'main'))
  const result = ccMerge(dir)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(renamesFromLog(result.stdout), { 'CC-003': 'CC-004' })
  assert.equal(existsSync(join(dir, SINGLE_FILE)), false)
  assert.deepEqual(readClauseCases(join(dir, CASES_DIR)).map(({ id, summary }) => [id, summary]), [
    ['CC-001', 'one'], ['CC-002', 'two'], ['CC-003', 'target'], ['CC-004', 'moving'],
  ])
  assert.equal(readFileSync(join(dir, 'notes.md'), 'utf8'), 'see CC-004\n')
})

test('one id in two files merges without a conflict, and cc-merge still renumbers it', () => {
  const { dir, git } = repository(
    { [inDirectory('C2-B-001.json')]: renderCaseFile([mk('CC-001', 'one')]) },
    { [inDirectory('C2-W-001.json')]: renderCaseFile([mk('CC-002', 'target', 'C2-W-001')]) },
    { [inDirectory('C2-X-001.json')]: renderCaseFile([mk('CC-002', 'moving', 'C2-X-001')]) },
  )
  git('merge', '-q', '--no-commit', '--no-ff', 'main')
  const result = ccMerge(dir)
  assert.equal(result.status, 0, result.stderr)
  assert.deepEqual(renamesFromLog(result.stdout), { 'CC-002': 'CC-003' })
  assert.deepEqual(readClauseCases(join(dir, CASES_DIR)).map(({ id, summary }) => [id, summary]), [['CC-001', 'one'], ['CC-002', 'target'], ['CC-003', 'moving']])
})

test('cc-merge keeps local work: it refuses a file it would change and leaves the others alone', () => {
  const { dir, git } = repository(
    { [inDirectory('C2-B-001.json')]: renderCaseFile([mk('CC-001', 'one')]) },
    { [inDirectory('C2-W-001.json')]: renderCaseFile([mk('CC-002', 'target', 'C2-W-001')]) },
    { [inDirectory('C2-X-001.json')]: renderCaseFile([mk('CC-002', 'moving', 'C2-X-001')]), '.gitignore': '_*\n' },
  )
  const path = (name) => join(dir, inDirectory(name))
  const text = (name) => readFileSync(path(name), 'utf8')
  const local = {
    'C2-B-001.json': renderCaseFile([mk('CC-001', 'edited')]),
    'C2-Z-001.json': renderCaseFile([mk('CC-009', 'new', 'C2-Z-001')]),
    '_scratch.json': renderCaseFile([mk('CC-010', 'scratch')]),
    'notes.txt': 'notes',
  }
  git('merge', '-q', '--no-commit', '--no-ff', 'main')
  for (const [name, content] of Object.entries(local)) writeFileSync(path(name), content)
  const [merged, edit] = [text('C2-W-001.json'), renderCaseFile([mk('CC-002', 'edited', 'C2-W-001')])]
  writeFileSync(path('C2-W-001.json'), edit)
  const refused = ccMerge(dir)
  assert.equal(refused.status, 64)
  assert.deepEqual(refused.stderr.match(/C2-.-001\.json/g), ['C2-W-001.json'])
  assert.equal(text('C2-W-001.json'), edit)

  writeFileSync(path('C2-W-001.json'), merged)
  for (let run = 0; run < 2; run++) {
    const result = ccMerge(dir)
    assert.equal(result.status, 0, result.stderr)
    for (const [name, content] of Object.entries(local)) assert.equal(text(name), content)
    assert.equal(text('C2-X-001.json'), renderCaseFile([mk('CC-003', 'moving', 'C2-X-001')]))
  }
})

test('automation takes a merge whose conflicts are all in case files', () => {
  assert.equal(onlyCaseConflicts([inDirectory('C2-B-001.json'), SINGLE_FILE]), true)
  assert.equal(onlyCaseConflicts([]), true)
  assert.equal(onlyCaseConflicts([inDirectory('C2-B-001.json'), 'spec/0.2/STATUS.md']), false)
})

test('automation extracts renumberings for a PR body in one pass', () => {
  const renames = renamesFromLog('cc-merge: renumbered CC-2815 -> CC-2818, CC-2816 -> CC-2819\n')
  assert.equal(rewriteIds('CC-2815 and CC-2816', renames), 'CC-2818 and CC-2819')
})

test('automation reads unresolved PRs and every PR that touches cases', () => {
  assert.equal(shouldInspect({ mergeable: 'CONFLICTING' }), true)
  assert.equal(shouldInspect({ mergeable: 'UNKNOWN' }), true)
  assert.equal(shouldInspect({ mergeable: 'MERGEABLE', files: [{ path: 'docs/index.md' }] }), false)
  assert.equal(shouldInspect({ mergeable: 'MERGEABLE', files: [{ path: inDirectory('C2-B-001.json') }] }), true)
})

const pairsOf = ({ cases }) => cases.map(({ id, body }) => [id, JSON.parse(body).summary])
const main9 = mk('CC-009', 'main', 'C2-W-088')
const box9 = mk('CC-009', 'box', 'C2-W-067')

test('two target cases under one id both stay, and the one of the settled branch keeps the id', () => {
  const settled = plus(base, main9)
  for (const keep of [plus(base, main9, box9), plus(base, box9, main9)]) {
    const r = mergeCases(base, keep, plus(base, mk('CC-010', 'next')), settled)
    assert.deepEqual(r.kept, [['CC-009', 'CC-011']])
    assert.deepEqual(r.renames, {})
    assert.deepEqual(pairsOf(r).slice(3).sort(), [['CC-009', 'main'], ['CC-010', 'next'], ['CC-011', 'box']])
  }
  const edited = mergeCases(base, plus(base, box9, mk('CC-009', 'main edited', 'C2-W-088')), base, settled)
  assert.match(edited.conflicts[0], /CC-009: 2 cases of the target hold it/)
})

test('two moving cases under one id both stay', () => {
  const known = mergeCases(plus(base, main9), plus(base, main9), plus(base, main9, box9))
  assert.deepEqual(known.renames, { 'CC-009': 'CC-010' })
  assert.deepEqual(known.unclear, [])
  assert.deepEqual(pairsOf(known).slice(3), [['CC-009', 'main'], ['CC-010', 'box']])
  const fresh = mergeCases(base, base, plus(base, main9, box9))
  assert.deepEqual(fresh.unclear, ['CC-009'])
  assert.deepEqual(pairsOf(fresh).slice(3), [['CC-009', 'main'], ['CC-010', 'box']])
  const shared = mergeCases(base, plus(base, main9), plus(base, main9, box9))
  assert.deepEqual([shared.moved, shared.unclear, shared.renames], [[['CC-009', 'CC-010']], ['CC-009'], {}])
  const three = mergeCases(base, plus(base, main9), plus(base, box9, mk('CC-009', 'third', 'C2-W-003')))
  assert.deepEqual(three.moved, [['CC-009', 'CC-010'], ['CC-009', 'CC-011']])
  const edited = mergeCases(plus(base, main9), plus(base, main9), plus(base, mk('CC-009', 'edited', 'C2-W-088'), box9))
  assert.match(edited.conflicts[0], /CC-009: 2 cases of the moving side hold it/)
})

test('a renumbered case carries its new id in any formatting, and other id members stay', () => {
  const body = '{ "tree": { "id": "CC-009" }, "id":"CC-009", "clauses": ["C2-W-067"] }'
  const { cases } = mergeCases(base, plus(base, main9), plus(base, body))
  assert.equal(cases.at(-1).body, body.replace('"id":"CC-009"', '"id":"CC-010"'))
})

test('both sides may renumber one of two cases alike', () => {
  const repaired = plus(base, main9, mk('CC-010', 'box', 'C2-W-067'))
  const r = mergeCases(plus(base, main9, box9), repaired, repaired)
  assert.deepEqual(r.conflicts, [])
  assert.deepEqual(pairsOf(r), pairsOf({ cases: repaired }))
})

test('the count names a lost case and accepts an edit, a removal and a new id', () => {
  const [, ...rest] = base
  assert.deepEqual(lostCases(base, plus(base, main9, box9), base, plus(base, box9)), ['CC-009'])
  assert.deepEqual(lostCases(base, base, base, rest), ['CC-001'])
  assert.deepEqual(lostCases(base, base, rest, rest), [])
  const edited = [...list(mk('CC-001', 'edited')), ...rest]
  assert.deepEqual(lostCases(base, base, edited, edited), [])
  assert.deepEqual(lostCases(base, base, edited, base), ['CC-001'])
  assert.deepEqual(lostCases(base, plus(base, main9), plus(base, box9), plus(base, main9, mk('CC-010', 'box', 'C2-W-067'))), [])
})

test('no case goes in any merge of small generated sides', () => {
  let seed = 7
  const pick = (n) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return Math.floor((seed / 2 ** 32) * n)
  }
  const duplicated = (cases) => new Set(cases.map(({ id }) => id)).size < cases.length
  const side = (from) => {
    const cases = [...from]
    for (let i = pick(4); i > 0; i--) {
      const at = pick(cases.length)
      const id = pick(2) ? cases[at].id : `CC-00${4 + pick(3)}`
      const [entry] = list(mk(id, `text ${pick(6)}`, `C2-W-00${1 + pick(3)}`))
      if (pick(3)) cases.push(entry)
      else if (pick(2)) cases[at] = entry
      else if (cases.length > 1) cases.splice(at, 1)
    }
    return cases
  }
  const seen = { merged: 0, duplicated: 0, bothChanged: 0 }
  for (let run = 0; run < 5000; run++) {
    const start = side(base)
    const [keep, move] = [side(start), side(start)]
    const r = mergeCases(start, keep, move, pick(2) ? start : [])
    if (!r.cases) continue
    seen.merged++
    if (duplicated(keep) || duplicated(move)) seen.duplicated++
    if (keep.length !== start.length && move.length !== start.length) seen.bothChanged++
    assert.equal(new Set(ids(r)).size, r.cases.length)
    assert.deepEqual(lostCases(start, keep, move, r.cases), [])
  }
  for (const [name, count] of Object.entries(seen)) assert.ok(count > 500, `${name}: ${count}`)
})

const start9 = { [inDirectory('C2-B-001.json')]: renderCaseFile([mk('CC-001', 'one')]) }
const target9 = { [inDirectory('C2-W-088.json')]: renderCaseFile([main9]) }
const moving9 = { [inDirectory('C2-W-067.json')]: renderCaseFile([box9]), 'notes.md': 'see CC-009\n' }
const onDisk = (dir) => readClauseCases(join(dir, CASES_DIR)).map(({ id, summary }) => [id, summary])

test('a box rebased without a conflict keeps its case when a later rebase runs cc-merge', () => {
  const { dir, git } = repository(start9, target9, moving9)
  git('checkout', '-q', '-b', 'next', 'main~1')
  writeFileSync(join(dir, inDirectory('C2-B-001.json')), renderCaseFile([mk('CC-001', 'one'), mk('CC-010', 'next')]))
  writeFileSync(join(dir, 'later.md'), 'CC-009\n')
  git('add', '-A')
  git('commit', '-qm', 'next')
  git('checkout', '-q', 'branch')
  git('rebase', '-q', 'main')
  assert.deepEqual(onDisk(dir).map(([id]) => id), ['CC-001', 'CC-009', 'CC-009'])
  writeFileSync(join(dir, inDirectory('C2-B-001.json')), renderCaseFile([mk('CC-001', 'one'), mk('CC-008', 'other')]))
  git('commit', '-qam', 'other')
  git('checkout', '-q', 'next')
  assert.throws(() => git('rebase', 'branch'))
  const result = ccMerge(dir)
  assert.equal(result.status, 0, result.stderr)
  assert.match(result.stdout, /renumbered there: CC-009 -> CC-011/)
  assert.match(result.stdout, new RegExp(`${BY_HAND}: notes\\.md, later\\.md`))
  assert.deepEqual(onDisk(dir), [['CC-001', 'one'], ['CC-008', 'other'], ['CC-009', 'main'], ['CC-010', 'next'], ['CC-011', 'box']])
})

test('automation renumbers a case that a clean rebase of the PR left under a used id', () => {
  const { dir, git } = repository(start9, target9, moving9)
  git('rebase', '-q', 'main')
  git('checkout', '-q', 'main')
  writeFileSync(join(dir, inDirectory('C2-B-001.json')), renderCaseFile([mk('CC-001', 'one'), mk('CC-010', 'later')]))
  git('commit', '-qam', 'later')
  git('checkout', '-q', 'branch')
  const env = { ...process.env, GIT_AUTHOR_NAME: 't', GIT_AUTHOR_EMAIL: 't@example.org', GIT_COMMITTER_NAME: 't', GIT_COMMITTER_EMAIL: 't@example.org' }
  assert.deepEqual(mergeTarget(dir, resolve('scripts/cc-merge.mjs'), 'main', env), { 'CC-009': 'CC-011' })
  assert.deepEqual(onDisk(dir), [['CC-001', 'one'], ['CC-009', 'main'], ['CC-010', 'later'], ['CC-011', 'box']])
  assert.equal(readFileSync(join(dir, 'notes.md'), 'utf8'), 'see CC-011\n')
})

test('automation leaves open references to a person and fails on a lost case', () => {
  assert.equal(canCommit({ status: 0, stdout: 'cc-merge: no renumbering needed', stderr: '' }), true)
  assert.equal(canCommit({ status: 0, stdout: `cc-merge: ${BY_HAND}: a.md`, stderr: '' }), false)
  assert.equal(canCommit({ status: 2, stdout: '', stderr: 'CC-001: changed on both sides' }), false)
  assert.throws(() => canCommit({ status: 64, stdout: '', stderr: 'cc-merge: the merge would lose CC-009; nothing was written' }), /would lose CC-009/)
})
