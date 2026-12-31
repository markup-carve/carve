# Report: b8-spec

Base: `main` at `0b660305`. Branch: `cloud/b8-spec`.

## What changed

### 1. 9018: `<br>` in the code of an HTML import

- **C2-M-030**: each `<br>` in the text of `<pre>`, with or without `<code>` and at any depth, is one line feed and is not reported. A `<br>` at the very end adds no empty line. A line feed directly before or after a `<br>` stays, so the two leave an empty line.
- **C2-M-022**: names the line feed in `<pre>`, and one space for a `<br>` in a code span.
- **C2-M-045** (`<code>`) and **C2-M-046** (`<br>`): now say the same and refer to the two clauses above. C2-M-046 called every `<br>` a hard break.
- **C2-M-019**: unchanged. It speaks of the inline content of a block, so it does not cover `<pre>`; C2-M-030 refers to it.
- `data/import-html.json`: the rows `br` and `code` cite the added clauses.
- `UPGRADING.md` and `docs/html-import-contract.md`: the sentences that said all markup inside is dropped.
- Ten import fixtures in `conformance/import/html/tickets-extra.json`, `ticket-carve-9018` and nine with a suffix: `-code`, `-nested` (a `<br>` in a `<span>` in `<code>`), `-end`, `-last`, `-two`, `-two-end`, `-line-feed-after`, `-line-feed-before`, `-code-span`.
- Two older fixtures in `html/tests.json` pinned the joined text of a code span. C2-M-022 decides both, so their expected tree and source changed; their loss lists did not:
  - `test-html-8484e8b355`: the value `cd` is now `c d`.
  - `test-html-a3482dcc8f`: `<code><br></code>` in a line block is now a code span with one space on its own line. C2-H-186 ends a line only inside nodes with `children`, and a code span has none.
- Those two and nine of the new ones are in `expectedFails` of all three engines, with one cause row (`html-code-line-break`) and a table in `STATUS.md`. `-last` passes today and is a control.

The line feed rule was measured in Chromium, by the height of the `<pre>` in lines:

| Content of `<pre>` | Lines |
|---|---|
| `a<br>b` | 2 |
| `a<br>` | 1 |
| `a<br><br>` | 2 |
| `a<br><br>b` | 3 |
| `a<br>`, line feed, `b` | 3 |
| `a`, line feed, `<br>b` | 3 |

### 2. Leading frontmatter below a blank line

- C2-T-086 and C2-A-049 do not contradict each other. Both call the leading frontmatter the first child of the document. C2-B-232 lets a typed opener below a blank line open the block, so it is that first child. No clause changed.
- New case **CC-9640** (`C2-T-086.json`): the Markdown export writes the block as `---` frontmatter at the top and reports nothing. All three engines pass it, so it has no gap entry; `STATUS.md` records the pass.

## Changelog lines

- HTML import: a `<br>` in `<pre>` is a line feed and a `<br>` in a code span is a space (C2-M-030, C2-M-022); the lines were joined without a report.
- Conformance: CC-9640 pins that a typed metadata block below a blank line, as the first block of the file, is the leading frontmatter in the Markdown export (C2-T-086).

## Tests

Node 24.24.0, carve-js 0.2.5 from the lock file.

| Command | Result |
|---|---|
| `npm test` | 704 tests: 699 pass, 0 fail, 5 skipped (they need a carve-js checkout) |
| `tests/expected-check.test.mjs` with carve-js `main` | 11 tests: 11 pass, 0 skipped |
| `npm run spec2:data` (with `import:fixtures:check`) | ok, 7641 import cases |
| `npm run spec2:status` | ok |
| `npm run docs:build` | ok |
| `npm run docs:samples:check` | ok |
| `npm run docs:layout:check` | 21 screenshots, 0 errors |
| `npm run docs:upgrade:check` | ok |
| `npm run lint:mermaid` | ok |

The repository has no separate lint or type check for these files.

The new cases were also run through the `carve` command of carve-js 0.2.5, carve-js `main` `dedf99cc`, carve-php `main` `32b0ecaa` and carve-rs `main` `aa58497e`. All four gave the results that `STATUS.md` lists. This compared the written source, the status and the messages. The tree was compared for carve-js 0.2.5 only.

Not run or not possible here:

- `npm run spec2:unicode`: `www.unicode.org` is not reachable. The change does not touch its data.
- `npm run changelog:check`: it needs the GraphQL API of GitHub.
- `npm run fleet:pin`: it is a release check that expects the engine checkouts beside this one.
- The full readiness run and the sweep corpus with all engines.

## Repro

````console
$ printf '<pre>a<br>b</pre>\n' | node node_modules/@markup-carve/carve/dist/cli.js import --from html -
```
ab
```
$ echo $?
0
````

The output stays wrong until the engines implement the rule. Expected are the lines `a` and `b`.

## Points of the task that did not match

- The task names C2-M-022 and C2-M-030. C2-M-045 and C2-M-046 had to change too, since they said the opposite.
- No table in `import-html.md` lists `<br>`. The table is the `elements` list of `data/import-html.json`.
- The time comparison on 128 KB does not apply: no command or function changed.

## Still open

- The three engines have to implement 9018, then remove their eleven `expectedFails` entries. Engine tests that call the two older fixtures' input (`html-br-attributes-7250`, `html_br_attributes_7250`, `html_import_5335`) may pin the old result too. `local-tests.json` still lists those tests as covered, which is true again once the engines pass.
- **Report for a `<br>` in a code span.** "Expected" rules out a loss entry for `<pre>` only. Other clauses report a line break that becomes a space with the hint `import-whitespace-normalized`. No clause decides it for a code span, so the text says nothing and `ticket-carve-9018-code-span` has `lossesComplete: false`: it accepts either. The two older fixtures keep their complete loss lists, which hold no such hint, so a ruling for the hint has to change them.
- **A `<br>` in a math node.** No clause gives it a value. carve-js 0.2.5 joins `a<br>b` to the value `ab` without a report. Not changed.
- **A line feed beside a `<br>` in a code span.** By the clauses the value is a space and the line feed. Source cannot spell a space at the end of a line there, so the writer reports `field-unspellable`. No fixture pins it.
- **`<pre>` with two `<code>` children.** C2-M-030 speaks of one. carve-js 0.2.5 keeps the first and drops the rest without a report. This is older than 9018.

DONE
