#!/usr/bin/env node
// Count one real CLI invocation after module loading. The FIFO controls let
// perf exclude process startup without changing the invocation's JIT path.
import { openSync, readFileSync, readSync, writeFileSync, writeSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const [, , version, cliPath, inputPath] = process.argv
if (!['main', 'release'].includes(version) || !cliPath || !inputPath) {
  throw new Error('usage: perf-gate-js-controlled VERSION CLI SOURCE')
}
const module = await import(pathToFileURL(cliPath).href)
const control = openSync(process.env.CARVE_PERF_CONTROL, 'r+')
const ack = openSync(process.env.CARVE_PERF_ACK, 'r+')
function signal(command) {
  writeSync(control, `${command}\n`)
  const byte = Buffer.alloc(1)
  let answer = ''
  while (!answer.endsWith('ack\n')) {
    if (readSync(ack, byte, 0, 1, null) !== 1) throw new Error('perf control closed')
    if (byte[0] !== 0) answer += byte.toString()
  }
}

const io = {
  readStdin: async () => '',
  readFile: path => readFileSync(path, 'utf8'),
  writeFile: (path, content) => writeFileSync(path, content, 'utf8'),
  write: content => process.stdout.write(content),
  writeErr: content => process.stderr.write(content),
}
process.argv = [process.execPath, cliPath, inputPath]
signal('enable')
let status
try {
  status = version === 'main' ? module.main() : await module.run(['render', inputPath], io)
} finally {
  signal('disable')
}
if (status !== 0) throw new Error(`CLI exited ${status}`)
