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
      const visit = (node) => {
        if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'expect') {
          const line = ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1
          const parent = node.parent
          let matcher = ts.isPropertyAccessExpression(parent) ? parent.name.text : ''
          if (matcher === 'not' && ts.isPropertyAccessExpression(parent.parent)) {
            matcher += `.${parent.parent.name.text}`
          }
          edits.push({ start: node.expression.getStart(ast), end: node.expression.getEnd(),
            value: `globalThis.__compat01Expect.bind(null, ${JSON.stringify(file)}, ${line}, ${JSON.stringify(matcher)})` })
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
