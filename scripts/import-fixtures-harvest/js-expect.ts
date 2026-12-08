// Reads a JSON array of {from, input, options, complete} from the file in argv[2] and prints the carve-js
// expected object of each call. Run with the carve-js checkout as argv[3].
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const root = process.argv[3]
const importer = await import(pathToFileURL(join(root, 'import/src/index.ts')).href)
const core = await import(pathToFileURL(join(root, 'src/index.ts')).href)

const strip = (tree: object) => JSON.parse(JSON.stringify(tree, (key, value) =>
  key === 'pos' || key === 'segments' || key === 'srcByteLength' ? undefined : value))

const loss = (d: { code: string, path?: string, range?: { startOffset: number, endOffset: number } }) => {
  const out: Record<string, unknown> = { code: d.code }
  if (d.path !== undefined) out['path'] = d.path
  if (d.range !== undefined) out['range'] = { startOffset: d.range.startOffset, endOffset: d.range.endOffset }
  return out
}
const losses = (list: { channel?: string }[]) => list.filter(d => d.channel !== 'import-assessment').map(d => loss(d as never))

const calls = JSON.parse(readFileSync(process.argv[2], 'utf8')) as { from: string, input: string, options: object, complete: boolean }[]
const out = calls.map((call) => {
  const complete = call.complete ? { lossesComplete: true } : {}
  try {
    const result = importer.importDocument(call.input, { ...call.options, from: call.from })
    const tree = strip(JSON.parse(core.encodeTree(result.tree)))
    delete tree.extensions
    delete tree.data
    return { tree, carve: result.source, losses: losses(result.diagnostics), ...complete }
  } catch (error) {
    if (error instanceof importer.ImportInputError || (error as Error)?.constructor?.name === 'ImportLimitError') {
      return { refusal: 'import-input-invalid', losses: [] }
    }
    if (error instanceof core.CarveRenderError) {
      return { refusal: 'render-loss', losses: losses((error as { diagnostics: [] }).diagnostics), ...complete }
    }
    return { error: `${(error as Error)?.name}: ${(error as Error)?.message}` }
  }
})
process.stdout.write(JSON.stringify(out))
