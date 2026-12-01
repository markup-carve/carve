// Seeds resources/compat/01-assertions/ from the 0.1 test-port audit ledgers
// (zpa-*.ledger.crv) and the test inventories of the 0.1 release tags.
//
//   node scripts/compat01-seed.mjs --ledgers <dir> --engines <dir>
//
// The engine checkouts must have the 0.1 release tags. Rerunning overwrites the
// data files, so later hand edits (a row moved to ported) are lost: seed once,
// then maintain the rows by hand.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serializeData } from './compat-01.mjs'

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const outDir = join(repo, 'resources/compat/01-assertions')

const TAGS = { 'carve-js': '0.1.17', 'carve-php': '0.1.18', 'carve-rs': '0.1.14', carve: '0.1.14' }
const LEDGERS = {
  'carve-js': ['zpa-js1', 'zpa-js2', 'zpa-js3'],
  'carve-php': ['zpa-php1', 'zpa-php2', 'zpa-php3'],
  'carve-rs': ['zpa-rs1', 'zpa-rs2', 'zpa-rs3'],
}
// Satellites from the zsa audit briefs. None has a ledger yet.
const SATELLITES = `astro-carve cakephp-carve carve-components carve-css carve-go carve-grammars
carve-hexapdf carve-latex carve-lsp carve-mcp carve-okf carve-pdf carve-php-chat
carve-php-media-embed carve-press carve-py carve-rb carve-sile carve-skill carve-wasm
docling-carve docusaurus-carve echo-carve eleventy-carve emacs-carve helix-carve
highlightjs-carve homebrew-carve hugo-carve intellij-carve jekyll-carve laravel-carve
mkdocs-carve obsidian-carve pandoc-carve pdf-to-carve pygments-carve reveal-carve
rouge-carve shopware-carve sublime-carve sublime-carve-lsp symfony-carve tempest-carve
tempest-highlight-carve tree-sitter-carve unified-carve vim-carve vite-plugin-carve
vscode-carve webpack-loader-carve wp-carve zed-carve zensical-carve`.split(/\s+/)

function args() {
  const out = {}
  const argv = process.argv.slice(2)
  for (let i = 0; i < argv.length; i += 2) out[argv[i].replace(/^--/, '')] = argv[i + 1]
  if (!out.ledgers || !out.engines) throw new Error('usage: --ledgers <dir> --engines <dir>')
  return out
}

const hash = (input) => (typeof input === 'string' ? createHash('sha256').update(input).digest('hex').slice(0, 16) : null)

function git(dir, ...a) {
  return execFileSync('git', ['-C', dir, ...a], { encoding: 'utf8', maxBuffer: 1 << 28 })
}

function inventory(name, dir) {
  const files = git(dir, 'ls-tree', '-r', '--name-only', TAGS[name]).split('\n').filter(Boolean)
  if (name === 'carve-js') return files.filter((f) => /^test\/.*\.test\.ts$/.test(f))
  if (name === 'carve-php') return files.filter((f) => /^tests\/.*Test\.php$/.test(f))
  if (name === 'carve-rs') {
    return files.filter((f) => f.endsWith('.rs') && git(dir, 'show', `${TAGS[name]}:${f}`).includes('#[test]'))
  }
  // carve: one entry per case, the path without its extensions.
  const cases = new Set(files.filter((f) => f.startsWith('tests/')).map((f) => f.replace(/(\.[A-Za-z0-9]+)+$/, '')))
  return [...cases]
}

// Splits a Carve table row at cell pipes that are outside code spans.
function cells(line) {
  const out = []
  let cur = ''
  for (let i = 1; i < line.length; i++) {
    if (line[i] === '`') {
      let run = 0
      while (line[i + run] === '`') run++
      const ticks = '`'.repeat(run)
      const close = line.indexOf(ticks, i + run)
      if (close < 0) {
        cur += line.slice(i)
        break
      }
      cur += line.slice(i, close + run)
      i = close + run - 1
    } else if (line[i] === '\\' && line[i + 1] === '|') {
      cur += '|'
      i++
    } else if (line[i] === '|') {
      out.push(cur.trim())
      cur = ''
    } else cur += line[i]
  }
  if (cur.trim()) out.push(cur.trim())
  return out.map((c) => c.replace(/^(`+)(.*)\1$/s, '$2').trim())
}

// The value of the first code span at `from`, and the index after it.
function span(line, from) {
  const open = line.indexOf('`', from)
  if (open < 0) return null
  let run = 0
  while (line[open + run] === '`') run++
  const close = line.indexOf('`'.repeat(run), open + run)
  if (close < 0) return null
  return { value: line.slice(open + run, close), end: close + run }
}

function jsonLines(text) {
  const rows = []
  for (const line of text.split('\n')) {
    if (!line.startsWith('{"')) continue
    try {
      rows.push(JSON.parse(line))
    } catch {
      // a truncated preview line, not a row
    }
  }
  return rows
}

function jsonBlocks(text) {
  const blocks = []
  const re = /^```json\n([\s\S]*?)\n```$/gm
  let m
  while ((m = re.exec(text))) {
    try {
      blocks.push({ at: m.index, value: JSON.parse(m[1]) })
    } catch {
      blocks.push({ at: m.index, value: null })
    }
  }
  return blocks
}

function parseJs1(text) {
  const rows = []
  let file = null
  for (const line of text.split('\n')) {
    const h = /^### (test\/\S+)$/.exec(line)
    if (h) file = h[1]
    if (!file || !line.startsWith('- `')) continue
    const name = span(line, 2)
    const cls = /; class ([A-Z-]+);/.exec(line)
    if (!name || !cls) continue
    let input = null
    const at = line.indexOf('; input ', name.end)
    if (at >= 0) {
      const v = span(line, at)
      try {
        input = JSON.parse(v.value)
      } catch {}
    }
    rows.push({ file, test: JSON.parse(name.value), input, cls: cls[1], ref: line.slice(line.indexOf('; class ')), pin: null })
  }
  return rows
}

function parseTable(text) {
  const rows = []
  for (const line of text.split('\n')) {
    if (!line.startsWith('| ') || line.startsWith('|=')) continue
    const c = cells(line)
    if (c.length < 4 || !/^[A-Z][A-Z-]+$/.test(c[2])) continue
    rows.push({ file: c[0], test: c[1], input: null, cls: c[2], ref: `${c[3]} ${c[4] ?? ''}`, pin: null })
  }
  return rows
}

function parseJs3(text) {
  const rows = []
  const blocks = jsonBlocks(text)
  const re = /^### \d+ (\S+?):(\d+) (.*)$/gm
  const heads = [...text.matchAll(re)]
  heads.forEach((m, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : text.length
    const body = text.slice(m.index, end)
    const cls = /^- class: ([A-Z-]+)/m.exec(body)
    if (!cls) return
    const block = blocks.find((b) => b.at > m.index && b.at < end)?.value
    rows.push({
      file: m[1],
      test: `${block?.case ?? m[3]} [line ${m[2]}]`,
      input: typeof block?.input === 'string' ? block.input : null,
      cls: cls[1],
      ref: body.slice(0, 1200),
      pin: /^- 0\.2 test: (.*)$/m.exec(body)?.[1] ?? null,
    })
  })
  return rows
}

function parseRs3(text) {
  const rows = []
  const blocks = jsonBlocks(text)
  const heads = [...text.matchAll(/^### (.*)$/gm)]
  heads.forEach((m, i) => {
    const end = i + 1 < heads.length ? heads[i + 1].index : text.length
    const body = text.slice(m.index, end)
    const cls = /^Class: ([A-Z-]+)\./m.exec(body)
    if (!cls) return
    const block = blocks.find((b) => b.at > m.index && b.at < end)?.value
    const head = /((?:tests|src)\/\S+?\.rs)(?::(\d+))?(?: (.*))?$/.exec(m[1])
    // Table-driven groups name their file in the section intro, or only the
    // test function (see nameUnnamed); the rest keep their ledger section.
    const section = text.lastIndexOf('\n## ', m.index)
    const intro = text.slice(section, text.indexOf('\n### ', section + 1))
    const path = /(?:tests|src)\/[\w/-]+\.rs/
    const file = head?.[1] ?? block?.path ?? path.exec(body)?.[0] ?? path.exec(intro)?.[0] ?? `(${/^\n## (.*)/.exec(intro)?.[1] ?? 'unnamed'})`
    const name = head?.[3] ?? (head ? (block?.assertion ?? 'assertion') : m[1])
    rows.push({
      file,
      test: head?.[2] ? `${name} [line ${head[2]}]` : name,
      input: [block?.['0.1 source'], block?.input].find((v) => typeof v === 'string') ?? null,
      cls: cls[1],
      ref: body.split('\n').find((l) => l.startsWith('Class:')),
      pin: /0\.2 test: ([^.]*(?:\.[a-z]+[^.]*)?)\./.exec(body)?.[1] ?? null,
    })
  })
  return rows
}

function parsePhp(text) {
  return jsonLines(text)
    .filter((r) => r.class)
    .map((r) => ({
      file: r.path ?? r['path@0.1.18'],
      test: r.method ? `${r.method} / ${r.case}` : r.case,
      input: r.source ?? r['input@0.1.18'] ?? r.input ?? null,
      cls: r.class,
      ref: [r.ref, r['clause/report'], (r.upgrade_records ?? []).join(' ')].filter(Boolean).join(' '),
      pin: r['0.2 test'] ?? (r.pin && r.pin !== 'unpinned' ? r.pin : null),
    }))
}

const PARSERS = {
  'zpa-js1': parseJs1,
  'zpa-js2': parseTable,
  'zpa-js3': parseJs3,
  'zpa-php1': parsePhp,
  'zpa-php2': parsePhp,
  'zpa-php3': parsePhp,
  'zpa-rs1': parseTable,
  'zpa-rs2': () => [],
  'zpa-rs3': parseRs3,
}

// Paths a ledger lists under its NOT AUDITED heading (up to the next level-2 heading).
function notAudited(text) {
  const at = text.search(/^## NOT AUDITED/m)
  if (at < 0) return new Set()
  const rest = text.slice(at + 3)
  const next = rest.search(/^## /m)
  const section = next < 0 ? rest : rest.slice(0, next)
  return new Set(section.match(/(?:test|tests|src)\/[\w./-]+\.(?:ts|php|rs|js|mjs)/g) ?? [])
}

function upgradeRows() {
  const text = readFileSync(join(repo, 'spec/0.2/UPGRADING.md'), 'utf8')
  return new Set([...text.matchAll(/^\| (U-\d+) \|/gm)].map((m) => m[1]))
}

function ticket(ref) {
  const m = /(?:markup-carve\/)?\b(carve(?:-[a-z0-9]+)*)#(\d+)/.exec(ref ?? '')
  return m ? `https://github.com/markup-carve/${m[1]}/issues/${m[2]}` : null
}

function classify(row, repoName, uRows) {
  const ref = row.ref ?? ''
  if (row.cls === 'HOLDS') {
    const pin = /^(tests?\/\S+?)::(\w+)$/.exec(row.pin ?? '')
    return pin ? { status: 'ported', ref: `${repoName}:${pin[1]}::${pin[2]}` } : { status: 'open', ref: 'unpinned' }
  }
  if (row.cls === 'INTENDED' || row.cls === 'GONE-BY-DESIGN') {
    const u = (ref.match(/\bU-\d+\b/g) ?? []).find((id) => uRows.has(id))
    return u ? { status: 'removed', ref: `carve:spec/0.2/UPGRADING.md#${u}` } : { status: 'open', ref: 'undocumented' }
  }
  if (row.cls === 'REGRESSION') return { status: 'open', ref: ticket(ref) ?? 'unfiled' }
  return { status: 'open', ref: 'unclear' }
}

function build(repoName, tag, rows, files, partial) {
  const seen = new Set()
  const out = []
  for (const r of rows) {
    const key = JSON.stringify(r)
    if (seen.has(key)) continue
    seen.add(key)
    out.push(r)
  }
  const classified = new Set(out.map((r) => r.file))
  for (const f of files) {
    if (!classified.has(f) || partial.has(f)) out.push({ file: f, test: '*', input: null, status: 'open', ref: 'not-audited' })
  }
  out.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : 0))
  const open = out.filter((r) => r.status === 'open').length
  return { repo: repoName, tag, baseline: { open }, rows: out }
}

// Some carve-rs ledger groups give only the test function; find its file at the tag.
function nameUnnamed(rows, dir) {
  const fns = new Map()
  const grep = git(dir, 'grep', '-n', '-E', '^\\s*(pub )?fn [a-z0-9_]+', TAGS['carve-rs'], '--', '*.rs')
  for (const line of grep.split('\n')) {
    const m = /^[^:]+:([^:]+):\d+:\s*(?:pub )?fn ([a-z0-9_]+)/.exec(line)
    if (m && !fns.has(m[2])) fns.set(m[2], m[1])
  }
  for (const r of rows) {
    if (!r.file.startsWith('(')) continue
    const fn = (r.test.match(/[a-z0-9]+(?:_[a-z0-9]+)+/g) ?? []).find((w) => fns.has(w))
    if (fn) r.file = fns.get(fn)
  }
}

function main() {
  const { ledgers, engines } = args()
  const uRows = upgradeRows()
  mkdirSync(outDir, { recursive: true })
  const satelliteRows = new Map(SATELLITES.map((s) => [s, []]))
  for (const [name, list] of Object.entries(LEDGERS)) {
    const dir = join(engines, name)
    const files = inventory(name, dir)
    const own = new Set(files)
    const rows = []
    const partial = new Set()
    for (const l of list) {
      const path = join(ledgers, `${l}.ledger.crv`)
      if (!existsSync(path)) throw new Error(`missing ledger ${path}`)
      const text = readFileSync(path, 'utf8')
      for (const f of notAudited(text)) partial.add(f)
      const parsed = PARSERS[l](text)
      const byClass = {}
      for (const r of parsed) byClass[r.cls] = (byClass[r.cls] ?? 0) + 1
      console.log(l, JSON.stringify(byClass))
      for (const r of parsed) {
        const kit = /^carve-grammars@[^:]+:(.+)$/.exec(r.file)
        if (kit) r.file = kit[1]
        const row = { file: r.file, test: r.test, input: hash(r.input), ...classify(r, name, uRows) }
        // The carve-php slice 3 audit also covered the Tiptap kit tests of carve-grammars.
        if (kit || (!own.has(r.file) && /^tests\/[^/]+\.(js|ts)$/.test(r.file))) satelliteRows.get('carve-grammars').push(row)
        else rows.push(row)
      }
    }
    if (name === 'carve-rs') nameUnnamed(rows, dir)
    const data = build(name, TAGS[name], rows, files, partial)
    writeFileSync(join(outDir, `${name}.json`), serializeData(data))
    console.log(name, data.rows.length, 'rows,', data.baseline.open, 'open')
  }
  const carve = build('carve', TAGS.carve, [], inventory('carve', repo), new Set())
  writeFileSync(join(outDir, 'carve.json'), serializeData(carve))
  console.log('carve', carve.rows.length, 'rows')
  const sat = []
  for (const [s, rows] of satelliteRows) {
    sat.push(...rows.map((r) => ({ ...r, file: `${s}:${r.file}` })))
    sat.push({ file: `${s}:*`, test: '*', input: null, status: 'open', ref: 'not-audited' })
  }
  const satellites = build('satellites', null, sat, [], new Set())
  writeFileSync(join(outDir, 'satellites.json'), serializeData(satellites))
  console.log('satellites', satellites.rows.length, 'rows')
}

main()
