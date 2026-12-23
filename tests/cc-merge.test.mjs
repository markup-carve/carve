import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync, spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { caseFiles, mergeCases, rewriteIds, SINGLE_FILE } from '../scripts/cc-merge.mjs'
import { onlyCaseConflicts, renamesFromLog, shouldInspect } from '../scripts/cc-auto-merge.mjs'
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
