---
description: Daily 0.2 conformance numbers per engine and area, and how the corpus checks implementations.
---

# Conformance

Every engine runs one shared 0.2 corpus. A workflow in this repository replays
it each day against the current `main` of carve-js, carve-php and carve-rs, and
publishes the pass rate per engine and area below.

## Current numbers

<!-- conformance-table:start -->
Measured 2026-12-01 against the main heads of carve-js [`161471775`](https://github.com/markup-carve/carve-js/commit/161471775b15fd3ae7ec47a6db0b88afb3c2d8d2), carve-php [`3adda7126`](https://github.com/markup-carve/carve-php/commit/3adda7126aa11ba905ca60e04db781dd360a5edd), carve-rs [`3ec06d3a9`](https://github.com/markup-carve/carve-rs/commit/3ec06d3a9d24d97b2d904d29b9a629cf43811ec3).

| Area | carve-js | carve-php | carve-rs |
|---|---:|---:|---:|
| render | 100.00% (829 / 829) | 99.76% (827 / 829) | 99.88% (828 / 829) |
| import | 100.00% (204 / 204) | 100.00% (204 / 204) | 100.00% (204 / 204) |
| export | 100.00% (4 / 4) | 100.00% (4 / 4) | 100.00% (4 / 4) |
| format | 100.00% (150 / 150) | 100.00% (150 / 150) | 100.00% (150 / 150) |
| write | 100.00% (131 / 131) | 100.00% (131 / 131) | 100.00% (131 / 131) |
| parse | 100.00% (178 / 178) | 100.00% (178 / 178) | 100.00% (178 / 178) |
| cli | 100.00% (172 / 172) | 100.00% (172 / 172) | 100.00% (172 / 172) |
| lint | 99.77% (850 / 852) | 100.00% (852 / 852) | 100.00% (852 / 852) |
| tree | 100.00% (794 / 794) | 100.00% (794 / 794) | 99.75% (792 / 794) |
| examples | 100.00% (666 / 666) | 100.00% (666 / 666) | 100.00% (666 / 666) |
| extensions | 100.00% (135 / 135) | 100.00% (135 / 135) | 100.00% (135 / 135) |
| catalog | 98.90% (180 / 182) | 99.45% (181 / 182) | 99.45% (181 / 182) |
| upgrade | 100.00% (3100 / 3100) | not measured | not measured |
<!-- conformance-table:end -->

A cell shows the pass rate to two decimals and the passing cases over all cases
of that area. A case the engine does not offer at all counts as not passing.
Rules the catalog marks obsolete, void or engine-local are left out.

| Area | Cases |
|---|---|
| render | Clause cases that render HTML |
| import | Clause cases for the HTML importer |
| export | Clause cases for the Markdown, plain-text and ANSI exports |
| format | Clause cases for `carve fmt` |
| write | Clause cases for the writer |
| parse | Clause cases for the tree, source layout and position calls |
| cli | Clause cases that run the `carve` program |
| lint | Clause cases for lint diagnostics |
| tree | Tree fixtures, refused trees, layout fixtures, and the tree, diff, patch, fingerprint and migrate clause cases |
| examples | Every example of the specification documents |
| extensions | The standard extension corpus |
| catalog | Lint catalog rules: a rule passes when every case that expects it gets it |
| upgrade | Real 0.1 example sources the carve-js upgrade tool upgrades cleanly; only carve-js has the tool |

The same numbers are in `conformance.json` at the site root, and each
engine and area has a [shields](https://shields.io/badges/endpoint-badge)
endpoint badge at `badges/conformance-<engine>-<area>.json`,
for example `badges/conformance-carve-rs-render.json`. The 0.1 numbers stay on
the 0.1 docs; they measured a different corpus with different rules.

## The corpus

The corpus is plain JSON in `spec/0.2/conformance/`, with one JSON Schema
(`schema.json`) for its core files. The corpus README, linked at the end of
this page, lists every file, including the staged ones that the readiness gate does not
load yet. The main files:

| File | Holds | Made by |
|---|---|---|
| `examples.json` | Every example of the specification documents | Generated from the documents; not edited by hand |
| `clause-cases/*.json` | Inputs a clause decides that no example covers, one file per clause | Curated by hand |
| `refused-trees.json` | Trees a 3.0 reader must refuse (Carve 0.2.0: 2.0) | Generated from the tree fixtures |
| `extensions.json` | The HTML of the standard extensions | Curated by hand; outside the schema |

An engine needs a JSON reader and a loop: for each entry, run the operation its
`kind` names with its `options`, compare the result with each field of
`expected` that the engine implements, and report the `id` of each entry that
differs.

### Examples

An example entry has an `id` made of the document and the example number, such
as `syntax-blocks-12`, the clauses it belongs to, and a `kind`:

| `kind` | Input | Expected |
|---|---|---|
| `render` | Carve source | HTML, and the tree where the tree fixtures hold one |
| `write` | Carve source | The canonical Carve the writer gives |
| `lint` | Carve source | The diagnostic codes lint reports |
| `include` | An entry document and the files a resolver serves | HTML |
| `import` | HTML | The imported tree and the canonical Carve |

Each example also has a `status`. *Verified* means an engine produced the
expected output. For the syntax, HTML and writer documents, that is the 0.1
reference engine on an input whose 0.2 rule equals 0.1 behavior; for HTML
import, it is the reference importer at the commit the import document names.
*Unverified* means the output was written by hand from the clauses and no engine
has confirmed it yet. An unverified example is still the expected result: where
an engine differs, the clause decides, not the engine.

### Clause cases

A clause case covers an input that a clause decides and that no example holds.
Each one quotes the sentence that decides it, so a reader can check the
expectation against the text. The case is in the file of the first clause it lists,
so `clause-cases/C2-B-254.json` holds the cases led by C2-B-254. Up to Carve 0.2.3 all cases
were in one `clause-cases.json`. Here is one:

```json
{
  "id": "CC-004",
  "clauses": ["C2-B-254", "C2-B-255"],
  "why": "C2-B-254: The opener of a code fence, and of a div that is no sigil div (C2-B-196), may end with one attribute block or a run of glued ones (C2-B-093), each a valid attribute block (C2-I-028 to C2-I-034). C2-B-255: They are attributes of the block wherever a rule reads those of its attribute lines",
  "summary": "attribute block glued to div name applied",
  "input": "::: word{k=v}\ntext\n:::",
  "options": {},
  "expected": {
    "html": "<div class=\"word\" k=\"v\">\n  <p>text</p>\n</div>",
    "children": [{"type": "div", "children": [{"type": "paragraph", "children": [{"type": "text", "value": "text"}]}], "attrs": {"classes": ["word"], "keyValues": [["k", "v"]]}}]
  },
  "from": ["js:R4", "php:R4", "rs:R4"]
}
```

The input is this source:

```text
::: word{k=v}
text
:::
```

```html
<div class="word" k="v">
  <p>text</p>
</div>
```

The attribute block that ends the opener belongs to the div, so the div gets the
class `word` and the key `k`. `carve fmt` writes the block on the line above the
opener. `from` names the
engine test files the case was merged from; it is empty for a case written from
the clauses alone.

A clause case can exercise more than rendering. Its `kind` names the library
call or command it runs: `render`, `parse`, `lint`, `format`, `layout`, `write`,
`tree`, `view`, `migrate`, `import`, `cli`, `position`, `diff`, `patch`,
`source-patch`, `reversible-patch`, `fingerprint` or `export`. A `cli` case runs the `carve` program in a directory
that holds exactly the case's files and compares the exit status, standard
output and the failure category on standard error. A case marked `engineLocal`
depends on a choice that a clause leaves to the engine; another engine may
differ on it without failing.

### Refused trees

Each refused tree has the clauses it breaks, a reason, and `refusedBy`: `schema`
when the AST JSON Schema refuses it, or `reader` when only a reader check beyond
the schema does. A 3.0 reader must refuse every one with `CarveTreeError`, and
where the entry gives a `path`, the error must point at that node or a field
below it.

## How results are compared

- **HTML and Carve source** are compared byte for byte.
- **Trees** are compared under the tree equality of the AST document, or with
  positions where the engine claims position support. In a clause case,
  `expected.children` is compared field by field, resolution fields included,
  so a case can pin a field by stating it and its absence by leaving it out.
- **Diagnostics** are compared by code, and by line, column, severity, channel
  or path where the case states them. Messages are not compared, except where a
  case names the message variant it expects. `diagnosticsComplete` says the
  record holds exactly the listed entries; otherwise it holds at least them.
  `notReported` lists codes that must not appear.
- **Refusals** are compared by the typed error, such as `CarveOptionError` or
  `CarveTreeError`, and the path it names.
- **Options** use the names of the options table. Options that take host code,
  such as extensions and renderers, are named by their standard extension
  names, and the runner registers the real thing.

A minimal runner for the render cases, against the JavaScript engine, looks like
this. It skips the cases that render a `tree` instead of source, the cases with
resolver files, and the cases whose options name host code such as extensions;
a real runner handles those too, along with the other kinds and refusals:

```js
import { readdirSync, readFileSync } from 'node:fs'
import { render } from '@markup-carve/carve'

// Options that hold host code name it in the corpus; a real runner builds it.
const hostCode = ['extensions', 'renderers', 'codeBlockRenderer']

const directory = 'spec/0.2/conformance/clause-cases'
const cases = readdirSync(directory)
  .flatMap((name) => JSON.parse(readFileSync(`${directory}/${name}`, 'utf8')).cases)
for (const c of cases) {
  if ((c.kind ?? 'render') !== 'render' || c.expected.html === undefined) continue
  if (c.tree || c.files || c.host || hostCode.some((name) => name in (c.options ?? {}))) continue
  let html
  try {
    html = render(c.input, c.options)
  } catch (error) {
    // A render refused under strictLosses writes no HTML (C2-H-130).
    html = error.name === 'CarveRenderError' ? '' : `refused: ${error.name}`
  }
  if (html.trimEnd() !== c.expected.html.trimEnd()) console.log(c.id)
}
```

## The readiness gate

`scripts/next2-readiness.mjs` replays the clause cases, the examples, the tree
fixtures and the extension cases through the JavaScript, PHP and Rust 0.2
engines, and compares each engine's outcome with a stored baseline. The baseline
records a fingerprint of everything the runner feeds an engine for each case,
and each engine's non-passing cases. Every case then falls in one class:

| Class | Meaning | Fails the job |
|---|---|---|
| Regression | The case is unchanged and an engine now does worse | Yes |
| Expected gap | The case is new or changed, and an engine does not pass it yet | No, reported |
| Known failure | The case is unchanged and fails as in the baseline | No, reported |
| Newly passing | The case is unchanged and an engine now passes it | No; advance the baseline to keep it |

Expected gaps are split into those the status page lists under its "Engine gaps"
sections and unlisted ones; an unlisted gap is a prompt to record it or fix the
case. On pull requests the gate replays the engine commits the baseline names,
so a red run means the pull request broke spec data, a generator or the runner.
On pushes and on a daily schedule it also replays the engines' current heads, and
reports their regressions as warnings. Aggregate counts and percentages appear in
the report but do not fail the job, because adding a case moves them without
anything getting worse.

The gate also replays the shared import fixtures an engine is listed as failing.
A listed failure that passes fails the job until its entry is removed from
`spec/0.2/conformance/import/manifest.json`.

It also replays the 0.1 conformance pack and the 0.1 examples through the
JavaScript upgrade tool, to measure how much 0.1 source upgrades cleanly. That
is a check of the upgrade path, not a 0.1 conformance score.

## Engine CI gates

carve-js, carve-php and carve-rs call the shared workflow
`.github/workflows/engine-gates.yml` of this repository on every pull request,
on pushes to main and nightly. It builds that one engine and runs two checks.

**Conformance ratchet.** The readiness replay above runs for the pull request
and for the engine's main, both on the same carve commit, and
`scripts/conformance-ratchet.mjs` compares them per published area (render,
import, export, format, write, parse, cli, lint, tree, examples, extensions,
catalog). A case that passes on main and does not pass in the pull request is a
drop, and any drop fails the check. Cases that are new or changed since the main
replay are exempt and listed: a carve pull request that adds readiness cases
expects them to fail until the engines port them. The main replay is stored by
each push to the engine's main together with the carve commit it used, and a pull
request replays on that carve commit. Without a stored replay, or with one that is
older than a day and from another commit than the head of carve, the pull request
builds and replays main itself on that head. A drop found on an older carve commit
is measured again on the head and counts only there. The sweep corpus always comes from the
head of carve. The upgrade replay stays in the readiness gate.

**Frozen sweep corpus.** `tests/sweep-corpus/corpus.jsonl.gz` holds format,
import (GFM, Markdown, Djot, HTML and ProseMirror HTML) and export (Markdown,
plain text, ANSI) cases from the 2026-12-01 discovery sweeps, with the carve-js
output as the expected result. A case was kept when the three engines agreed on
it, or when one engine differed under a ticket the sweep named; that difference
is listed with its ticket in `tests/sweep-corpus/allow.json`. Engine pull
requests that touch the writer or its spec data (escape contexts, writer repairs,
writer escape tables, the carve-js spec pin) replay all of them; other pull
requests and main pushes replay a fixed sample of 2,000 cases, and the nightly run
and a manual run on main replay all of them. A case that matched when frozen and
differs now fails the check.

A carve pull request that changes the corpus (`tests/sweep-corpus/`), the replay
scripts or the lint rule data they read runs the required **Sweep corpus full
replay** check: the whole corpus against each engine's main, one job per engine.
Clauses and conformance cases cannot move that result, since each engine's main
holds its own copy of the spec; the engine pull request that ports them replays
the corpus. Other carve pull requests
pass the check at once. `node scripts/sweep-corpus.mjs scope` decides which pull
requests need the full replay, from the paths they change; its path list is
`fullReplayPaths` in `scripts/sweep-corpus.mjs`. A pull request that moves
canonical output updates the corpus rows (`accept`, `allow`) in the same pull
request. The report lists allowed differences that match again, so the
allow list shrinks as fixes land: `sweep-corpus.mjs prune --engine=<engine>`
drops them, given the reports of a full replay of that engine.
`scripts/sweep-corpus.mjs` documents how the corpus was built.
`manifest.json` lists the generated cases that later fixes added, by ticket.

A ruled change can move output the engines agreed on when the corpus was
frozen. Once carve-js main implements it, a carve pull request moves the
expected output with `sweep-corpus.mjs accept --ticket=<ticket>` (from a full
carve-js replay) and lists the engines that have not ported it yet with
`sweep-corpus.mjs allow --engine=<engine> --ticket=<ticket>`. `manifest.json`
records each accepted ticket. A carve-js pull request that implements the
change fails the check until a carve pull request allows its differences with
`allow --engine=js`; after it merges, `accept` moves the expected output and the
carve-js entries drop off the allow list.

**Editor corpus.** `tests/editor-corpus/cases.json` holds ProseMirror documents
as a Tiptap host saves them: custom nodes and marks under a declared mapping,
tables with and without a header row, nested and abutting marks, and editor
attributes the bridges do not keep. `scripts/editor-corpus-cases.mjs` generates
them. The **Editor corpus round trip** check saves each document through an
engine's bridge (the carve-grammars Tiptap kit on carve-js, carve-php
`ProseMirrorToCarve`, carve-rs `from_prosemirror`), loads the saved source back
and saves it again. A case fails when the save differs from the one frozen in
`expected.json`, when the second save differs from the first, or when the
reloaded document lost text, a mark or an attribute the bridge did not report
as ignored. A document no Carve source can spell is frozen as the refusal the
engines agree on. A failing case gets a bug ticket with its expected result and
is listed under that ticket in `known.json` until the fix lands; a listed case
that passes fails the check, so the list shrinks. Pull requests that change the
corpus or its harness run it against each engine's main, and a nightly run
catches a bridge change on an engine main. `node scripts/editor-corpus.mjs`
documents its commands.

The report (per-area delta and sweep result) goes to the job summary and to the
end of the pull request body, as a collapsed block between
`<!-- conformance-gates:start -->` and `<!-- conformance-gates:end -->` that each
run replaces; the rest of the body is left alone, and no comment is posted. A
red check lists the dropped cases and new sweep differences in its log. The raw
results are in the `engine-gates-<engine>` artifact.

## What the corpus does not measure

- Inputs no example or case is near. The corpus grows from the specification and
  from engine findings, so a cause no case touches can stay unseen.
- Engine behavior outside the specification: the Markdown, GFM and Djot
  importers, the Markdown, plain-text and ANSI exports beyond the few `export`
  cases, the `upgrade` command, and any engine-specific flag or call. The frozen
  sweep corpus holds the engines to the output they agreed on, which is a
  consistency check, not a conformance score.
- Speed and memory. See [performance](./performance).

For how to read and compare engine results, see
[Implementation comparison methodology](./implementation-comparison-methodology).
`npm run spec2:data` checks the corpus itself: it fails when a generated file is
stale, when a file does not match the schema, when a clause case cites a clause
no document defines or quotes text that is not in that clause, or when an
expected tree is not valid. It does not run an engine.

**Specification (external):** [conformance corpus](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/README.md), [AST equality](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#equality), [tooling library calls](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [exit codes](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#exit-codes), [status and engine gaps](https://github.com/markup-carve/carve/blob/main/spec/0.2/STATUS.md).
