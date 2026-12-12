// Resolve only 0.1 rows backed by the same literal input and output assertion
// in a named 0.2 test or conformance case. Unknown syntax stays open.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from '@babel/parser'
import { DATA_DIR, serializeData } from './compat-01.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const tags = { 'carve-js': '0.1.17' }
const hash = (value) => createHash('sha256').update(value).digest('hex').slice(0, 16)
const normalizedHtml = (html) => html.split('\n').map((line) => line.trim()).filter(Boolean).join('\n')

function git(dir, ...args) {
  return execFileSync('git', ['-C', dir, ...args], { encoding: 'utf8', maxBuffer: 1 << 28, stdio: ['ignore', 'pipe', 'ignore'] })
}

function filesBelow(dir, suffix) {
  if (!existsSync(dir)) return []
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    return entry.isDirectory() ? filesBelow(path, suffix) : path.endsWith(suffix) ? [path] : []
  })
}

function literal(node, env) {
  if (!node) return undefined
  if (node.type === 'StringLiteral') return node.value
  if (node.type === 'NumericLiteral' || node.type === 'BooleanLiteral') return node.value
  if (node.type === 'TemplateLiteral' && node.expressions.length === 0) return node.quasis[0].value.cooked
  if (node.type === 'Identifier') return env.get(node.name)
  if (node.type === 'BinaryExpression' && node.operator === '+') {
    const left = literal(node.left, env)
    const right = literal(node.right, env)
    return typeof left === 'string' && typeof right === 'string' ? left + right : undefined
  }
  if (node.type === 'ArrayExpression') {
    return node.elements.map((part) => literal(part, env))
  }
  return undefined
}

function calleeName(node) {
  if (node?.type === 'Identifier') return node.name
  if (node?.type === 'MemberExpression' && !node.computed && node.property.type === 'Identifier') return node.property.name
  return null
}

function sourceCall(node, env) {
  if (node?.type !== 'CallExpression' || node.arguments.length !== 1) return null
  const name = calleeName(node.callee)
  if (name === 'render' || name === 'renderHtml' || name === 'carveToHtml' || name === 'format' || name === 'carveToCarve') {
    const arg = node.arguments[0]
    const input = name === 'renderHtml' && arg?.type === 'CallExpression' && calleeName(arg.callee) === 'parse' && arg.arguments.length === 1
      ? literal(arg.arguments[0], env) : literal(arg, env)
    return typeof input === 'string' ? { input, operation: name === 'format' || name === 'carveToCarve' ? 'fmt' : 'html' } : null
  }
  return null
}

function assertions(body, env) {
  const out = []
  for (const statement of body.type === 'BlockStatement' ? body.body : []) {
    if (statement.type !== 'ExpressionStatement') continue
    const node = statement.expression
    if (node.type !== 'CallExpression' || !['toBe', 'toEqual', 'toStrictEqual'].includes(calleeName(node.callee))) continue
    const expected = literal(node.arguments[0], env)
    const expectCall = node.callee.object
    if (typeof expected !== 'string' || expectCall?.type !== 'CallExpression' || calleeName(expectCall.callee) !== 'expect') continue
    const source = sourceCall(expectCall.arguments[0], env)
    if (source) out.push({ ...source, expected })
  }
  return out
}

function testCall(node) {
  if (node.type !== 'CallExpression') return null
  const direct = calleeName(node.callee)
  if ((direct === 'it' || direct === 'test') && node.arguments.length >= 2) return { args: node.arguments, cases: null }
  const each = node.callee
  if (each?.type !== 'CallExpression' || calleeName(each.callee) !== 'each') return null
  if (!['it', 'test'].includes(calleeName(each.callee.object))) return null
  return { args: node.arguments, cases: each.arguments[0] }
}

function activeTests(statements) {
  const out = []
  for (const statement of statements) {
    if (statement.type !== 'ExpressionStatement' || statement.expression.type !== 'CallExpression') continue
    const node = statement.expression
    if (testCall(node)) {
      out.push(node)
      continue
    }
    if (calleeName(node.callee) !== 'describe') continue
    const callback = node.arguments[1]
    if (callback?.body?.type === 'BlockStatement') out.push(...activeTests(callback.body.body))
  }
  return out
}

export function jsAssertions(text, path) {
  let ast
  try { ast = parse(text, { sourceType: 'module', plugins: ['typescript', 'jsx'] }) } catch { return [] }
  if (/\b(?:describe|it|test)\.only\s*\(/.test(text)) return []
  const globals = new Map()
  for (const statement of ast.program.body) {
    if (statement.type !== 'VariableDeclaration') continue
    for (const node of statement.declarations) {
      if (node.id.type !== 'Identifier') continue
      const value = literal(node.init, globals)
      if (value !== undefined) globals.set(node.id.name, value)
    }
  }
  const out = []
  for (const node of activeTests(ast.program.body)) {
    const test = testCall(node)
    if (!test) continue
    const [label, body] = test.args
    const name = literal(label, globals)
    if (typeof name !== 'string' || !body || !['ArrowFunctionExpression', 'FunctionExpression'].includes(body.type)) continue
    const cases = test.cases ? literal(test.cases, globals) : [null]
    if (!Array.isArray(cases)) continue
    for (const values of cases) {
      const env = new Map(globals)
      if (test.cases) {
        if (!Array.isArray(values)) continue
        body.params.forEach((param, i) => { if (param.type === 'Identifier') env.set(param.name, values[i]) })
      }
      if (body.body.type === 'BlockStatement') {
        for (const statement of body.body.body) {
          if (statement.type !== 'VariableDeclaration' || statement.kind !== 'const') continue
          for (const binding of statement.declarations) {
            if (binding.id.type !== 'Identifier') continue
            const value = literal(binding.init, env)
            if (value !== undefined) env.set(binding.id.name, value)
          }
        }
      }
      const caseName = test.cases && Array.isArray(values) && typeof values[0] === 'string' ? values[0] : null
      for (const assertion of assertions(body.body, env)) out.push({ ...assertion, name, caseName, path })
    }
  }
  return out
}

export function oldJsAssertions(dir) {
  const paths = git(dir, 'ls-tree', '-r', '--name-only', tags['carve-js'], '--', 'test').split('\n')
    .filter((path) => path.endsWith('.test.ts'))
  return paths.flatMap((path) => jsAssertions(git(dir, 'show', `${tags['carve-js']}:${path}`), path))
}

export function oldJsFixtureAssertions(dir) {
  const paths = git(dir, 'ls-tree', '-r', '--name-only', tags['carve-js'], '--', 'test/fixtures').split('\n')
    .filter((path) => path.endsWith('.json'))
  const out = []
  for (const fixturePath of paths) {
    const runner = fixturePath.replace('/fixtures/', '/').replace(/\.json$/, '.test.ts')
    let text
    try { text = git(dir, 'show', `${tags['carve-js']}:${runner}`) } catch { continue }
    if (!text.includes('expect(normalized(carveToHtml(row.source))).toBe(normalized(row.html))')) continue
    if (!/html\.split\(['"]\\n['"]\)\.map\(\(line\) => line\.trim\(\)\)\.filter\(Boolean\)\.join\(['"]\\n['"]\)/.test(text)) continue
    let rows
    try { rows = JSON.parse(git(dir, 'show', `${tags['carve-js']}:${fixturePath}`)) } catch { continue }
    if (!Array.isArray(rows)) continue
    for (const row of rows) {
      if (typeof row.source !== 'string' || typeof row.html !== 'string' || typeof row.id !== 'string') continue
      out.push({ input: row.source, operation: 'html:normalized', expected: normalizedHtml(row.html), name: row.id, caseName: row.id, path: runner })
    }
  }
  return out
}

export function currentJsAssertions(dir) {
  return ['test', 'import/test', 'upgrade/test'].flatMap((folder) => filesBelow(join(dir, folder), '.test.ts'))
    .map((path) => [path, relative(dir, path)])
    .flatMap(([path, rel]) => jsAssertions(readFileSync(path, 'utf8'), rel))
}

export function specCases(dir) {
  const out = []
  const paths = ['spec/0.2/conformance/clause-cases.json', 'spec/0.2/conformance/examples.json']
  for (const path of paths) {
    const data = JSON.parse(readFileSync(join(dir, path), 'utf8'))
    for (const item of data.cases ?? data.examples ?? []) {
      const defaultRender = (item.kind === undefined || item.kind === 'render') &&
        Object.keys(item.options ?? {}).length === 0 && !item.host && !item.files
      if (defaultRender && typeof item.input === 'string' && typeof item.expected?.html === 'string') {
        out.push({ input: item.input, operation: 'html', expected: item.expected.html, ref: `carve:${path}#${item.id}` })
      }
    }
  }
  return out
}

const phpString = String.raw`("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')`

function phpLiteral(value) {
  if (value.startsWith("'")) return value.slice(1, -1).replace(/\\(['\\])/g, '$1')
  try { return JSON.parse(value) } catch { return undefined }
}

const conditionalBody = /\b(?:if|for|foreach|while|switch|try|catch|return|function|markTestSkipped|markTestIncomplete)\b/

export function phpAssertions(text, path) {
  const out = []
  const methods = [...text.matchAll(/public\s+function\s+(test\w+)\s*\(/g)]
  const pair = new RegExp(String.raw`^\s*(?:self::|\$this->)assertSame\(\s*${phpString}\s*,\s*(?:(?:\(new\s+CarveConverter\(\)\)|\$this->converter)->convert|Carve::render)\(\s*${phpString}\s*\)\s*\)`, 'gm')
  for (let i = 0; i < methods.length; i++) {
    const body = text.slice(methods[i].index, methods[i + 1]?.index ?? text.length)
    if (conditionalBody.test(body.slice(body.indexOf('{') + 1))) continue
    for (const match of body.matchAll(pair)) {
      const expected = phpLiteral(match[1])
      const input = phpLiteral(match[2])
      if (typeof input === 'string' && typeof expected === 'string') out.push({ input, expected, operation: 'html', name: methods[i][1], path })
    }
  }
  return out
}

export function phpProviderAssertions(text, path) {
  const methods = [...text.matchAll(/#\[DataProvider\(['"](\w+)['"]\)\]\s*public\s+function\s+(test\w+)\s*\(\s*string\s+\$source\s*,\s*string\s+\$expected/g)]
  const providers = [...text.matchAll(/public\s+static\s+function\s+(\w+)\s*\(/g)]
  const yieldPattern = new RegExp(String.raw`^\s*yield\s+${phpString}\s*=>\s*\[\s*${phpString}\s*,\s*${phpString}\s*,?\s*\]`, 'gm')
  const rows = []
  const bodyFrom = (start) => {
    const next = /(?:public|protected|private)\s+(?:static\s+)?function\s+/g
    next.lastIndex = text.indexOf('{', start) + 1
    return text.slice(start, next.exec(text)?.index ?? text.length)
  }
  for (const match of methods) {
    const body = bodyFrom(match.index)
    if (conditionalBody.test(body.slice(body.indexOf('{') + 1))) continue
    if (!/assertSame\(\$expected,\s*\(new CarveConverter\(\)\)->convert\(\$source\)\)/.test(body)) continue
    const provider = providers.find((item) => item[1] === match[1])
    if (!provider) continue
    for (const item of bodyFrom(provider.index).matchAll(yieldPattern)) {
      const name = phpLiteral(item[1])
      const input = phpLiteral(item[2])
      const expected = phpLiteral(item[3])
      if ([name, input, expected].every((value) => typeof value === 'string')) rows.push({ input, expected, operation: 'html', name: match[2], caseName: name, path })
    }
  }
  return rows
}

export function phpEvidence(dir, tag = null) {
  const paths = tag ? git(dir, 'ls-tree', '-r', '--name-only', tag, '--', 'tests').split('\n').filter((path) => path.endsWith('Test.php'))
    : filesBelow(join(dir, 'tests'), 'Test.php').map((path) => relative(dir, path))
  return paths.flatMap((path) => {
    const text = tag ? git(dir, 'show', `${tag}:${path}`) : readFileSync(join(dir, path), 'utf8')
    return [...phpAssertions(text, path), ...phpProviderAssertions(text, path)]
  })
}

export function rustEvidence(dir, tag = null) {
  const paths = tag ? git(dir, 'ls-tree', '-r', '--name-only', tag, '--', 'tests', 'src').split('\n').filter((path) => path.endsWith('.rs'))
    : [...filesBelow(join(dir, 'tests'), '.rs'), ...filesBelow(join(dir, 'src'), '.rs')].map((path) => relative(dir, path))
  return paths.flatMap((path) => {
    const text = tag ? git(dir, 'show', `${tag}:${path}`) : readFileSync(join(dir, path), 'utf8')
    return rustAssertions(text, path)
  })
}

export function rustAssertions(text, path) {
  const pattern = /^\s*assert_eq!\(\s*carve::(?:to_html|to_markdown|markdown_to_carve)\(\s*("(?:\\.|[^"\\])*")\s*\)\s*,\s*("(?:\\.|[^"\\])*")/gm
  const functions = [...text.matchAll(/#\[test\]\s*fn\s+(\w+)\s*\(/g)]
  const out = []
  for (let i = 0; i < functions.length; i++) {
    const from = functions[i].index
    const body = text.slice(from, functions[i + 1]?.index ?? text.length)
    if (/\b(?:if|for|while|match|return)\b/.test(body.slice(body.indexOf('{') + 1))) continue
    for (const match of body.matchAll(pattern)) {
      let input, expected
      try { input = JSON.parse(match[1]); expected = JSON.parse(match[2]) } catch { continue }
      const operation = match[0].includes('to_html') ? 'html' : match[0].includes('to_markdown') ? 'markdown' : 'fmt'
      const line = text.slice(0, from + match.index).split('\n').length
      out.push({ input, expected, operation, name: functions[i][1], line, path })
    }
  }
  return out
}

function oldNameFits(row, assertion) {
  const name = assertion.caseName ?? assertion.name
  const line = /\[line (\d+)\]/.exec(row.test)
  return row.test.toLowerCase().includes(name.toLowerCase()) && (!line || assertion.line === undefined || assertion.line === Number(line[1]))
}

function key(item) { return JSON.stringify([item.input, item.operation, item.expected]) }

export function resolveRows(data, old, current) {
  const oldByHash = new Map()
  for (const item of old) {
    const id = hash(item.input)
    if (!oldByHash.has(id)) oldByHash.set(id, [])
    oldByHash.get(id).push(item)
  }
  const currentByKey = new Map()
  for (const item of current) {
    if (!currentByKey.has(key(item))) currentByKey.set(key(item), [])
    currentByKey.get(key(item)).push(item)
  }
  let ported = 0
  const samples = []
  for (const row of data.rows) {
    if (row.status !== 'open' || !row.input) continue
    const candidates = (oldByHash.get(row.input) ?? []).filter((item) => item.path === row.file && oldNameFits(row, item))
    const expectations = new Set(candidates.map(key))
    if (expectations.size !== 1) continue
    const [oldItem] = candidates
    const pins = currentByKey.get(key(oldItem)) ?? []
    const refs = [...new Set(pins.map((pin) => pin.ref))].sort()
    if (refs.length === 0) continue
    row.status = 'ported'
    row.ref = refs[0]
    ported++
    if (samples.length < 20) samples.push({ input: oldItem.input, old: `${row.file}::${row.test}`, pin: row.ref })
  }
  return { ported, samples }
}

export function resolveRemovedRows(data, old, cases, upgrades, guide) {
  const oldByHash = new Map()
  for (const item of old) {
    const id = hash(item.input)
    if (!oldByHash.has(id)) oldByHash.set(id, [])
    oldByHash.get(id).push(item)
  }
  const casesByInput = new Map()
  for (const item of cases) {
    if (!casesByInput.has(item.input)) casesByInput.set(item.input, [])
    casesByInput.get(item.input).push(item)
  }
  let removed = 0
  for (const row of data.rows) {
    if (row.status !== 'open' || !row.input) continue
    const assertions = (oldByHash.get(row.input) ?? []).filter((item) => item.path === row.file && oldNameFits(row, item) && item.operation === 'html')
    if (new Set(assertions.map(key)).size !== 1) continue
    const input = assertions[0].input
    const guideRows = upgrades.filter((item) => item.from === input && item.kind !== 'none' && new RegExp(`^\\| ${item.id} \\|`, 'm').test(guide))
    if (guideRows.length !== 1) continue
    const expected = new Set((casesByInput.get(input) ?? []).filter((item) => item.operation === 'html').map((item) => item.expected))
    if (expected.size !== 1 || expected.has(assertions[0].expected)) continue
    row.status = 'removed'
    row.ref = `carve:spec/0.2/UPGRADING.md#${guideRows[0].id}`
    removed++
  }
  return removed
}

export function resolveCompat({ rootDir = root, engines = dirname(rootDir), write = false } = {}) {
  const jsDir = join(engines, 'carve-js')
  const phpDir = join(engines, 'carve-php')
  const rsDir = join(engines, 'carve-rs')
  for (const dir of [jsDir, phpDir, rsDir]) if (!existsSync(join(dir, '.git'))) throw new Error(`engine checkout missing: ${dir}`)
  const cases = specCases(rootDir)
  const upgrades = JSON.parse(readFileSync(join(rootDir, 'spec/0.2/data/upgrade-map.json'), 'utf8')).source
  const guide = readFileSync(join(rootDir, 'spec/0.2/UPGRADING.md'), 'utf8')
  const jsOld = [...oldJsAssertions(jsDir), ...oldJsFixtureAssertions(jsDir)]
  const jsCurrent = [
    ...currentJsAssertions(jsDir).map((item) => ({ ...item, ref: `carve-js:${item.path}::${item.name}` })),
    ...cases,
  ]
  for (const item of [...jsCurrent]) {
    if (item.operation === 'html') jsCurrent.push({ ...item, operation: 'html:normalized', expected: normalizedHtml(item.expected) })
  }
  const phpOld = phpEvidence(phpDir, '0.1.18')
  const phpCurrent = [...phpEvidence(phpDir).map((item) => ({ ...item, ref: `carve-php:${item.path}::${item.name}` })), ...cases]
  const rsOld = rustEvidence(rsDir, '0.1.14')
  const rsCurrent = [...rustEvidence(rsDir).map((item) => ({ ...item, ref: `carve-rs:${item.path}::${item.name}` })), ...cases]
  if (process.argv.includes('--stats')) console.error(`evidence: JS ${jsOld.length}/${jsCurrent.length}, PHP ${phpOld.length}/${phpCurrent.length}, Rust ${rsOld.length}/${rsCurrent.length} (old/current)`)
  const summary = []
  for (const file of readdirSync(join(rootDir, DATA_DIR)).filter((name) => name.endsWith('.json')).sort()) {
    const path = join(rootDir, DATA_DIR, file)
    const data = JSON.parse(readFileSync(path, 'utf8'))
    const evidence = {
      'carve-js.json': [jsOld, jsCurrent],
      'carve-php.json': [phpOld, phpCurrent],
      'carve-rs.json': [rsOld, rsCurrent],
    }[file]
    const matched = evidence ? resolveRows(data, ...evidence) : { ported: 0, samples: [] }
    const removed = evidence ? resolveRemovedRows(data, evidence[0], cases, upgrades, guide) : 0
    const result = { ported: matched.ported, removed, samples: matched.samples }
    const open = data.rows.filter((row) => row.status === 'open').length
    data.baseline.open = open
    if (write) writeFileSync(path, serializeData(data))
    const reasons = {}
    for (const row of data.rows) {
      if (row.status !== 'open') continue
      const kind = row.ref.startsWith('https://github.com/') ? 'ticket' : row.ref
      reasons[kind] = (reasons[kind] ?? 0) + 1
    }
    summary.push({ file, ported: result.ported, removed: result.removed, open, reasons, samples: result.samples })
  }
  return summary
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const write = process.argv.includes('--write')
  for (const item of resolveCompat({ write })) {
    console.log(`${item.file}: ${item.ported} ported, ${item.removed} removed, ${item.open} open`)
    console.log(JSON.stringify(item.reasons))
    for (const sample of item.samples) console.log(`  ${JSON.stringify(sample)}`)
  }
}
