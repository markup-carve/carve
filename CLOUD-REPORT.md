# Report: b7-spec

Base: `main` of carve at `4000e342a`. Branch: `cloud/b7-spec`, one commit per issue.

## What changed

**8932, metadata blocks in the Markdown export.** New clause C2-T-086 in `spec/0.2/tooling.md`. The export keeps the leading frontmatter, leaves out every other metadata block, never moves one to the top, and reports each. No catalog code fits, so the loss gets a code that only this export knows: `markdown-metadata-dropped`, channel `render-loss`, severity `warning`, range of the block with its attribute lines. Cases CC-9615 to CC-9621: behind frontmatter, without frontmatter, two later blocks, `--strict-losses`, frontmatter alone, a block with attributes, blocks of an included file. The case gate now accepts `--to` and an export-only code in a `cli` case, with two new gate tests. Docs: `format-bridges.md`, `metadata-blocks.md`.

**8935, extension list.** New clause C2-W-167 in `spec/0.2/writer.md`, with an example. The writer adds one `field-unspellable` at `/extensions` when the list holds a declaration that the written source does not give back. The open point is settled this way: a tree that the engine parsed itself has no such loss when it is written with the same `extensions` as the parse. Cases CC-9622 to CC-9628.

**8910, caret image in an inline footnote.** Case CC-9629: input unchanged, no loss.

**8986, columns of a quoted list on a marker line.** Cases CC-9630 to CC-9639: two `layout` cases for the columns, seven `lint` cases without a finding, one with the finding. No clause and no lint data changed, since C2-B-003 already decides the columns.

`spec/0.2/STATUS.md` has the rulings and one table of engine gaps per issue.

## Tests

Node 24.24.0, carve-js 0.2.5 from the lock file.

| Command | Result |
|---|---|
| `npm test`, run as two shards | 703 tests, 703 pass, 0 fail, 0 skipped |
| `npm run spec2:data` | ok, 4,766 clause cases |
| `npm run spec2:status` | ok |
| `npm run docs:build` | ok |
| `npm run docs:samples:check` | 1,376 checked, 0 failures |
| `npm run docs:layout:check` | 0 errors |
| `npm run docs:upgrade:check` | current |
| `npm run lint:mermaid` | all valid |
| `node scripts/lint-pairs.mjs --check` | current |
| `node scripts/compat-01.mjs --base origin/main` | exit 0 |

The new and changed cases were replayed on the engine `main` heads carve-js `076149d0`, carve-php `dd6b0200` and carve-rs `aa58497e`. All three give the same result:

| Cases | Pass | Fail as intended |
|---|---|---|
| 8932: 7 new | 1 | 6 |
| 8935: 7 new | 3 | 4 |
| 8935: 36 changed | 0 | 36 |
| 8910: 1 new | 1 | 0 |
| 8986: 10 new | 4 | 6 |

Not run or not possible here:

- `npm run spec2:unicode`: `www.unicode.org` is not reachable. No Unicode data changed.
- `npm run changelog:check`: it needs the GraphQL interface of GitHub.
- The full readiness replay, the sweep corpus and lint parity. Only the cases above were replayed.
- The repository has no ESLint or type check of its own.

Speed: no engine command changed, so there is no 128 KB comparison. The changed gate, `spec2-conformance.mjs --check`, was timed three times before and after: 3.7 to 3.9 s before, 3.9 to 4.3 s after, with 25 more cases to read.

## Repro

The three commands on the engine heads above. All three engines print the same.

```text
$ carve render --to markdown --strict-losses a.crv     # input of 8932
---
x: 1
---

Text.

More.
exit 0

$ carve fmt --from-ast n.json                          # tree of 8935
hi
exit 0

$ printf -- '- > - ok\n  > - ok2\n' | carve lint -     # input of 8986
<stdin>:2:5: warning uneven-list-indent This marker stands left of every open list and continues the list above it. Align it with the markers of that list.
exit 1

$ printf '^[![[^[]] d](u)]\n' | carve fmt -            # input of 8910, already right
^[![[^[]] d](u)]
```

The first three stay wrong until the engines implement the rules.

## Points that did not match the task

- **36 existing cases changed for 8935.** They state a complete record and lose a declaration, so C2-W-117 ("No such loss is silent") requires the new entry in them. Their old entries and outputs stay. CC-8780 also lost `diagnosticsOrdered`: it had one entry before, and the spec does not say which of two fields of the document comes first.
- **Not every non-empty list is reported.** The issue says "when the list is not empty". C2-A-193 and C2-A-214 say that the writer reports no loss for `carve.source`, `carve.style`, `carve.annotation` and `carve.range`. C2-X-023 says the same for a node written in its source form without the extension. The clause keeps both, and the existing cases for them did not change.
- **The likely cause in 8986 is confirmed.** The engines count the first item from the start of the line and the next ones from behind the quote mark. The fix belongs in the engines, not in `lint-model.json`.
- The ruling on 8932 has no date in the task text, so `STATUS.md` gives none.

## Still open

- carve-js, carve-php and carve-rs have to implement 8932, 8935 and 8986.
- **Please confirm for 8932:** the ruling does not name included files. The clause reports their metadata blocks too, also the frontmatter on line 1 of an included file, since C2-N-021 says that it is no metadata of the document. So `--strict-losses` fails for a book whose chapters have frontmatter. CC-9621 pins this.
- **Please confirm for 8932:** a typed block that is the first block of the document but stands below a blank line counts as leading frontmatter, because C2-A-049 goes by the first child. No case pins it.
- With 8935 in an engine, `write` throws and `carve fmt --from-ast` fails for a tree with such a list, as for every other `field-unspellable` (C2-W-134).
- The frozen sweep corpus holds 21 Markdown exports where a later block moved to the top (CC-1581, CC-1582, CC-1590 to CC-1592, CC-1595 to CC-1597, CC-1599 to CC-1605, CC-1607, CC-1614, CC-1654, CC-1663 to CC-1665). They need entries in `tests/sweep-corpus/allow.json` when the engines implement 8932.
- `uneven-list-indent` compares a marker with the content column of a footnote around it. For an uneven quoted list in a footnote the two columns start at different places, so the finding may be missed. This comes from reading the rule and was not tested.

## Changelog lines

- Markdown export: a metadata block that is not the leading frontmatter is left out, reported as `markdown-metadata-dropped`, and never moved to the top.
- Writer: the extension list of a supplied document is reported as `field-unspellable` at `/extensions` when the written source does not give it back.
- Conformance: a case pins the format of an image with a caret and nested brackets in an inline footnote.
- Conformance: cases pin the columns of a quoted list that starts on the marker line of a list item, and that `uneven-list-indent` does not report it when its markers are aligned.

DONE
