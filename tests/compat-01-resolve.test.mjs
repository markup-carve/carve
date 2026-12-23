import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { jsAssertions, phpAssertions, phpProviderAssertions, resolveRemovedRows, resolveRows, rustAssertions, specCases } from '../scripts/compat-01-resolve.mjs'

const hash = (input) => createHash('sha256').update(input).digest('hex').slice(0, 16)
const row = (input, testName = 'renders a') => ({ file: 'test/a.test.ts', test: testName, input: hash(input), status: 'open', ref: 'unpinned' })

test('resolves only the same input, operation, and exact output', () => {
  const data = { rows: [row('a'), row('b'), row('c'), row('d'), row('e')] }
  const old = data.rows.map((entry) => ({ input: 'abcde'[data.rows.indexOf(entry)], path: entry.file, name: entry.test, operation: 'html', expected: '<p>x</p>' }))
  const current = [
    { ...old[0], ref: 'carve-js:test/new.test.ts::renders a' },
    { ...old[1], input: 'other', ref: 'carve-js:test/new.test.ts::renders b' },
    { ...old[2], expected: '<p>y</p>', ref: 'carve-js:test/new.test.ts::renders c' },
    { ...old[3], operation: 'fmt', ref: 'carve-js:test/new.test.ts::formats d' },
  ]
  assert.equal(resolveRows(data, old, current).ported, 1)
  assert.equal(data.rows[0].status, 'ported')
  assert.equal(data.rows[0].ref, current[0].ref)
  assert.ok(data.rows.slice(1).every((entry) => entry.status === 'open'))
  assert.equal(resolveRows(data, old, current).ported, 0)
})

test('ambiguous old assertions and unrelated old test names remain open', () => {
  const data = { rows: [row('x'), row('y')] }
  const old = [
    { input: 'x', path: data.rows[0].file, name: 'renders a', operation: 'html', expected: 'one' },
    { input: 'x', path: data.rows[0].file, name: 'renders a', operation: 'html', expected: 'two' },
    { input: 'y', path: data.rows[1].file, name: 'another test', operation: 'html', expected: 'one' },
  ]
  const current = old.map((entry, i) => ({ ...entry, ref: `carve:test/pin.test.ts::pin ${i}` }))
  assert.equal(resolveRows(data, old, current).ported, 0)
})

test('a pinned duplicate ledger key does not settle another assertion in that test', () => {
  const open = row('x')
  const data = { rows: [{ ...open, status: 'removed', ref: 'carve:spec/0.2/UPGRADING.md#U-001' }, open] }
  assert.equal(resolveRows(data, [], []).ported, 0)
  assert.equal(open.status, 'open')
})

test('a documented change needs the same input and a conflicting 0.2 case', () => {
  const data = { rows: [row('x'), row('y'), row('z')] }
  const old = data.rows.map((entry, i) => ({ input: 'xyz'[i], path: entry.file, name: entry.test, operation: 'html', expected: '<p>old</p>' }))
  const cases = [
    { input: 'x', operation: 'html', expected: '<p>new</p>' },
    { input: 'y', operation: 'html', expected: '<p>old</p>' },
    { input: 'z', operation: 'html', expected: '<p>new</p>' },
  ]
  const upgrades = [
    { id: 'U-001', from: 'x', kind: 'rewrite' },
    { id: 'U-002', from: 'y', kind: 'rewrite' },
    { id: 'U-003', from: 'z', kind: 'rewrite' },
  ]
  assert.equal(resolveRemovedRows(data, old, cases, upgrades, '| U-001 | change |\n| U-002 | change |\n'), 1)
  assert.equal(data.rows[0].ref, 'carve:spec/0.2/UPGRADING.md#U-001')
  assert.ok(data.rows.slice(1).every((entry) => entry.status === 'open'))
})

test('PHP literal assertions include static and instance forms', () => {
  const source = String.raw`public function testA(): void {
    self::assertSame("<p>a</p>", (new CarveConverter())->convert("a"));
  }
  public function testB(): void {
    $this->assertSame('<p>b</p>', $this->converter->convert('b'));
  }
  public function testC(): void {
    $this->assertSame('<p>c</p>', Carve::render('c'));
  }
  public function testInterpolated(): void {
    self::assertSame("<p>$name</p>", (new CarveConverter())->convert("d"));
  }`
  assert.deepEqual(phpAssertions(source, 'tests/ExampleTest.php').map((item) => [item.input, item.expected, item.name]), [
    ['a', '<p>a</p>', 'testA'],
    ['b', '<p>b</p>', 'testB'],
    ['c', '<p>c</p>', 'testC'],
  ])
})

test('JavaScript literal local bindings and formatting assertions are indexed', () => {
  const source = `it('keeps the spelling', () => {
    const input = 'a' + '\\n'
    const expected = 'a\\n'
    expect(carveToCarve(input)).toBe(expected)
  })`
  assert.deepEqual(jsAssertions(source, 'test/example.test.ts').map((item) => [item.input, item.expected, item.operation]), [
    ['a\n', 'a\n', 'fmt'],
  ])
})

test('skipped JavaScript tests and conditional assertions are not pins', () => {
  const source = `describe.skip('old', () => {
    it('never runs', () => { expect(render('a')).toBe('<p>a</p>') })
  })
  if (false) it('also never runs', () => { expect(render('b')).toBe('<p>b</p>') })
  describe('live', () => {
    it('checks one', () => {
      if (false) expect(render('c')).toBe('<p>c</p>')
      expect(render('d')).toBe('<p>d</p>')
    })
  })`
  assert.deepEqual(jsAssertions(source, 'test/example.test.ts').map((item) => item.input), ['d'])
})

test('PHP data provider evidence stays with the named test', () => {
  const source = `public static function first(): iterable {
    yield 'one' => ['a', '<p>a</p>'];
  }
  public static function second(): iterable {
    yield 'two' => ['b', '<p>b</p>'];
  }
  #[DataProvider('second')]
  public function testSecond(string $source, string $expected): void {
    self::assertSame($expected, (new CarveConverter())->convert($source));
  }`
  assert.deepEqual(phpProviderAssertions(source, 'tests/ExampleTest.php').map((item) => [item.input, item.name, item.caseName]), [
    ['b', 'testSecond', 'two'],
  ])
})

test('optioned and hosted conformance cases do not pin default rendering', () => {
  const root = mkdtempSync(join(tmpdir(), 'compat01-spec-'))
  const dir = join(root, 'spec/0.2/conformance')
  mkdirSync(join(dir, 'clause-cases'), { recursive: true })
  const item = (id, extras = {}) => ({ id, input: 'a\nb', options: {}, expected: { html: '<p>a\nb</p>' }, ...extras })
  writeFileSync(join(dir, 'clause-cases/C2-B-001.json'), JSON.stringify({ cases: [
    item('CC-1'),
    item('CC-2', { options: { softBreak: 'br' } }),
    item('CC-3', { files: { 'a.crv': { text: 'a' } } }),
    item('CC-4', { kind: 'include' }),
  ] }))
  writeFileSync(join(dir, 'examples.json'), JSON.stringify({ examples: [item('example-1', { kind: 'render' })] }))
  assert.deepEqual(specCases(root).map((entry) => entry.ref), [
    'carve:spec/0.2/conformance/clause-cases/C2-B-001.json#CC-1',
    'carve:spec/0.2/conformance/examples.json#example-1',
  ])
})

test('conditional PHP and Rust assertions are excluded', () => {
  const php = `public function testConditional(): void {
    if (false) { self::assertSame('<p>a</p>', (new CarveConverter())->convert('a')); }
  }
  public function testDirect(): void {
    self::assertSame('<p>b</p>', (new CarveConverter())->convert('b'));
  }`
  assert.deepEqual(phpAssertions(php, 'tests/ExampleTest.php').map((item) => item.input), ['b'])
  const rust = `#[test]
fn conditional() {
    if false { assert_eq!(carve::to_html("a"), "<p>a</p>"); }
}
#[test]
fn direct() {
    assert_eq!(carve::to_html("b"), "<p>b</p>");
}`
  assert.deepEqual(rustAssertions(rust, 'tests/example.rs').map((item) => item.input), ['b'])
})
