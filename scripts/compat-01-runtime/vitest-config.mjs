import { defineConfig } from 'vitest/config'
import ts from 'typescript'

export default defineConfig({
  plugins: [{
    name: 'compat-01-observe-assertions',
    enforce: 'pre',
    transform(source, id) {
      const root = process.cwd()
      if (!id.startsWith(`${root}/test/`) || !id.endsWith('.test.ts')) return
      const file = id.slice(root.length + 1)
      const ast = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TS)
      const edits = []
      const helpers = new Map()
      for (const statement of ast.statements) {
        if (!ts.isVariableStatement(statement)) continue
        for (const declaration of statement.declarationList.declarations) {
          if (!ts.isIdentifier(declaration.name) || !ts.isArrowFunction(declaration.initializer) ||
            declaration.initializer.parameters.length !== 1 ||
            !ts.isIdentifier(declaration.initializer.parameters[0].name)) continue
          const parameter = declaration.initializer.parameters[0].name.text
          const steps = stringSteps(declaration.initializer.body, parameter)
          if (steps?.length) helpers.set(declaration.name.text, steps)
        }
      }
      const visit = (node) => {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'expect') {
          const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1
          const parent = node.parent
          let matcher = ts.isPropertyAccessExpression(parent) ? parent.name.text : ''
          if (matcher === 'not' && ts.isPropertyAccessExpression(parent.parent)) {
            matcher += `.${parent.parent.name.text}`
          }
          const arg = node.arguments[0]
          const transform = arg && ts.isCallExpression(arg) && ts.isIdentifier(arg.expression) &&
            arg.arguments.length === 1 ? helpers.get(arg.expression.text) ?? null : null
          const scalarPath = arg && ts.isPropertyAccessExpression(arg) &&
            ts.isCallExpression(arg.expression) && ts.isIdentifier(arg.expression.expression) &&
            arg.expression.expression.text === 'selectIncludeRegion' ? [arg.name.text] : null
          edits.push({ start: node.expression.getStart(ast), end: node.expression.getEnd(),
            value: `globalThis.__compat01Expect.bind(null, ${JSON.stringify(file)}, ${line}, ${JSON.stringify(matcher)}, ${JSON.stringify(transform)}, ${JSON.stringify(scalarPath)})` })
        }
        ts.forEachChild(node, visit)
      }
      visit(ast)
      for (const edit of edits.sort((a, b) => b.start - a.start)) {
        source = source.slice(0, edit.start) + edit.value + source.slice(edit.end)
      }
      return source
    },
  }],
  test: { include: ['test/**/*.test.ts'], setupFiles: ['test/rule-a-todo.setup.ts', '_compat01-setup.ts'],
    isolate: false, maxWorkers: 4, minWorkers: 4, maxConcurrency: 1 },
})

function literal(node) {
  if (ts.isStringLiteral(node)) return node.text
  if (ts.isRegularExpressionLiteral(node)) {
    const raw = node.text
    const end = raw.lastIndexOf('/')
    return { regex: raw.slice(1, end), flags: raw.slice(end + 1) }
  }
  return undefined
}

function stringSteps(node, parameter) {
  if (ts.isIdentifier(node) && node.text === parameter) return []
  if (!ts.isCallExpression(node) || !ts.isPropertyAccessExpression(node.expression)) return null
  const prior = stringSteps(node.expression.expression, parameter)
  if (!prior) return null
  const method = node.expression.name.text
  if (method === 'trim' && node.arguments.length === 0) return [...prior, { method }]
  if ((method === 'split' || method === 'join') && node.arguments.length === 1) {
    const arg = literal(node.arguments[0])
    return typeof arg === 'string' ? [...prior, { method, args: [arg] }] : null
  }
  if ((method === 'replace' || method === 'replaceAll') && node.arguments.length === 2) {
    const args = node.arguments.map(literal)
    return args.every((arg) => arg !== undefined) ? [...prior, { method, args }] : null
  }
  if (method === 'filter' && node.arguments.length === 1 &&
    ts.isIdentifier(node.arguments[0]) && node.arguments[0].text === 'Boolean') {
    return [...prior, { method: 'filterBoolean' }]
  }
  if (method === 'map' && node.arguments.length === 1 && ts.isArrowFunction(node.arguments[0])) {
    const fn = node.arguments[0]
    if (fn.parameters.length !== 1 || !ts.isIdentifier(fn.parameters[0].name) ||
      JSON.stringify(stringSteps(fn.body, fn.parameters[0].name.text)) !== JSON.stringify([{ method: 'trim' }])) return null
    return [...prior, { method: 'mapTrim' }]
  }
  return null
}
