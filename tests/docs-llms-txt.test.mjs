// llms.txt is a static file outside VitePress, so its dead-link check does not cover it.
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'node:test'

const root = resolve(import.meta.dirname, '..')
const text = readFileSync(resolve(root, 'docs/public/llms.txt'), 'utf8')

test('llms.txt links only to files of this repository that exist', () => {
  const paths = [...text.matchAll(/raw\.githubusercontent\.com\/markup-carve\/carve\/main\/([^)#]+)/g)].map((match) => match[1])
  assert.ok(paths.length > 0)
  assert.deepEqual(paths.filter((path) => !existsSync(resolve(root, path))), [])
})

test('llms.txt follows the llms.txt outline: a title, a summary, then link lists', () => {
  assert.match(text, /^# .+\n\n> .+\n/)
  for (const section of text.split(/^## /m).slice(1)) {
    const lines = section.trim().split('\n').slice(2)
    assert.ok(lines.length > 0 && lines.every((line) => /^- \[[^\]]+\]\(https:\/\/[^)]+\): \S/.test(line)), section)
  }
})
