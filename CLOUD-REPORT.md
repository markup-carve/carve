# Shared conformance cases for five reports

17 cases, CC-9800 to CC-9816, in 12 files of `spec/0.2/conformance/clause-cases/` (two of them new: `C2-H-177.json` and `C2-W-079.json`). No clause text, no existing case and no CHANGELOG changed.

Engines: carve-js `b0d2cd52` and carve-php `c847c30dc`, both `main`. carve-rs was not run.

| Commit | Cases |
|---|---|
| report 1 | CC-9800 to CC-9804 |
| report 2 | CC-9805 to CC-9813 |
| report 3 | CC-9814, CC-9815 |
| report 4 | CC-9816 |
| report 5 | no commit: each of its points is a case of report 4, covered, or without a case |

## Tests

All with Node 24, on the branch without this file.

| Command | Result |
|---|---|
| `npm ci` | passed |
| `npm run -s spec2:data` | exit 0, 4847 clause cases |
| `npm run -s spec2:status` | exit 0 |
| `npm run -s import:fixtures:check` | exit 0 |
| `node --test --test-reporter=tap tests/spec2-conformance-gate.test.mjs` | 10 pass, 0 fail |
| `npm run -s docs:build` | exit 0 |
| `npm test` | 707 tests: 702 pass, 0 fail, 5 skipped. No skip was added here. |

Every new case passes in carve-js and carve-php and fails in at least one of these older states. So each case notices the wrong engine it is about.

- carve-js before its fixes (`070a5a2e`) fails CC-9800 to CC-9806, CC-9808 to CC-9811 and CC-9813.
- carve-js before "Report a raw block in a caption once" (the parent of `e7821088`) fails CC-9812.
- carve-php before its fixes (`86727309e`) fails CC-9803, CC-9804, CC-9807 to CC-9809, CC-9811 and CC-9813 to CC-9816.

Not run: carve-rs, the full readiness gate with its baseline, and the test suites of the engines. The repository has no lint script for these files other than the checks above.

## Repro

In the root of this branch, with both engines built:

```sh
export CARVE_JS_DIR=/path/to/carve-js CARVE_PHP_DIR=/path/to/carve-php
node -e "import('./scripts/clause-cases.mjs').then(m=>fs.writeFileSync('/tmp/cases.json',JSON.stringify(m.readClauseCases().filter(c=>+c.id.slice(3)>=9800).map(c=>({...c,area:'clauses',kind:c.kind??'render'})))))"
"$CARVE_JS_DIR/node_modules/.bin/tsx" scripts/next2-readiness.mjs --engines=js,php --corpus=/tmp/cases.json --json=/tmp/out.json
node -p "JSON.stringify(JSON.parse(fs.readFileSync('/tmp/out.json')).failures)"
```

```text
Corpus replay: 17 cases, js 0 not passing, php 0 not passing.
{"js":{},"php":{}}
```

## Points

The number is the comment of the ticket.

| Report | Number | Input | Clause | Case, or why there is none |
|---|---|---|---|---|
| 1 | 3 | `google-docs`, `font-weight:&nbsp;bold` | C2-M-102 | CC-9800 |
| 1 | 77 | HTML, `rawHtml`: `<span data-carve-raw="latex">` between two paragraphs | C2-H-186 | none: engines differ, carve-js follows the clause |
| 1 | 77 | GFM `- <button></button>` | C2-T-003 | none: outside the specification; both give the listed output |
| 1 | 28b | `![](a)` and a caption that starts with two hard breaks | C2-W-079, C2-W-024, C2-W-053, C2-W-003 | CC-9802 |
| 1 | 72b | `a`, strong around a ruby without pairs, `b` | C2-W-117 | none: open question 1 |
| 1 | 72b in an item | the same strong as the whole item | C2-W-057 | none: open question 1 |
| 1 | 21.1 | note of (note of one space, small caps of code) | C2-W-117, C2-I-089, C2-W-124 | CC-9801 |
| 1 | 21.2 | ruby, then a note of a note of one space | C2-W-124, C2-I-089 | none: engines differ, carve-js follows the clause |
| 1 | 8 | change view, `roundtrip`, a snippet use in changed text | C2-H-215, C2-H-222 | none: no clause-case kind, see "Change view" |
| 1 | 13.1 | change view, `roundtrip`, a snippet number in an unchanged note | C2-H-219, C2-H-220 | none: no clause-case kind; DR-053 is near |
| 1 | 63.1 | change view, comment in front of the text of an item | C2-H-221 | none: no clause-case kind |
| 1 | 66 | dropped carrier attribute in an included file | C2-W-138, C2-N-063 | CC-9803 |
| 1 | 70 | `**HTML**` with `*[HTML]: H` | C2-I-049 | CC-9804 |
| 1 | 35, 38, 51 | Markdown export | C2-T-003 | none: outside the specification; both engines give the listed output |
| 2 | 82 | change view, raw `</caption>` in a caption | C2-H-221 | none: no clause-case kind |
| 2 | 84 | Markdown export, list table in a cell | none (C2-T-003) | none: no clause decides it; both give `a b` |
| 2 | 89 id, class | line feed in `id` and in a class | C2-W-050, C2-W-117 | none: open question 2; for a class with a space see CC-9422 |
| 2 | 89 language | language `a b` beside an id (`x}` has the same shape) | C2-W-117, C2-I-030 | CC-9805 |
| 2 | 99 | comment profile, reference to a heading in a note | C2-H-177, C2-H-085, C2-H-165 | CC-9806 |
| 2 | 102 Markdown | `<javascript:1>`, comment profile | C2-H-163, C2-H-160 | CC-9807 (code without a place, see open question 3) |
| 2 | 102 ANSI | the same | C2-H-163 | none: same text, but the engines differ in the report |
| 2 | 103 | heading that starts with a tab, then a span | C2-W-088 | none: covered by CC-9340 (the same tree) |
| 2 | 104 | no-break space at the end of a cell | C2-W-022 | none: covered by CC-9345 (the same tree) |
| 2 | 108 | text, span, empty text | C2-W-088, C2-W-117 | CC-9808 |
| 2 | 108, between | span, empty text, span | C2-W-117 | none: engines differ, carve-js follows the clause |
| 2 | 117, 128 | soft break with attributes at the end of a paragraph and at the start of an item | C2-W-124 | CC-9809, one case for both; CC-9433 has 117 in a caption |
| 2 | 122 | empty paragraph in front of links, with `[z](u)` behind the quote | C2-W-124, C2-W-117 | CC-9810 |
| 2 | 124 | include with the path `""` | C2-W-124, C2-B-202 | CC-9811 |
| 2 | 126 | raw block in a caption, format `=1` (`a b` has the same shape) | C2-W-124, C2-W-117 | CC-9812 |
| 2 | 127, second tree | raw inline, format `=1`, with a class | C2-W-124 | none: engines differ, carve-js follows the clause |
| 2 | 133 | extension in a cell beside a cell with line feeds | C2-W-117 | none: engines differ, carve-js follows the clause |
| 2 | 139 | hard break with a class and a language | C2-W-117 | CC-9813 |
| 2 | 155.2 | Markdown export, line block in a cell | none (C2-T-003) | none: no clause decides it; both give `a<br>b` |
| 3 | 8 | change view, `roundtrip` | C2-H-215, C2-H-222 | as report 1, 8 |
| 3 | 14 | change view, `roundtrip`, a run of definitions | C2-H-178, C2-H-216 | none: engines differ, carve-php follows the clause |
| 3 | 15 | change view, a `footnotes` directive | C2-H-158 | none: no clause-case kind |
| 3 | 13 | change view, `roundtrip` or `sourceLines` | C2-H-219, C2-H-220 | as report 1, 13.1 |
| 3 | 63.1 | change view, `- {% c %}` | C2-H-221 | as report 1, 63.1 |
| 3 | 66 | carrier attribute in an included file | C2-W-138 | CC-9803 |
| 3 | 70 | `**HTML**` | C2-I-049 | CC-9804 |
| 3 | 86 | `{{ f.crv #T }}`, duplicates of a link, a snippet, a footnote and an id | C2-N-086, C2-N-063 | CC-9814, one case for the four kinds |
| 3 | 72b | strong around an empty ruby, also in an item | C2-W-117, C2-W-057 | none: open question 1 |
| 3 | ruby | `b ` and a ruby whose base starts with a soft break | C2-W-151 | CC-9815 |
| 3 | row span | row span of 3, second row with one cell | C2-W-117, C2-W-145, C2-W-064 | none: open question 4 |
| 3 | 35, 38, 50, 51, 77 | exports and GFM import | C2-T-003 | none: outside the specification |
| 4 | 108 | see report 2 | C2-W-088, C2-W-117 | CC-9808 |
| 4 | 112 emphasis | emphasis around the comment `%}` | C2-W-069 | none: covered by CC-9392 |
| 4 | 112 strong | strong around the comment `%}` | C2-W-069 | CC-9816 |
| 4 | 117, 128 | see report 2 | C2-W-124 | CC-9809 |
| 4 | 91 | term that starts with a soft break | C2-W-117, C2-W-124 | none: engines differ, carve-php follows the clause |
| 4 | 124 | see report 2 | C2-W-124 | CC-9811 |
| 4 | 127 | see report 2 | C2-W-124 | none: engines differ |
| 4 | 132 | soft break, then `<===>` | C2-W-117 | none: covered by CC-9502 (the same tree) |
| 4 | 139 | see report 2 | C2-W-117 | CC-9813 |
| 4 | 147 | heading of small caps of one carriage return | C2-W-057, C2-W-117 | none: engines differ, carve-php follows the clause |
| 4 | 82 | see report 2 | C2-H-221 | none: no clause-case kind |
| 4 | 102 | see report 2 | C2-H-163 | CC-9807 for Markdown, none for ANSI |
| 4 | 104 | see report 2 | C2-W-022 | none: covered by CC-9345 |
| 4 | 155.4 | two footnote sections, text in the second | C2-M-064 | none: engines differ, carve-php follows the clause |
| 4 | 155.5 | backlink between two texts | C2-M-063 | none: engines differ, carve-php follows the clause |
| 4 | 84, 155.2 | Markdown export | none | none: no clause decides it; the engines agree |
| 4 | 85, 87 | Markdown export | none | none: no clause decides it; the engines differ |
| 4 | 155.1, 155.3 | Djot and GFM import | C2-T-003 | none: outside the specification; the engines differ |
| 5 | 108, 112, 117, 128, 91, 124, 127, 139, 147, 102, 155.4, 155.5 | as report 4 | as report 4 | as report 4 |
| 5 | 84, 85, 87, 155.1 to 155.3 | as report 4 | none | as report 4 |
| 5 | 85, 104, 132 | as report 4 | as report 4 | as report 4 |
| 5 | plantuml | `plantuml` code block with the standard renderer | C2-X-071 | none: covered by EXT-075 |
| 5 | 106 | insert of `{% {%` and a line comment | C2-W-117, C2-W-088 | none: open question 5 |
| 5 | 37 | soft break, then `> q` | C2-W-117 | none: engines differ, see open question 6 |
| 5 | 50 | order of two render losses | C2-H-205 | none: open question 7 |

## What did not match the task

- **Change view.** A clause case has no kind for `renderDiff`: its `diff` kind is the tree patch. Those cases stand in `diff-render.json` with DR ids, which the task does not name, so nothing was added there. See "Change view" for entries that are ready to paste.
- **72b.** Report 1 lists one report at the strong, report 3 one at the strong and one at the ruby. Both engines now give two.
- **Several outputs of "This branch" are not on `main` of the other engine.** These are the differences below.
- **CC-9814** uses `= T` for the heading, not `# T`. Both engines give the same for both.
- **21.2 and the ruby of report 3** need `ruby_pair` nodes with `base` and `annotation`.

## Open questions

1. **72b.** C2-W-117 asks for a report of every lost node. CC-9147 reports the outer strong alone when the emphasis inside it is empty. Both engines report a ruby without pairs inside a strong as well, but in an item they report the item and the strong and not the ruby. C2-W-057 names "each block it held", which would be the paragraph. A ruling should say which nodes inside a lost wrapper are reported.
2. **89, line feed in an id or a class.** C2-W-050 puts the report "at the path of that value". For a key that is `/attrs/keyValues/0/1` (CC-2012). For an id it would be `/attrs/id`. Both engines report `/attrs`, as CC-9422 does for a class with a space.
3. **102, place of the report.** C2-W-138 makes the range the destination, which the HTML render gives (bytes 1 to 13). The Markdown export of both engines gives the whole autolink (0 to 14). CC-9807 states the code alone. The plain-text export reports nothing in either engine.
4. **Row span.** Both engines write an empty cell in the last row, `| e | f | |`. C2-W-064 says that the writer adds no empty cell, and C2-W-145 would add `| ^ |`, which joins nothing there. No clause gives this output.
5. **106.** Both engines report the text in front of the line comment. CC-8731 has the same shape and does not report its text. No clause tells the two apart.
6. **37, blank first line.** carve-js writes a blank line in place of a lost soft break at the start of the document, carve-php does not. CC-9402 expects the blank line for one text and CC-9502 expects none for another. No clause decides it.
7. **50, order of the losses.** C2-H-205 orders them as the render reaches their constructs, and C2-H-208 applies the shift before the render. The words do not say whether the shift report comes first. The command line of both engines and the public `Carve::renderWithDiagnostics` of carve-php put it first. The `Engine` class of carve-php, which the readiness runner calls, puts it last.

## Change view

The engines agree on these, and a clause decides each. DR-053 already has the unchanged section under `roundtrip`, without a snippet in it. The entries are in the form of `diff-render.json`; the ids are open. They were run by hand with `renderDiff` in both engines, not through a gate.

```json
{"id": "DR-nnn", "summary": "the use in changed text keeps its snippet carrier under roundtrip (carve#8736)", "clauses": ["C2-H-222", "C2-H-215"], "before": "{$v}: [k](/w)\n\na {{ $v }}\n", "after": "{$v}: [k](/w)\n\nn a {{ $v }}\n", "options": {"roundtrip": true}, "expected": {"html": "<template data-carve-snippets>{$v}: [k](/w)</template>\n<p><ins class=\"carve-diff\">n </ins>a <a href=\"/w\" data-carve-snippet=\"1:inline:$v\">k</a></p>"}}
{"id": "DR-nnn", "summary": "a snippet number is no change of the notes under roundtrip (carve#8736)", "clauses": ["C2-H-219", "C2-H-220"], "before": "{$v}: k\n\na[^1]\n\n[^1]: {{ $v }}\n", "after": "{$v}: k\n\nn {{ $v }} a[^1]\n\n[^1]: {{ $v }}\n", "options": {"roundtrip": true}, "expected": {"html": "<template data-carve-snippets>{$v}: k</template>\n<p><del class=\"carve-diff\">a</del><ins class=\"carve-diff\">n </ins><ins class=\"carve-diff\"><span data-carve-snippet=\"1:inline:$v\">k</span></ins><ins class=\"carve-diff\"> a</ins><a id=\"fnref1\" href=\"#fn1\" role=\"doc-noteref\" data-carve-footnote-label=\"1\"><sup>1</sup></a></p>\n<section role=\"doc-endnotes\" aria-label=\"Footnotes\">\n  <hr>\n  <ol>\n    <li id=\"fn1\" data-carve-footnote-label=\"1\">\n      <p data-carve-snippet=\"2:block:$v\">k<a href=\"#fnref1\" role=\"doc-backlink\" aria-label=\"Back to reference\">↩</a></p>\n    </li>\n  </ol>\n</section>"}}
{"id": "DR-nnn", "summary": "the text of an item behind a comment is marked without a paragraph element (carve#8736)", "clauses": ["C2-H-221"], "before": "- {% c %}\n\n  x", "after": "- {% c %}\n\n  y", "options": {}, "expected": {"html": "<ul>\n  <li><del class=\"carve-diff\">x</del><ins class=\"carve-diff\">y</ins></li>\n</ul>"}}
{"id": "DR-nnn", "summary": "a raw caption end tag in a caption does not end the caption (carve#8736)", "clauses": ["C2-H-221"], "before": "| a |\n^ y", "after": "| a |\n^ x `</caption>`{=html} w", "options": {"rawHtml": true}, "expected": {"html": "<table>\n  <caption><del class=\"carve-diff\">y</del><ins class=\"carve-diff\">x </ins><ins class=\"carve-diff\"></caption></ins><ins class=\"carve-diff\"> w</ins></caption>\n  <tbody>\n    <tr><td>a</td></tr>\n  </tbody>\n</table>"}}
{"id": "DR-nnn", "summary": "an unchanged footnote section stays at its directive (carve#8736)", "clauses": ["C2-H-158", "C2-H-219"], "before": "a[^1]\n\n::: footnotes\n:::\n\nb\n\n[^1]: n", "after": "n a[^1]\n\n::: footnotes\n:::\n\nb\n\n[^1]: n", "options": {}, "expected": {"html": "<p><ins class=\"carve-diff\">n </ins>a<a id=\"fnref1\" href=\"#fn1\" role=\"doc-noteref\"><sup>1</sup></a></p>\n<section role=\"doc-endnotes\" aria-label=\"Footnotes\">\n  <hr>\n  <ol>\n    <li id=\"fn1\">\n      <p>n<a href=\"#fnref1\" role=\"doc-backlink\" aria-label=\"Back to reference\">↩</a></p>\n    </li>\n  </ol>\n</section>\n<p>b</p>"}}
{"id": "DR-nnn", "summary": "a source line number is no change of the notes (carve#8736)", "clauses": ["C2-H-219", "C2-H-220"], "before": "a[^1]\n\n[^1]: n", "after": "new\n\na[^1]\n\n[^1]: n", "options": {"sourceLines": true}, "expected": {"html": "<ins class=\"carve-diff\">\n  <p data-source-line=\"1\">new</p>\n</ins>\n<p data-source-line=\"3\">a<a id=\"fnref1\" href=\"#fn1\" role=\"doc-noteref\"><sup>1</sup></a></p>\n<section role=\"doc-endnotes\" aria-label=\"Footnotes\">\n  <hr>\n  <ol>\n    <li id=\"fn1\">\n      <p data-source-line=\"5\">n<a href=\"#fnref1\" role=\"doc-backlink\" aria-label=\"Back to reference\">↩</a></p>\n    </li>\n  </ol>\n</section>"}}
```

## Differences between the engines

`\u00a0` is a no-break space. Paths are those of the reports, in order.

- carve-js follows the clause in 77, 21.2, 108 between, 127 and 133.
- carve-php follows the clause in 14, 91, 147, 155.4 and 155.5.
- No clause decides 85, 87, 155.1, 155.3, 37 and 50.
- In 102 ANSI the text is decided and equal, and only carve-php has the report. In 102 HTML only the path differs.

### 14, a

Call: `renderDiff`, options `{"roundtrip": true}`

```text
before: "*[A]: a\n\nA"
after:  "*[A]: a\n\n*[B]: b\n\nA"
js:     "<template data-carve-abbreviations>*[A]: a</template>\n<ins class=\"carve-diff\">\n  <template data-carve-abbreviations>*[B]: b</template>\n</ins>\n<p><abbr title=\"a\">A</abbr></p>"
php:    "<template data-carve-abbreviations>*[A]: a\n\n*[B]: b</template>\n<p><abbr title=\"a\">A</abbr></p>"
```

### 14, b

Call: `renderDiff`, options `{"roundtrip": true}`

```text
before: "x"
after:  "{$v}: k\n\n{$w}: {{ $v }}\n\nx"
js:     "<ins class=\"carve-diff\">\n  <template data-carve-snippets>{$v}: k</template>\n</ins>\n<ins class=\"carve-diff\">\n  <template data-carve-snippets>{$w}: {{ $v }}</template>\n</ins>\n<p>x</p>"
php:    "<ins class=\"carve-diff\">\n  <template data-carve-snippets>{$v}: k\n\n{$w}: {{ $v }}</template>\n</ins>\n<p>x</p>"
```

### 14, c

Call: `renderDiff`, options `{"roundtrip": true}`

```text
before: "{$v}: k\n\n{$w}: {{ $v }}\n\nx"
after:  "{$v}: k\n\n{$w}: {{ $v }}\n\ny"
js:     "<template data-carve-snippets>{$v}: k</template>\n<template data-carve-snippets>{$w}: {{ $v }}</template>\n<p><del class=\"carve-diff\">x</del><ins class=\"carve-diff\">y</ins></p>"
php:    "<template data-carve-snippets>{$v}: k\n\n{$w}: {{ $v }}</template>\n<p><del class=\"carve-diff\">x</del><ins class=\"carve-diff\">y</ins></p>"
```

### 77

Call: `import`, options `{"rawHtml": true}`

```text
input: "<p>a</p><span data-carve-raw=\"latex\">\\x</span><p>b</p>"
js:    "a\n\n`\\x`{=latex}\n\nb\n"
       []
php:   "a\n\n```=html\n<span>\\x</span>\n```\n\nb\n"
       []
```

### 85

Call: `export`, to `markdown`

```text
input: "::: list-table \"C ^[one]\"\n- - ^[two]\n:::\n"
js:    "|  |\n| --- |\n| [^1] |\n\nC [^2]\n\n[^2]: one\n[^1]: two\n"
       ['markdown-caption-flattened']
php:   "|  |\n| --- |\n| [^1] |\n\nC [^2]\n\n[^1]: two\n[^2]: one\n"
       ['markdown-caption-flattened']
```

### 87

Call: `export`, options `{"extensions": ["carve.listTable"]}`, to `markdown`

```text
input: "{$nested}: {{ $gone }}\n\n::: list-table\n- - {{ $gone }}\n:::\n"
js:    "|  |\n| --- |\n| {{ $gone }} |\n"
       ['snippet-unresolved /children/1/slots/rows/0/children/0/children/0/children/0/children/0', 'snippet-unresolved /children/1/fallback/0/children/0/children/0/children/0/children/0']
php:   "|  |\n| --- |\n| {{ $gone }} |\n"
       ['snippet-unresolved /children/1/slots/rows/0/children/0/children/0/children/0/children/0']
```

### 102 ANSI

Call: `export`, options `{"profile": "comment"}`, to `ansi`

```text
input: "<javascript:1>\n"
js:    "javascript:1\n"
       []
php:   "javascript:1\n"
       ['destination-denied /children/0/children/0']
```

### 102 HTML (not listed, seen on the way)

Call: `render`, options `{"profile": "comment"}`

```text
input: "<javascript:1>\n"
js:    "<p>javascript:1</p>"
       ['destination-denied /children/0/children/0']
php:   "<p>javascript:1</p>"
       ['destination-denied /children/0/children/0/href']
```

### 108, between

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "span", "attrs": {"classes": ["c"]}, "children": [{"type": "text", "value": "^{t=\"^[\"}^[a]"}]}, {"type": "text", "value": ""}, {"type": "span", "attrs": {"classes": ["c"]}, "children": [{"type": "text", "value": "^{t=\"^[\"}^[a]"}]}]}]
js:    "[\\^\\{t\\=\\\"\\^\\[\\\"\\}\\^\\[a\\]]{.c}[\\^\\{t\\=\\\"\\^\\[\\\"\\}\\^\\[a\\]]{.c}\n"
       ['structure-unspellable /children/0/children/1']
php:   "[\\^\\{t\\=\\\"\\^\\[\\\"\\}\\^\\[a\\]]{.c}[\\^\\{t\\=\\\"\\^\\[\\\"\\}\\^\\[a\\]]{.c}\n"
       ['field-unspellable /children/0/children/1/value']
```

### 127

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "raw_inline", "format": "=1", "value": "<b>", "attrs": {"classes": ["c"]}}]}]
js:    "`<b>`{==1}\n"
       ['structure-unspellable /children/0/children/0']
php:   "`<b>`{==1}\n"
       ['structure-unspellable /children/0/children/0', 'field-unspellable /children/0/children/0/attrs']
```

### 133

Call: `write`

```text
children: [{"type": "table", "columns": [{"type": "table_column"}, {"type": "table_column"}], "children": [{"type": "table_body", "children": [{"type": "table_row", "children": [{"type": "table_cell", "header": false, "children": [{"type": "cell_paragraph", "children": [{"type": "inline_extension", "name": "a.b", "version": "1", "children": [], "fallback": [{"type": "text", "value": "q"}], "source": {"form": "inline", "name": "wiki", "body": "m"}}]}]}, {"type": "table_cell", "header": false, "children": [{"type": "cell_paragraph", "children": [{"type": "text", "value": "a\n\nb"}]}]}]}]}]}]
js:    "| :wiki[m] | a  b |\n"
       ['field-unspellable /children/0/children/0/children/0/children/1/children/0/children/0/value']
php:   "| :wiki[m] | a  b |\n"
       ['structure-unspellable /children/0/children/0/children/0/children/0/children/0/children/0', 'field-unspellable /children/0/children/0/children/0/children/1/children/0/children/0/value']
```

### 91

Call: `write`

```text
children: [{"type": "definition_list", "children": [{"type": "definition_term", "children": [{"type": "soft_break"}, {"type": "text", "value": "b"}]}, {"type": "definition_description", "children": [{"type": "paragraph", "children": [{"type": "text", "value": "c"}]}]}]}]
js:    "::\n   b\n: c\n"
       ['structure-unspellable /children/0']
php:   ":: b\n: c\n"
       ['structure-unspellable /children/0/children/0/children/0']
```

### 147

Call: `write`

```text
children: [{"type": "heading", "level": 2, "children": [{"type": "small_caps", "children": [{"type": "text", "value": "\r"}]}]}]
js:    "== \r\n"
       ['structure-unspellable /children/0/children/0', 'field-unspellable /children/0/children/0/children/0/value']
php:   "== \r\n"
       ['structure-unspellable /children/0', 'structure-unspellable /children/0/children/0', 'field-unspellable /children/0/children/0/children/0/value']
```

### 37

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "soft_break"}, {"type": "text", "value": "> q"}]}]
js:    "\n\\> q\n"
       ['structure-unspellable /children/0/children/0']
php:   "\\> q\n"
       ['structure-unspellable /children/0/children/0']
```

### 155.1

Call: `import`, from `djot`

```text
input: "{#a}\n```=html\nx\n```\n"
js:    "```=html\nx\n```\n"
       []
php:   "{#a}\n```=html\nx\n```\n"
       []
```

### 155.3

Call: `import`, from `gfm`

```text
input: "a@b.c\\.d\n"
js:    "[a@b.c](mailto:a@b.c).d\n"
       ['markdown-paragraph', 'markdown-literal-autolink']
php:   "[a@b.c.d](mailto:a@b.c.d)\n"
       ['markdown-paragraph', 'markdown-literal-autolink']
```

### 155.4

Call: `import`

```text
input: "<section class=footnotes><ol><li id=x>a</ol></section><section class=footnotes>b<ol></ol></section>"
js:    "b\n\n[^x]: a\n"
       []
php:   "::: footnotes\n\n:::\n\nb\n\n[^x]: a\n"
       []
```

### 155.5

Call: `import`

```text
input: "<section class=footnotes><ol><li id=x>a <a data-footnote-backref></a>b</ol></section>"
js:    "[^x]: a b\n"
       []
php:   "[^x]: ab\n"
       []
```

### 50

Call: `render`, options `{"headingShift": 2}`

```text
input: "x `q`{=latex}\n\n====== h\n"
js:    "<p>x </p>\n<section id=\"h\">\n  <div role=\"heading\" aria-level=\"8\">h</div>\n</section>"
       ['heading-shift-above-6 /children/1', 'raw-format-dropped /children/0/children/1']
php:   "<p>x </p>\n<section id=\"h\">\n  <div role=\"heading\" aria-level=\"8\">h</div>\n</section>"
       ['raw-format-dropped /children/0/children/1', 'heading-shift-above-6 /children/1']
```

### 21.2

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "ruby", "pairs": [{"type": "ruby_pair", "base": [{"type": "text", "value": "c"}], "annotation": [{"type": "text", "value": "r"}]}]}, {"type": "inline_footnote", "children": [{"type": "inline_footnote", "children": [{"type": "text", "value": " "}]}]}]}]
js:    "c(r)^[^[ ]]\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/1/children/0']
php:   "c(r)^[^[ ]]\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/1']
```

## Equal in both engines, but not decided by a clause

See the open questions.

### 72b

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "text", "value": "a"}, {"type": "strong", "children": [{"type": "ruby", "pairs": []}]}, {"type": "text", "value": "b"}]}]
js:    "ab\n"
       ['structure-unspellable /children/0/children/1', 'structure-unspellable /children/0/children/1/children/0']
php:   "ab\n"
       ['structure-unspellable /children/0/children/1', 'structure-unspellable /children/0/children/1/children/0']
```

### 72b in an item

Call: `write`

```text
children: [{"type": "list", "marker": {"kind": "bullet", "char": "-"}, "spacing": "tight", "children": [{"type": "list_item", "children": [{"type": "paragraph", "children": [{"type": "strong", "children": [{"type": "ruby", "pairs": []}]}]}]}, {"type": "list_item", "children": [{"type": "paragraph", "children": [{"type": "text", "value": "z"}]}]}]}]
js:    "- %%\n- z\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/0/children/0/children/0']
php:   "- %%\n- z\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/0/children/0/children/0']
```

### 89 id

Call: `write`

```text
children: [{"type": "div", "attrs": {"id": "i\nj"}, "children": [{"type": "paragraph", "children": [{"type": "text", "value": "x"}]}]}]
js:    "{id=\"i j\"}\n:::\nx\n:::\n"
       ['field-unspellable /children/0/attrs']
php:   "{id=\"i j\"}\n:::\nx\n:::\n"
       ['field-unspellable /children/0/attrs']
```

### 89 class

Call: `write`

```text
children: [{"type": "div", "attrs": {"classes": ["a\nb"]}, "children": [{"type": "paragraph", "children": [{"type": "text", "value": "x"}]}]}]
js:    "{class=\"a b\"}\n:::\nx\n:::\n"
       ['field-unspellable /children/0/attrs']
php:   "{class=\"a b\"}\n:::\nx\n:::\n"
       ['field-unspellable /children/0/attrs']
```

### 106

Call: `write`

```text
children: [{"type": "paragraph", "children": [{"type": "insert", "children": [{"type": "text", "value": "{% {%"}, {"type": "comment", "form": "line", "value": "k %} S"}]}]}]
js:    "{+\\{% \\{% %% k %} S+}\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/0/children/0', 'field-unspellable /children/0/children/0/children/1/value']
php:   "{+\\{% \\{% %% k %} S+}\n"
       ['structure-unspellable /children/0/children/0', 'structure-unspellable /children/0/children/0/children/0', 'field-unspellable /children/0/children/0/children/1/value']
```

### row span

Call: `import`

```text
input: "<table><tr><td>a<td>b<td rowspan=3>c<tr><td>d<tr><td>e<td>f</table>"
js:    "| a | b | c |\n| d |\n| e | f | |\n"
       ['field-unspellable /children/0/children/0/children/0/children/2/rowspan']
php:   "| a | b | c |\n| d |\n| e | f | |\n"
       ['field-unspellable /children/0/children/0/children/0/children/2/rowspan']
```

## Still open

- The open questions above need a ruling before a case can pin them.
- The engine differences need a fix in the engine that the list names.
- `diff-render.json` needs the six entries above, if they are wanted there.
- carve-rs has to replay CC-9800 to CC-9816, and the readiness baseline does not hold them yet.

DONE
