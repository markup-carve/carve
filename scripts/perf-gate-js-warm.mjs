#!/usr/bin/env node
// Render WARM, then SOURCE if given, in one process, printing the last output.
// The gate subtracts a WARM-only run from a WARM + SOURCE run, so startup,
// module compilation and first-call work cancel and one warm call remains.
import { pathToFileURL } from 'node:url'

const [, , cliPath, warmPath, inputPath] = process.argv
if (!cliPath || !warmPath) throw new Error('usage: perf-gate-js-warm CLI WARM [SOURCE]')
const { main } = await import(pathToFileURL(cliPath).href)
if (typeof main !== 'function') throw new Error(`${cliPath} does not export main`)

const write = process.stdout.write.bind(process.stdout)
let output = ''
process.stdout.write = chunk => {
  output += chunk
  return true
}
for (const path of inputPath ? [warmPath, inputPath] : [warmPath]) {
  output = ''
  process.argv = [process.execPath, cliPath, path]
  const status = main()
  if (status !== 0) throw new Error(`CLI exited ${status} on ${path}`)
}
process.stdout.write = write
// Returning would let V8 run a pending garbage collection before the process
// ends. A pipe takes a large output in one step only when it blocks.
process.stdout._handle?.setBlocking?.(true)
write(output, error => {
  if (error) throw error
  process.exit()
})
