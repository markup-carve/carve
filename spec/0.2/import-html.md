# Carve 0.2: importing HTML

Status: part of Carve 0.2.0; see `STATUS.md`. The examples were checked against the reference importer (`import/` of `carve-js`).

This document defines how an HTML importer turns HTML into a 0.2 tree. `html.md` defines how a tree becomes HTML and, in its section "Import", how the carriers of a render with `roundtrip` are read back (C2-H-182 to C2-H-199). This document covers everything else: HTML from any other tool, Carve HTML rendered without `roundtrip`, and every element and attribute that carries no carrier. The mapping is the one the reference importer follows. No carrier is added: a fact that HTML cannot hold is a loss, and the importer reports it.

Conventions:

- A clause is a paragraph that starts with an id of the form `C2-M-nnn`. `C2-A-nnn`, `C2-B-nnn`, `C2-H-nnn`, `C2-I-nnn`, `C2-L-nnn` and `C2-W-nnn` name clauses of the AST document, the block and inline chapters, the HTML document, the sidecar document and the writer document.
- A clause that starts with the word "Exception" is a carve-out from a more general clause. Exceptions are counted at the end.
- `data/import-html.json` holds the rows the clauses read: `adapters`, `attributes`, `elements`, `conventions`, `codes` and `losses`, and the tables of this document are rows of it too. Where a row and its clause disagree, the clause wins.
- Each example is a `compare` container that holds the HTML input, the children of the imported document as JSON without positions and provenance, and the Carve source the canonical writer gives for that tree. The line above it gives its number and status. *Verified* means the reference importer at `carve-js` `next2` commit `0266e137` gives this tree and this source, with the example's import option, and reports every code of the example's `Reported:` line. *Unverified* means the importer differs: the tree and the report were written by hand from the clauses, and the source was then produced by the 0.2 writer from that tree with no loss reported. A line below an example that starts with `Reported:` names codes the import reports; it need not name every one.
- "Report X" means: add an entry with the code X to the diagnostics record (C2-M-080).

## Scope and input

**C2-M-001** The importer takes a string of HTML and returns a 0.2 document tree, its canonical Carve source and a diagnostics record. The tree is valid by C2-A-188: it passes the schema and the reader's checks.

**C2-M-002** The input is a document when, after any leading ASCII whitespace and comments, it starts with `<!doctype` or with `<html`, compared without ASCII case. A document is parsed with the HTML Standard's parsing algorithm for documents. Any other input is a fragment and is parsed with the HTML fragment parsing algorithm with a `body` element as the context element.

**C2-M-003** The importer reads the tree the parser builds, not the input text. So character references are decoded, a carriage return and a CR LF pair are one line feed (C2-H-195 row 1), U+0000 in text is U+FFFD, attribute names are in lower case (C2-H-195 row 12), and the elements the parser opens, closes or moves stand where the parser put them. The importer repeats none of this work and reports none of it.

**C2-M-004** A document's children are the children of its `<body>`. The `lang` of `<body>`, or else of `<html>`, is the `lang` of the document node, and the same holds for a `dir` read as the attribute row `dir` reads it (C2-M-052). Every other attribute of `<html>` and `<body>` is dropped and reported with `import-attribute-dropped`.

**C2-M-005** `<head>` and everything in it are dropped and reported once with `import-element-dropped`: the title, `<meta>`, `<link>`, `<base>`, and the scripts and styles of the head. The doctype is dropped and reported in the same way.

**C2-M-100** An import option that changes the imported tree is an option of this document, which every engine offers: `rawHtml` (C2-M-066), `labels` (C2-M-101), `adapter` (C2-M-102), `listTable` (C2-M-112) and those that later rulings add. The mapping rows of such an option stand in `data/import-html.json` next to the element rows. What only the command line does with imported files, as importing a directory, is reference tooling (C2-T-003).

**C2-M-101** The importer reads `labels` (C2-H-125), the map the HTML was rendered with, a key left out taking its default. An accessible name or text that the renderer writes from a label string, and that equals the string of that key, is generated: it gives no node and no attribute, and the importer reports nothing for it, as for the `aria-label` of an admonition without a title (C2-H-155).

**C2-M-006** An input that would give a tree deeper than the nesting limits a reader accepts (C2-A-171, C2-B-190, C2-I-118) is refused. The importer returns no tree, and the command line fails with status 2 and the category `import-input-invalid`, in the form of C2-W-101.

**C2-M-114** The caller may set `maxNodes`, a nonnegative count of parsed HTML nodes and extra table slots covered by spans. An import that would exceed it is refused with a typed import-limit error before a tree is returned. Each later copy that C2-M-119 makes counts as one more node. The caller may also set `maxDepth`, a nonnegative count of element levels: an element of the body's top level stands at level 1 and an element inside another one level deeper; `<html>`, `<head>` and `<body>` take no level, and text and comments have none. An import with an element deeper than `maxDepth` is refused in the same way. The error names the option and the caller's value (C2-T-080). `maxDepth` only lowers the limit of C2-M-006 and never raises it.

Example 1 (verified)

::: compare

```html
<!DOCTYPE html>
<html lang="de">
<head><title>T</title><script>x()</script></head>
<body class="page"><p>Hallo</p></body>
</html>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"Hallo"}]}
]
```

```carve
Hallo
```

:::

The doctype and the head give two `import-element-dropped` entries, and the class of `<body>` an `import-attribute-dropped` entry. The document node has `lang: "de"`.

Reported: `import-element-dropped`, `import-attribute-dropped`.

## Carriers and the two documents

**C2-M-007** Where an element carries a reserved name of C2-H-115, `html.md` governs what the name sets, when it is ignored (C2-H-185, C2-H-186) and how the definitions are rebuilt (C2-H-191 to C2-H-194). This document governs every element and every attribute that no carrier covers, and the reading of a carrier's element in every respect the carrier's row does not name.

**C2-M-008** The importer reads every input in the same way. It has no mode for Carve HTML and no mode for foreign HTML, and it never guesses which tool wrote the input. A carrier is read where it stands, an element without one is read by this document, and the two combine in one input element by element (C2-H-197).

**C2-M-009** A carrier that `html.md` ignores is reported with `import-carrier-ignored`, with the element as the locator. The reserved name is never kept as an attribute (C2-H-186).

**C2-M-010** The conventions of the Carve renderer that need no carrier are part of the mapping and apply to every input: the section a render opens at a heading (C2-M-026), the footnote section (C2-M-061 to C2-M-064), the classes of the table "Conventions" (C2-M-035), the task box (C2-M-032) and the alignment declarations (C2-M-075). Foreign HTML that uses one of them is read as Carve HTML that uses it.

Example 2 (verified, import option `rawHtml` on)

::: compare

```html
<p><span data-carve-raw="html">&lt;b&gt;</span> and <span class="c">x</span></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"raw_inline","format":"html","value":"<b>"},{"type":"text","value":" and "},{"type":"span","children":[{"type":"text","value":"x"}],"attrs":{"classes":["c"]}}]}
]
```

```carve
`<b>`{=html} and [x]{.c}
```

:::

The raw span carries a carrier and is read by C2-H-186; the span beside it carries none and is read by C2-M-052.

## How content is read

**C2-M-011** Each element is read in one of two contexts. The children of the document, of a `<div>`, `<blockquote>`, `<li>`, `<dd>`, `<figure>`, `<figcaption>`, `<caption>`, `<details>`, an admonition, a section and a cell that holds a block element are read as blocks. The children of `<p>`, `<h1>` to `<h6>`, `<dt>`, `<summary>`, a cell that holds no block element, and of every element read as an inline node are read as inline content.

The `<div>` reads its children as blocks, and the `<p>` its children as inline content (C2-M-011).

Example 60 (unverified)

::: compare

```html
<div><p>a</p></div>
```

```json
[
  {"type":"div","children":[{"type":"paragraph","children":[{"type":"text","value":"a"}]}]}
]
```

```carve
:::
a
:::
```

:::


**C2-M-012** Among blocks, a run of adjacent text nodes, comments and elements that are no block element of `elements` is one paragraph, as a render writes a bare paragraph. A run that holds only whitespace gives nothing. With the import option `rawHtml` on, a comment in a run that also holds inline content, text that is not whitespace or an element, is a `raw_inline` of that paragraph; a run that holds only comments and whitespace gives one `raw_block` per comment (C2-M-065). A run splits only at a block element.

The text, the `<em>` and the text before the `<p>` are one run, so one paragraph (C2-M-012).

Example 61 (unverified)

::: compare

```html
a <em>b</em> c<p>d</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"a "},{"type":"emphasis","children":[{"type":"text","value":"b"}]},{"type":"text","value":" c"}]},
  {"type":"paragraph","children":[{"type":"text","value":"d"}]}
]
```

```carve
a /b/ c

d
```

:::


**Exception C2-M-013** A run that holds only `<img>` elements, whitespace and comments gives one image paragraph per `<img>` (C2-H-020), not one paragraph. In this test an element read with `unwrap` (C2-M-056) stands for its children and an element read with `drop` counts as nothing, so a `<picture>` around one `<img>` and its `<source>` elements counts as that `<img>`, and a bare `<picture>` gives an image paragraph as a bare `<img>` does.

A run of two images gives two image paragraphs (C2-M-013).

Example 63 (unverified)

::: compare

```html
<img src="a.png" alt="a"><img src="b.png" alt="b">
```

```json
[
  {"type":"paragraph","role":"image","children":[{"type":"image","src":"a.png","alt":"a"}]},
  {"type":"paragraph","role":"image","children":[{"type":"image","src":"b.png","alt":"b"}]}
]
```

```carve
![a](a.png)

![b](b.png)
```

:::


**C2-M-014** Inside inline content, an element that `elements` maps to a block is read as a `span` of its inline content, with its attributes, and is reported with `import-element-mapped`. One space of text stands between that span and the content directly before or after it, unless whitespace or a break stands there, inside the span or beside it, so that no word is joined across the edge of the block (C2-W-012). The same holds for the rows and cells of a table read this way, and between two pieces of content with an empty block element between them. The space is not reported. The HTML parser already closes a `<p>` before a block element, so this happens only inside other inline elements, as in `<em><p>x</p></em>`, and in a heading, a term or a title.

The `<p>` inside the `<em>` is read as a span of its inline content (C2-M-014).

Example 64 (unverified)

::: compare

```html
<em><p>x</p></em>
```

```json
[
  {"type":"paragraph","children":[{"type":"emphasis","children":[{"type":"span","children":[{"type":"text","value":"x"}]}]}]}
]
```

```carve
/[x]{}/
```

:::

Reported: `import-element-mapped`.


**C2-M-015** Text in inline content is kept as it stands, except for the rules of the section "Whitespace". Each line feed in it is a `soft_break`. Adjacent text is joined into one `text` node (C2-A-040).

The line feed in the text is a soft break (C2-M-015).

Example 62 (unverified)

::: compare

```html
<p>a
b</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"a"},{"type":"soft_break"},{"type":"text","value":"b"}]}
]
```

```carve
a
b
```

:::


## Whitespace

**C2-M-016** Text that holds only whitespace between two blocks is not read. Whitespace here is the ASCII whitespace of the HTML Standard: space, tab, line feed, form feed and carriage return.

**C2-M-017** In inline content, spaces and tabs directly before or after a line feed are removed, and a run of line feeds with only spaces and tabs between them is one `soft_break`. A line feed directly before a `<br>` is removed: it is layout (C2-H-195 row 5).

**C2-M-018** At the start and at the end of the inline content of a block, whitespace of every kind is removed, and so is a `soft_break`. A no-break space is no whitespace and stays. Whitespace inside an inline node there is the content of that node and stays, except in the `span` a denied image falls back to (C2-M-051).

**C2-M-019** A `<br>` at the end of the inline content of a block is removed: it renders no line.

**C2-M-020** The rules C2-M-017 to C2-M-019 change no visible text. Each application is reported with `import-whitespace-normalized`, whose severity is `hint`.

**C2-M-021** A run of spaces inside a line is kept: a Carve paragraph holds it, and the renderer writes it back as it stands.

**C2-M-022** The text of `<pre>` is read verbatim, with no rule of this section, and so is the value of a code span, a math node and a raw node. Only the line edges of a math value are not: C2-M-117 removes their spaces and tabs. A `<br>` in the text of `<pre>` is one line feed (C2-M-030). A `<br>` in a code span is one space, because a code span has no line of its own.

**C2-M-117** In the value of a `math` node, spaces and tabs directly before or after a line feed are removed. A space behind an odd run of backslashes directly before a line feed stays: a parse keeps it (C2-I-002). A line after the first of a math span is a line of its paragraph, and a parse keeps no other space or tab at either edge of such a line (C2-I-002, C2-W-016, C2-W-151), so no source spells them. The removal changes no line of the formula and is reported with `import-whitespace-normalized`.

**C2-M-111** In a line block read from `data-carve-line-block` (C2-H-186), a run of U+00A0 in a `text` node of a line, with no space or tab of that node beside it, reads as that many spaces when it leads the line or holds two or more characters: it is the whitespace C2-H-043 writes. A lone U+00A0 inside the line stays (C2-H-195 row 3), and so does the value of a code span, a math node and a raw node (C2-M-022). These spaces are content of the line: C2-M-018 does not remove them, and they are not reported.

**C2-M-119** The copies that C2-H-186 makes of an inline node at the line ends of a stanza draw on one budget per import, with the numbers of C2-H-201; the source length is the length of the imported text in UTF-8 bytes. The first copy of a node that is written draws nothing. Each later one costs what C2-N-094 counts for a copy of the node without its `children`, so a later copy of `<em title="T">` costs 32 + 8 + 5 + 1 = 46 bytes. The copies of a node draw in line order, after those of the nodes it holds. A copy that costs more than what remains draws nothing and is not made: its content stands in the line without the node. A later copy that fits is still made. The first copy of an import that is not made is reported with `import-structure-repaired` at its element, and the later ones are not reported.

Example 3 (verified)

::: compare

```html
<p>
  one
  two  
</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"one"},{"type":"soft_break"},{"type":"text","value":"two"}]}
]
```

```carve
one
two
```

:::

Example 4 (verified)

::: compare

```html
<p>  lead <b>x</b> </p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"lead "},{"type":"strong","children":[{"type":"text","value":"x"}]}]}
]
```

```carve
lead *x*
```

:::

Example 5 (verified)

::: compare

```html
<p>a<br></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"a"}]}
]
```

```carve
a
```

:::

Example 6 (verified)

::: compare

```html
<p>a&amp;b &copy; &#x41;&nbsp;c</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"a&b © A c"}]}
]
```

```carve
a&b © A c
```

:::

The no-break space before `c` is the character U+00A0 in the text (C2-H-195 row 3).

## Block elements

**C2-M-023** `<p>` is a `paragraph`. A paragraph whose only content is one image is an image paragraph, `role: "image"` (C2-H-020); one whose only content is one display `math` node whose value holds no line feed has `role: "math"` (C2-A-184). A math block is one display math line (C2-B-198), so a paragraph of one display `math` node whose value holds a line feed is an ordinary paragraph. A block image is one line (C2-B-197), so a paragraph of one image whose `alt` holds a line feed is an ordinary paragraph, also where C2-M-013 gives it.

**C2-M-024** `<h1>` to `<h6>` is a `heading` of that level. `<div role="heading" aria-level="N">` with an integer N above 6 is a heading of level N (C2-H-021), and `role` and `aria-level` are not kept.

**C2-M-025** The `id` of a heading element is its authored `attrs.id`. Without the carrier `data-carve-generated-id` the importer cannot tell a generated id from an authored one, so every id is authored (C2-M-091).

**C2-M-026** A `<section>` whose first child element is a heading element, with only whitespace before it, is the section a render opens at a heading (C2-H-026), unless it is a footnote section (C2-M-061), which this clause does not read. It gives the heading and then the blocks that follow it in the section; the `<section>` itself gives no node. Its `id` is the heading's id (C2-H-027). Where the heading element carries an `id` of its own that differs, that `id` wins, and the `id` of the `<section>` is dropped and reported with `import-attribute-dropped`.

**C2-M-027** Every other attribute of such a section is dropped and reported with `import-attribute-dropped`. A render writes no other attribute on it.

Example 44 (unverified)

::: compare

```html
<section id="outer"><h1 id="inner">H</h1></section>
```

```json
[
  {"type":"heading","level":1,"children":[{"type":"text","value":"H"}],"attrs":{"id":"inner"}}
]
```

```carve
{#inner}
= H
```

:::

The heading element keeps its own `id`; the `id` of the section is dropped.

Reported: `import-attribute-dropped`.

**C2-M-028** A `<section>` that does not open with a heading is read as a `div` with its attributes, and is reported with `import-element-mapped`.

Example 7 (verified)

::: compare

```html
<section class="c" id="s"><h2>T</h2></section>
```

```json
[
  {"type":"heading","level":2,"children":[{"type":"text","value":"T"}],"attrs":{"id":"s"}}
]
```

```carve
{#s}
== T
```

:::

The class `c` is dropped and reported.

Example 8 (verified)

::: compare

```html
<section><p>no heading</p></section>
```

```json
[
  {"type":"div","children":[{"type":"paragraph","children":[{"type":"text","value":"no heading"}]}]}
]
```

```carve
:::
no heading
:::
```

:::

**C2-M-029** `<blockquote>` is a `block_quote`. `<hr>` is a `thematic_break`. A `<div>` is a `div`, unless C2-M-024 or the table "Conventions" makes it something else. All three take their attributes.

**C2-M-030** `<pre>` is a `code_block`. Its value is the text of its `<code>` child when it holds one, and otherwise its own text. When it holds several, the value is the text of all of them in order, with the whitespace between them. Any other text in a `<pre>` with a `<code>` child is dropped. Whitespace around such text stays where it stands between two `<code>` children, so `<code>one</code> + <code>two</code>` gives `one  two` with two spaces. Whitespace dropped this way is not reported. Other text is reported with one `import-structure-repaired` entry for the `<pre>`. Content that C2-M-066 drops has its own entry and does not count as such text. In each case a `<br>` in the value, at any depth, is one line feed, and the other markup inside is dropped. A line feed directly before or after a `<br>` stays, since a browser shows a line for each of the two: between two lines of text, a `<br>` and a line feed leave one empty line. The code block shows the same lines, so a `<br>` is not reported. A value that is not empty and does not end with a line feed gets one (C2-A-045). So a `<br>` at the very end ends the last line and adds no empty one, as C2-M-019 has it for a paragraph. The first class of `<code>` that starts with `language-` gives `syntax`, the rest of the class. Where several `<code>` children have such a class, the first in order counts, and another language is dropped and reported as any other attribute. Any other attribute of `<code>` is dropped and reported with `import-attribute-dropped`. The `title` of `<pre>` is the title (C2-H-048), and the other attributes of `<pre>` are the block's attributes.

Example 9 (verified)

::: compare

```html
<pre title="Example"><code class="language-js">let a = 1
</code></pre>
```

```json
[
  {"type":"code_block","value":"let a = 1\n","syntax":"js","title":[{"type":"text","value":"Example"}]}
]
```

````carve
```js "Example"
let a = 1
```
````

:::

## Lists

**C2-M-031** `<ul>` and `<menu>` are a bullet `list` with the marker `-`, and `<ol>` is an ordered `list`. `<li>` is a `list_item`. The `type` of `<ol>` gives the style when it is `a`, `A`, `i` or `I`, and decimal otherwise. Its `start`, read as an HTML integer, gives `start` when it is not 1 and is a start value of the list's style: between 0 and 999999999, and at least 1 on a list of letters or roman numerals (C2-B-045, C2-B-219); another value is dropped and reported with `import-attribute-dropped`. `data-delim=")"`, which every render writes (C2-H-031), gives the delimiter `)`; otherwise the delimiter is `.`.

**C2-M-032** The first `<input type="checkbox">` that is a child of `<li>` is the task box; each further one is dropped and reported with `import-element-dropped`, also with `rawHtml` on. The item has a `task` whose mark is the value of `data-task-state` when that value is the state attribute of a row of `task-states.json`, and otherwise `x` when the box carries `checked` and a space when it does not. A `data-task-state` with another value is ignored and reported with `import-attribute-dropped`. One space directly after the box is removed. `type`, `checked`, `disabled` and `aria-label` of the box are read; any other attribute of it is dropped and reported. The class `task` and the declaration `list-style: none` that a render gives a task item (C2-H-032), and the class `task-list` of its list, are not kept.

Example 47 (verified)

::: compare

```html
<ul><li><input type="checkbox"><input type="checkbox" checked> x</li></ul>
```

```json
[
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"x"}]}],"task":{"mark":" "}}],"marker":{"kind":"bullet","char":"-"},"spacing":"tight"}
]
```

```carve
- [ ] x
```

:::

The first box gives the task mark; the second is dropped, and the space before `x` is then at the start of the paragraph (C2-M-018).

Reported: `import-element-dropped`, `import-whitespace-normalized`.

**C2-M-033** A list is loose when an item has a `<p>` with no attribute as its first child, after whitespace and the task box, since a tight list writes that paragraph bare (C2-H-034). A list is also loose when an item holds more than one block that is no list. Otherwise it is tight. A list with one item is tight even so (C2-B-062). These tests apply only to a list on which the importer accepted no spacing carrier, `data-carve-tight` or `data-carve-loose` (C2-H-186).

**C2-M-034** A child of a list that is no `<li>` is dropped with its content and reported with `import-structure-repaired`. Text that holds only whitespace is not such a child.

Example 10 (verified)

::: compare

```html
<ol start="3" type="a" data-delim=")">
  <li>three</li>
  <li><input type="checkbox" checked disabled> done</li>
</ol>
```

```json
[
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"three"}]}]},{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"done"}]}],"task":{"mark":"x"}}],"marker":{"kind":"ordered","style":"a","delimiter":")","start":3},"spacing":"tight"}
]
```

```carve
c) three
d) [x] done
```

:::

Example 11 (verified)

::: compare

```html
<ul><li><p>a</p></li><li><p>b</p></li></ul>
```

```json
[
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"a"}]}]},{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"b"}]}]}],"marker":{"kind":"bullet","char":"-"},"spacing":"loose"}
]
```

```carve
- a

- b
```

:::

Example 12 (verified)

::: compare

```html
<ul><li><p>only</p></li></ul>
```

```json
[
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"only"}]}]}],"marker":{"kind":"bullet","char":"-"},"spacing":"tight"}
]
```

```carve
- only
```

:::

Example 13 (verified)

::: compare

```html
<ul><li>a</li>stray<p>p</p></ul>
```

```json
[
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"a"}]}]}],"marker":{"kind":"bullet","char":"-"},"spacing":"tight"}
]
```

```carve
- a
```

:::

**C2-M-036** `<dl>` is a `definition_list`, `<dt>` a `definition_term` of inline content and `<dd>` a `definition_description` of blocks. A `<div>` child of `<dl>`, which the HTML Standard allows around a group of terms and descriptions, is read as the children it holds. Any other child is dropped with its content and reported with `import-structure-repaired`.

Example 14 (verified)

::: compare

```html
<dl><dt>Term</dt><dd>One</dd><dd><p>Two</p><p>Three</p></dd></dl>
```

```json
[
  {"type":"definition_list","children":[{"type":"definition_term","children":[{"type":"text","value":"Term"}]},{"type":"definition_description","children":[{"type":"paragraph","children":[{"type":"text","value":"One"}]}]},{"type":"definition_description","children":[{"type":"paragraph","children":[{"type":"text","value":"Two"}]},{"type":"paragraph","children":[{"type":"text","value":"Three"}]}]}]}
]
```

```carve
:: Term
: One
: Two

  Three
```

:::

Example 15 (verified)

::: compare

```html
<dl><div><dt>a</dt><dd>b</dd></div></dl>
```

```json
[
  {"type":"definition_list","children":[{"type":"definition_term","children":[{"type":"text","value":"a"}]},{"type":"definition_description","children":[{"type":"paragraph","children":[{"type":"text","value":"b"}]}]}]}
]
```

```carve
:: a
: b
```

:::

## Tables

**C2-M-037** `<table>` is a `table`. `<thead>` is a `table_head`, `<tbody>` a `table_body` and `<tfoot>` a `table_foot`. Rows that are direct children of `<table>` form one `table_body` of their own. The groups take the order of C2-A-086: the first `<thead>` is the first group and the first `<tfoot>` the last wherever they stand, as HTML displays them, and this move is not reported; each further `<thead>` or `<tfoot>` is a `table_body` at its place and is reported with `import-structure-repaired`. In a table with no `<thead>`, the leading rows of the first `table_body` whose cells are all `<th>` with no `scope` or with `scope` `col` become the `table_head`, also unreported, and a body they leave empty is dropped. The attributes of a body dropped that way are dropped with it and reported with one `import-attribute-dropped` entry at its `<tbody>` (C2-M-082). In such a table each `<th>` with no `scope` in the leading rows of the first `table_body` whose cells are all `<th>` and that stay in it takes the `scope` `col`, the column header HTML makes it; no source spells a `scope`, so the writer reports it (C2-W-011). `<tr>` is a `table_row`, and `<th>` and `<td>` are a `table_cell` with `header` true and false, in the head as well: `header-rows` spells a head that holds data cells (C2-B-186). With the option `listTable` on, a table one of whose cells holds two or more blocks, or one block that is not a paragraph, is the list table of C2-M-112 instead.

Example 50 (unverified)

::: compare

```html
<table><thead><tr><th>h</th></tr></thead><tfoot><tr><td>f</td></tr></tfoot><tbody><tr><td>b</td></tr></tbody></table>
```

```json
[
  {"type":"table","children":[{"type":"table_head","children":[{"type":"table_row","children":[{"type":"table_cell","header":true,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"h"}]}]}]}]},{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"b"}]}]}]}]},{"type":"table_foot","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"f"}]}]}]}]}],"columns":[{"type":"table_column"}]}
]
```

```carve
{footer-rows=1}
|= h |
| b |
| f |
```

:::

HTML 4 wrote the foot before the body; the foot is the last group of the tree, where a browser shows it.

**C2-M-038** A cell that holds no block element holds one `cell_paragraph` of its inline content. A `<br>` in it is a `hard_break`, with no report of its own, and the writer gives it a continuation row (C2-L-035). At the start of the cell a `<br>` is dropped and reported with `import-whitespace-normalized`, as C2-M-019 drops one at the end. A `soft_break` in it becomes one space (C2-H-195 row 6) and is reported with `import-whitespace-normalized`. So does each line feed in the `alt` of an image in it, reported in the same way. A cell that holds a block element holds those blocks, and one empty `cell_paragraph` when every one of them is dropped (C2-M-069, C2-M-070, C2-A-091).

Example 49 (unverified)

::: compare

```html
<table><tr><td><p></p></td><td>a</td></tr></table>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[]}]},{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}]}]}]}],"columns":[{"type":"table_column"},{"type":"table_column"}]}
]
```

```carve
| | a |
```

:::

The empty paragraph is dropped (C2-M-069), and the cell keeps one empty `cell_paragraph`.

**C2-M-039** `colspan` and `rowspan` above 1, read as HTML integers, give the spans. A `rowspan` of 0 spans to the last row of the cell's HTML row group. Where C2-M-037 moves leading rows of that group into the `table_head`, the span is clamped to the last row of the Carve group that holds the cell and reported with `import-structure-repaired`, like any span that reaches past its group. A `rowspan` of 0 on a cell in the last row of its HTML row group gives no span and no report. A row span that reaches past the last row of its group is clamped to it (C2-A-093) and reported in the same way. The table's `columns` holds one `table_column` for each column the cells fill, counted as a parse counts the columns of a row with spans (C2-B-172), with the slots that row spans from above take in each row.

**C2-M-115** An HTML `colspan` above 1,000 is clamped to 1,000 before allocation, without a diagnostic.

**C2-M-040** `scope` is kept unless it is the one a render writes on every header cell: `col` in the head and `row` outside it. `align`, or a `text-align` declaration of the cell's `style`, gives the cell's alignment; `valign`, or a `vertical-align` declaration, gives its vertical alignment. The `style` is read as declarations as C2-M-041 reads the `style` of a `<col>`, and on each axis the declaration that applies is the last one marked important, or else the last one. It gives the axis where its value, compared without ASCII case, is `left`, `right` or `center` for `text-align`, and `top`, `middle`, `bottom` or `baseline` for `vertical-align`. Every declaration of a property that gives its axis is taken out of the `style`, and nothing is reported for it. The declarations left, each without leading and trailing ASCII whitespace and in their order, joined by `; `, are the cell's `style` key; a cell with none left has no `style`. A `style` that gives neither axis is a key as written, also where it holds a `text-align` or `vertical-align` declaration with another value (C2-M-055). The `style` a render writes (C2-H-057) is read back to the alignments it came from. Where an attribute stands beside a declaration that gives its axis, the declaration gives that axis, and the `align` or `valign` attribute is then dropped and reported with `import-attribute-dropped` (C2-M-075). The values of `scope`, `align` and `valign` compare without ASCII case and are kept in lower case; a value outside the set of its field (C2-A-092) is dropped and reported with `import-attribute-dropped`. The alignments are then resolved backward by C2-B-213, each axis on its own: a body cell that shows the mark of its column's header cell takes it from there, and in a table with no head a column whose cells all show one alignment gives it to the column. A column gives it only on an axis where every column before it gives one too, as an `aligns` or `valigns` list has no empty entry (C2-B-211); the cells of the other columns keep their own marks.

Example 58 (unverified)

::: compare

```html
<table>
<thead><tr><th style="text-align: right; vertical-align: top;">Qty</th><th valign="bottom">Note</th></tr></thead>
<tbody><tr><td style="text-align: right; vertical-align: top;">1</td><td style="vertical-align: middle;">a</td></tr></tbody>
</table>
```

```json
[
  {"type":"table","children":[{"type":"table_head","children":[{"type":"table_row","children":[{"type":"table_cell","header":true,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"Qty"}]}],"align":"right","valign":"top"},{"type":"table_cell","header":true,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"Note"}]}],"valign":"bottom"}]}]},{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"1"}]}]},{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}],"valign":"middle"}]}]}],"columns":[{"type":"table_column"},{"type":"table_column"}]}
]
```

```carve
|={>^} Qty |={?v} Note |
| 1 |{?~} a |
```

:::

The body cell `1` shows both marks of its column's header cell and takes them from there; `a` keeps the vertical alignment it shows, and its horizontal axis has none, so the writer spells it `{?~}`.

Example 54 (unverified)

::: compare

```html
<table><tr><td ALIGN="CENTER" valign="center">a</td></tr></table>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}]}]}]}],"columns":[{"type":"table_column","align":"center"}]}
]
```

```carve
{aligns=center}
| a |
```

:::

`CENTER` is the alignment `center`, which the column takes (C2-B-213); `center` is no vertical alignment.

Reported: `import-attribute-dropped`.

**C2-M-041** The `style` of a `<col>` of the first `<colgroup>` is read as CSS declarations: it is split at each `;`, an empty piece is skipped, and each declaration is a property name, a `:` and a value, each without leading and trailing ASCII whitespace, the name compared without ASCII case. A value that ends in `!` and `important`, compared without ASCII case and with optional ASCII whitespace before and after the `!`, is marked important, and the mark is not part of the value. The `width` declaration that applies is the last one marked important, or else the last one. Where its value is `N%`, with N a decimal number greater than 0 and at most 100 (C2-B-212), it gives the column the width N/100 (C2-H-152); any other value gives no width, also where an earlier `width` declaration holds a percentage. The `style` of a `<col>` is no key: one that gives no width, that holds any other declaration, or whose `width` is marked important, is dropped and reported with `import-attribute-dropped`. The first `<caption>` is the table's `caption`, read as blocks; each further one is dropped with its content and reported with `import-element-dropped`. Any other child of `<table>`, of a row group or of a row is dropped and reported with `import-structure-repaired`.

Example 48 (unverified)

::: compare

```html
<table><caption>A</caption><caption>B</caption><tr><td>x</td></tr></table>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"x"}]}]}]}]}],"columns":[{"type":"table_column"}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"A"}]}]}}
]
```

```carve
| x |
^ A
```

:::

The first caption fills the slot, and the second is dropped.

Reported: `import-element-dropped`.

Example 16 (verified)

::: compare

```html
<table>
<caption>Prices</caption>
<thead><tr><th>Item</th><th style="text-align: right;">Cost</th></tr></thead>
<tbody><tr><td>tea</td><td style="text-align: right;">2</td></tr></tbody>
<tfoot><tr><td>all</td><td>2</td></tr></tfoot>
</table>
```

```json
[
  {"type":"table","children":[{"type":"table_head","children":[{"type":"table_row","children":[{"type":"table_cell","header":true,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"Item"}]}]},{"type":"table_cell","header":true,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"Cost"}]}],"align":"right"}]}]},{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"tea"}]}]},{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"2"}]}]}]}]},{"type":"table_foot","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"all"}]}]},{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"2"}]}]}]}]}],"columns":[{"type":"table_column"},{"type":"table_column"}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"Prices"}]}]}}
]
```

```carve
{footer-rows=1}
|= Item |={>} Cost |
| tea | 2 |
| all | 2 |
^ Prices
```

:::

Example 17 (verified)

::: compare

```html
<table><tr><td>a<br>b</td></tr></table>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"},{"type":"hard_break"},{"type":"text","value":"b"}]}]}]}]}],"columns":[{"type":"table_column"}]}
]
```

```carve
| a\ |
+ b |
```

:::

Example 53 (unverified)

::: compare

```html
<table><colgroup><col style="width: 150%;"></colgroup><tr><td>a</td></tr></table>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}]}]}]}],"columns":[{"type":"table_column"}]}
]
```

```carve
| a |
```

:::

A width above 100 percent is no width of C2-B-212.

Reported: `import-attribute-dropped`.

**C2-M-112** The importer reads the option `listTable`, off by default. With it on, a table one of whose cells holds two or more blocks, or one block that is not a paragraph, is imported as the list table that `carve.listTable` reads (C2-B-188), and every other table as this section states. The list table is a `div` with the class `list-table` before the table's classes and with the table's other attributes. It holds a tight bullet list with one item per row, in the order of the groups, and each item holds a bullet list with one item per cell, loose when it has two or more items and one of them holds more than one block. A row that has no cell and no slot a row span covers gives no item: it is dropped and reported with `import-structure-repaired`, and the counts below are taken over the rows that give an item. A cell's item holds the cell's blocks, a `cell_paragraph` as a `paragraph`, and the cell's attributes, with its own `align` and `valign`, not resolved backward (C2-M-040), as the attributes of the same names. A cell whose blocks are one paragraph that holds only the text `<` or `^` is the exception: its item holds that text as a literal-text span (C2-I-018), `` !`<` `` or `` !`^` ``, which `carve.listTable` never reads as a span mark (C2-X-076), and nothing is reported. A cell's item that holds no block after C2-M-069 holds one line comment with an empty value, as a parse of `- %%` gives, and nothing is reported. A slot that a span covers holds an item with the text `<` or `^`, placed as C2-W-145 places the marks; the row span of a cell with both counts above 1 is dropped and reported with `import-structure-repaired`. The div takes, in this order behind the table's attributes, `header-rows` with the number of rows of the `table_head`, `header-cols` with the smallest number of leading header cells, a covered slot counting as its cell, over the other rows, and `footer-rows` with the number of rows of the `table_foot`, each only when it is above 0. A header cell outside those rows and columns takes the attribute `header` with an empty value. A caption that holds one paragraph gives the div its `title`, the inlines of that paragraph. What a list table has no place for is dropped: a row's attributes, a cell's `scope` and `headerIds`, and a column's width, each reported with `import-attribute-dropped`; another caption, reported with `import-element-dropped`; and the boundary between two bodies, reported with `import-structure-repaired`.

## Figures

**C2-M-042** A `<figure>` whose first class is `carve-figure-group` is a `figure_group` whose panels are its `<figure>` children, and whose `<figcaption>` is its caption (C2-H-063, C2-H-064).

**C2-M-043** Any other `<figure>` that holds one block, which C2-A-082 lets carry a caption and which has none yet, and a `<figcaption>` is that block with the caption in its `caption` slot, and with the attributes of the `<figure>` and of the block element as its attributes, merged as consecutive attribute blocks are (C2-A-035), the figure's first: classes add up, and an id, a key, a `lang`, as the language part or as a key, or a `dir` of the block element replaces that of the figure, which is dropped and reported with `import-attribute-dropped` (C2-H-199, C2-A-183). A figure with no `<figcaption>` that holds one block which C2-A-082 lets carry a caption is that block, with the attributes merged in the same way. Only a block image takes a caption (C2-B-197), so in a `<figure>` with a `<figcaption>` whose one block is a paragraph of one image, each line feed in its `alt` is one space, reported with `import-whitespace-normalized`, and the block is an image paragraph. In a `<figure>` with no `<figcaption>` that paragraph keeps its line feeds, and the figure is that block as above. Every other figure is a `figure_group`: one that holds no block or more than one block, one whose block C2-A-082 does not let carry a caption, and one with a `<figcaption>` whose block has a caption already. The blocks C2-A-082 lets carry a caption are an image or math paragraph, a `code_block`, a `block_quote`, a `table` and a `figure_group`, so a figure around one figure group, of Carve's own markup or of this clause, is that group with the attributes merged in, and with the figure's caption where the group has none. C2-M-118 repairs a group that still stands inside another one.

Example 18 (verified)

::: compare

```html
<figure class="wide"><img src="/cat.png" alt="Cat"><figcaption>A cat</figcaption></figure>
```

```json
[
  {"type":"paragraph","role":"image","children":[{"type":"image","src":"/cat.png","alt":"Cat"}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"A cat"}]}]},"attrs":{"classes":["wide"]}}
]
```

```carve
{.wide}
![Cat](/cat.png)
^ A cat
```

:::

Example 19 (verified)

::: compare

```html
<figure><table><tr><td>a</td></tr></table><figcaption>T</figcaption></figure>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}]}]}]}],"columns":[{"type":"table_column"}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"T"}]}]}}
]
```

```carve
| a |
^ T
```

:::

C2-H-199 reads the table with its caption.

Example 43 (verified)

::: compare

```html
<figure><p>x</p><figcaption>y</figcaption></figure>
```

```json
[
  {"type":"figure_group","children":[{"type":"paragraph","children":[{"type":"text","value":"x"}]}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"y"}]}]}}
]
```

```carve
::: figure
x
:::
^ y
```

:::

A plain paragraph carries no caption (C2-A-082), so the figure is a group around it.

Example 55 (unverified)

::: compare

```html
<figure class="wide" id="f"><table class="t" id="t"><tr><td>a</td></tr></table><figcaption>c</figcaption></figure>
```

```json
[
  {"type":"table","children":[{"type":"table_body","children":[{"type":"table_row","children":[{"type":"table_cell","header":false,"children":[{"type":"cell_paragraph","children":[{"type":"text","value":"a"}]}]}]}]}],"columns":[{"type":"table_column"}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"c"}]}]},"attrs":{"id":"t","classes":["wide","t"]}}
]
```

```carve
{#t .wide .t}
| a |
^ c
```

:::

The classes add up, the figure's first, and the table's id replaces the figure's.

Reported: `import-attribute-dropped`.

Example 56 (unverified)

::: compare

```html
<figure class="k"><pre>x</pre></figure><figure><figcaption>c</figcaption></figure>
```

```json
[
  {"type":"code_block","value":"x\n","attrs":{"classes":["k"]}},
  {"type":"figure_group","children":[],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"c"}]}]}}
]
```

````carve
{.k}
```
x
```

::: figure

:::
^ c
````

:::

A code block can carry a caption, so the first figure is that block; the second holds no block and is a group.

Example 57 (unverified)

::: compare

```html
<p class="  ">x</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"x"}]}
]
```

```carve
x
```

:::

A `class` of spaces only leaves no class, and a tree holds no empty `classes`.

Example 66 (unverified)

::: compare

```html
<figure class="wide"><figure class="carve-figure-group"><figure class="carve-figure-panel"><img src="a.png" alt="a"><figcaption>a</figcaption></figure><figcaption>G</figcaption></figure></figure>
```

```json
[
  {"type":"figure_group","children":[{"type":"paragraph","children":[{"type":"image","src":"a.png","alt":"a"}],"role":"image","caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"a"}]}]}}],"attrs":{"classes":["wide"]},"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"G"}]}]}}
]
```

```carve
{.wide}
::: figure
![a](a.png)
^ a
:::
^ G
```

:::

The outer figure holds one block, Carve's own figure group, which has no caption yet, so the figure is that group: its class comes first and its caption fills the group's slot.

**C2-M-118** Figure groups do not nest in source (C2-B-127). A `figure_group` that C2-M-042 and C2-M-043 place anywhere inside another `figure_group`, also in a quote, a list item or any other container of its body, is repaired into what source reads for that nesting: a `div` whose classes are `figure` and then the group's classes, with the group's other attributes, that holds the group's children unchanged and then the blocks of its caption. The caption's own attributes are dropped with it. Each repaired group is reported with one `import-structure-repaired` entry at its `<figure>`. This covers a `carve-figure-group` inside another one, a panel that C2-M-043 reads as a group, and a figure that holds a figure group beside another block. A figure group inside no other figure group is not changed.

Example 67 (unverified)

::: compare

```html
<figure><figure><p>x</p><figcaption>y</figcaption></figure><figcaption>z</figcaption></figure>
```

```json
[
  {"type":"figure_group","children":[{"type":"div","children":[{"type":"paragraph","children":[{"type":"text","value":"x"}]},{"type":"paragraph","children":[{"type":"text","value":"y"}]}],"attrs":{"classes":["figure"]}}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"z"}]}]}}
]
```

```carve
:::: figure
{.figure}
:::
x

y
:::
::::
^ z
```

:::

The inner figure holds a plain paragraph, so it is a group (C2-M-043); the outer figure holds that group and has a caption while the group has one too, so it is a group as well. The inner group becomes a div with the class `figure`, and its caption `y` becomes the div's last paragraph.

Reported: `import-structure-repaired`.

Example 68 (unverified)

::: compare

```html
<figure class="wp-block-gallery"><figure class="wp-block-image"><a href="a.jpg"><img src="a.jpg" alt="a"></a></figure><figure class="wp-block-image"><img src="b.jpg" alt="b"><figcaption>B</figcaption></figure><figcaption>Gallery</figcaption></figure>
```

```json
[
  {"type":"figure_group","children":[{"type":"div","children":[{"type":"paragraph","children":[{"type":"link","href":"a.jpg","children":[{"type":"image","src":"a.jpg","alt":"a"}]}]}],"attrs":{"classes":["figure","wp-block-image"]}},{"type":"paragraph","children":[{"type":"image","src":"b.jpg","alt":"b"}],"role":"image","attrs":{"classes":["wp-block-image"]},"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"B"}]}]}}],"attrs":{"classes":["wp-block-gallery"]},"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"Gallery"}]}]}}
]
```

```carve
{.wp-block-gallery}
:::: figure
{.figure .wp-block-image}
:::
[![a](a.jpg)](a.jpg)
:::

{.wp-block-image}
![b](b.jpg)
^ B
::::
^ Gallery
```

:::

A linked image is no image paragraph and carries no caption (C2-A-082), so the first inner figure is a group and the gallery holds two blocks. The nested group becomes a div with the class `figure` before its own class; the import writes source instead of refusing it.

Reported: `import-structure-repaired`.

Example 69 (unverified)

::: compare

```html
<figure class="carve-figure-group"><figure class="carve-figure-group"><figure class="carve-figure-panel"><img src="a.png" alt="a"><figcaption>a</figcaption></figure><figcaption>inner</figcaption></figure><figcaption>outer</figcaption></figure>
```

```json
[
  {"type":"figure_group","children":[{"type":"div","children":[{"type":"paragraph","children":[{"type":"image","src":"a.png","alt":"a"}],"role":"image","caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"a"}]}]}},{"type":"paragraph","children":[{"type":"text","value":"inner"}]}],"attrs":{"classes":["figure"]}}],"caption":{"type":"caption","children":[{"type":"paragraph","children":[{"type":"text","value":"outer"}]}]}}
]
```

```carve
:::: figure
{.figure}
:::
![a](a.png)
^ a

inner
:::
::::
^ outer
```

:::

Carve's own group markup nested in itself repairs in the same way: the inner panel keeps its caption, and the inner group's caption follows it as a paragraph.

Reported: `import-structure-repaired`.

## Conventions

**C2-M-035** These elements and classes are read as the Carve node a render writes them for. A class that a convention reads is not kept in `attrs.classes`.

| Convention | Element | Test | Node |
|---|---|---|---|
| admonition | `aside` | first class `admonition`, second class a kind of C2-H-154 | admonition; an `aria-label` or `aria-labelledby` the renderer derives is not kept (C2-M-101), any other is |
| admonition-title | `p` | class exactly `admonition-title`, first block of a div, an admonition or a footnote section (C2-M-061) | its title |
| critic-comment | `span` | first class `critic-comment` | critic_comment |
| directive | `div` | first class a directive kind: `bibliography`, `footnotes`, `glossary`, `index`, `references`, `toc` | directive (C2-H-195 row 8) |
| div-label | `p` | class exactly `div-label`, after the title | groupLabel |
| ext | `span` | first class `ext-NAME`, where NAME is an inline extension name (C2-I-094) | inline_extension NAME (C2-H-195 row 9) |
| ext | `div` | first class `ext-NAME`, where NAME is an inline extension name (C2-I-094), and only inline content | leaf_extension NAME (C2-H-218) |
| figure-group | `figure` | first class `carve-figure-group` | figure_group |
| math | `span` | classes `math inline` or `math display`, text between `\(` and `\)` or `\[` and `\]` | math |
| mention | `span` | first class `mention`, one `strong` child whose text starts with the sigil | mention |
| tag | `span` | first class `tag`, one `strong` child whose text starts with `#` | tag |

Example 20 (verified)

::: compare

```html
<aside class="admonition warning" aria-label="Warning"><p class="admonition-title">Careful</p><p>Hot.</p></aside>
```

```json
[
  {"type":"admonition","kind":"warning","title":[{"type":"text","value":"Careful"}],"children":[{"type":"paragraph","children":[{"type":"text","value":"Hot."}]}]}
]
```

```carve
::: warning "Careful"
Hot.
:::
```

:::

Example 21 (verified)

::: compare

```html
<p><span class="ext-x">e</span> <span class="mention"><strong>@ann</strong></span> <span class="critic-comment">c</span></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"inline_extension","name":"x","children":[{"type":"text","value":"e"}]},{"type":"text","value":" "},{"type":"mention","target":"ann","kind":"user"},{"type":"text","value":" "},{"type":"critic_comment","value":"c"}]}
]
```

```carve
:x[e] @ann {#c#}
```

:::

Example 22 (verified)

::: compare

```html
<div class="toc">x</div>
```

```json
[
  {"type":"directive","kind":"toc","children":[{"type":"paragraph","children":[{"type":"text","value":"x"}]}]}
]
```

```carve
::: toc
x
:::
```

:::

Example 52 (unverified)

::: compare

```html
<p><span class="ext-1">x</span></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"span","children":[{"type":"text","value":"x"}],"attrs":{"classes":["ext-1"]}}]}
]
```

```carve
[x]{.ext-1}
```

:::

`1` is no inline extension name, so the class is an ordinary class.

**C2-M-113** A ranged comment is read as a point comment. A `span` whose first class is `comment-start`, as Pandoc writes a word processor comment, is a `critic_comment` at its place whose value is its text, with the markup inside dropped. Its `data-author` is the key `author` and its `data-date` the key `datetime` (C2-H-210), the class `comment-start` and `data-comment-id` are not kept, and its other attributes are the comment's attributes. The first later `span` whose first class is `comment-end` and whose `data-comment-id` is the same is dropped, and the inlines between the two stay where they stand. Those inlines are the range the comment covers, and a `critic_comment` is a point (C2-I-063), so the range is lost: the comment is reported with one `import-structure-repaired` entry at its `comment-start` (C2-M-082). Where no inline stands between the two, or no `comment-end` follows, no range is lost and nothing is reported. A `comment-start` with no text gives no comment, since a comment holds at least one character: it and its `comment-end` are dropped and reported with one `import-element-dropped` entry at the `comment-start`. A `comment-end` that ends no comment is an ordinary span.

## Inline elements

**C2-M-044** The inline elements with a Carve counterpart map as `elements` gives: `<em>` and `<i>` to `emphasis`, `<strong>` and `<b>` to `strong`, `<s>` and `<strike>` to `strike`, `<del>` to `delete`, `<ins>` to `insert`, `<mark>` to `highlight`, `<u>` to `underline`, `<sub>` to `subscript`, `<sup>` to `superscript`, and `<span>` to `span`. Each takes its attributes. The revision keys of C2-H-210 read back: `data-author` on `<ins>` and `<del>` is the key `author`, and `data-author` and `data-datetime` on an editorial comment span (C2-M-035) are `author` and `datetime`. `datetime` and `cite` on `<ins>` and `<del>` are kept as written.

**C2-M-045** `<code>` is a `code` node whose value is its text, with each `<br>` in it as one space (C2-M-022) and the other markup inside dropped. The space for a `<br>` is not reported.

**C2-M-046** `<br>` is a `hard_break`. That holds in inline content only: in `<pre>` a `<br>` is a line feed (C2-M-030), and in a code span it is a space (C2-M-022). `<wbr>` is dropped and reported with `import-element-dropped`: it marks a place where a line may break and renders nothing.

**C2-M-047** `<kbd>` is a `span` with the key `kbd` and an empty value, and `<time>` a span with the key `time` and the value of `datetime`, or an empty value when it has none (C2-H-075). `<abbr>` is an `abbreviation` when an abbreviation template (C2-H-187) defines its text with its `title` as the expansion and it holds no element; otherwise it is a span with the key `abbr` and the value of `title`, or an empty value when it has none. An authored attribute of the span's element with the name of that key, as `abbr` on `<abbr>`, is the key in upper case, `ABBR`, `KBD` or `TIME`, with its value, at its place among the other keys and not reported: a span keeps that spelling apart from the key the element gives (C2-A-035), and a render writes it as an attribute that reads back the same way (C2-H-075).

Example 46 (verified)

::: compare

```html
<p><time>today</time> <abbr>HTML</abbr></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"span","children":[{"type":"text","value":"today"}],"attrs":{"keyValues":[["time",""]]}},{"type":"text","value":" "},{"type":"span","children":[{"type":"text","value":"HTML"}],"attrs":{"keyValues":[["abbr",""]]}}]}
]
```

```carve
[today]{time} [HTML]{abbr}
```

:::

With no `datetime` and no `title`, each key has an empty value.

**C2-M-048** `<ruby>` is a `ruby` node: each `<rt>` closes a pair whose base is the content before it, and `<rb>` gives its content. `<rp>` is dropped without a report, since every render writes the parentheses again. A base with no `<rt>` after it is text, reported with `import-structure-repaired`.

**C2-M-049** `<math>` is a `math` node when it holds a TeX source: the text of an `<annotation>` whose `encoding` is `application/x-tex`, `text/x-tex` or `LaTeX`, or else its `alttext`. `display="block"` makes it display math. A `<math>` with no TeX source is its text, reported with `import-element-mapped`.

Example 23 (verified)

::: compare

```html
<p>A <em>b</em> and <strong>c</strong>.</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"A "},{"type":"emphasis","children":[{"type":"text","value":"b"}]},{"type":"text","value":" and "},{"type":"strong","children":[{"type":"text","value":"c"}]},{"type":"text","value":"."}]}
]
```

```carve
A /b/ and *c*.
```

:::

Example 24 (verified)

::: compare

```html
<p>H<sub>2</sub>O, x<sup>2</sup>, <mark>m</mark>, <del>d</del>, <ins>i</ins>, <kbd>Ctrl</kbd>, <abbr title="HyperText">HTML</abbr>, <time datetime="2026-11-16">today</time></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"H"},{"type":"subscript","children":[{"type":"text","value":"2"}]},{"type":"text","value":"O, x"},{"type":"superscript","children":[{"type":"text","value":"2"}]},{"type":"text","value":", "},{"type":"highlight","children":[{"type":"text","value":"m"}]},{"type":"text","value":", "},{"type":"delete","children":[{"type":"text","value":"d"}]},{"type":"text","value":", "},{"type":"insert","children":[{"type":"text","value":"i"}]},{"type":"text","value":", "},{"type":"span","children":[{"type":"text","value":"Ctrl"}],"attrs":{"keyValues":[["kbd",""]]}},{"type":"text","value":", "},{"type":"span","children":[{"type":"text","value":"HTML"}],"attrs":{"keyValues":[["abbr","HyperText"]]}},{"type":"text","value":", "},{"type":"span","children":[{"type":"text","value":"today"}],"attrs":{"keyValues":[["time","2026-11-16"]]}}]}
]
```

```carve
H{,2,}O, x{^2^}, {=m=}, {-d-}, {+i+}, [Ctrl]{kbd}, [HTML]{abbr=HyperText}, [today]{time=2026-11-16}
```

:::

Example 25 (verified)

::: compare

```html
<p><math display="block"><semantics><mi>x</mi><annotation encoding="application/x-tex">x^2</annotation></semantics></math></p>
<p><span class="math inline">\(y\)</span></p>
```

```json
[
  {"type":"paragraph","role":"math","children":[{"type":"math","display":true,"value":"x^2"}]},
  {"type":"paragraph","children":[{"type":"math","display":false,"value":"y"}]}
]
```

```carve
$$`x^2`

$`y`
```

:::

## Links and images

**C2-M-050** `<a>` with an `href` is a `link` whose `href` is the value and whose `tooltip` is its `title`. `<a>` without an `href` is its content, in a `span` when it has attributes. `<img>` is an `image` with `src`, `alt` and `tooltip` from `title`; an `alt` attribute with the empty value makes it decorative, `decorative: true` and no `alt`, and an `<img>` with no `alt` attribute has neither field, its alt text unknown (C2-A-115); an `<img>` with no `src` attribute is an `image` with no `src` field, and keeps its `alt`, its `tooltip` from `title` and its other attributes, so the importer reports nothing and the writer reports the shape (C2-W-011); a `longdesc` is its long description, a paragraph with one link to that URL. Whitespace (C2-I-067) at the start and the end of the `href` or the `src` is removed, and any other whitespace character in it is percent-encoded, since a destination holds none; a no-break space stays. Each line break in the `title` is one space in the `tooltip`, since a link tail stands on one line (C2-I-069), and is reported with `import-whitespace-normalized`. In the `alt`, the spaces and tabs at a line edge are removed as C2-M-117 removes them in a math value, and a run of line feeds is one line feed, since a paragraph holds no blank line; this is reported with `import-whitespace-normalized`. An element whose reference finds a heading (C2-H-198) keeps the `href` as it stands, with the whitespace of the heading's id.

**C2-M-051** A destination is tested with the default deny list of C2-H-159 and C2-H-160. A link whose `href` fails is its content, in a span when it has attributes, and an image whose `src` fails is its alternative text, in a span when it has attributes. A `longdesc` that fails is dropped. Each failure is reported with `import-destination-denied`. The importer applies no other URL policy: a renderer applies its own policy to the tree it is given (C2-H-189).

Example 26 (verified)

::: compare

```html
<p><a href="/u" title="T">ok</a> <a href="javascript:alert(1)">bad</a> <a>plain</a></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"link","children":[{"type":"text","value":"ok"}],"href":"/u","tooltip":"T"},{"type":"text","value":" bad plain"}]}
]
```

```carve
[ok](/u "T") bad plain
```

:::

Example 27 (verified)

::: compare

```html
<p><img src="/a.png" alt="A"></p>
<p>Inline <img src="/i.png" alt="I" width="10"> and <img src="javascript:x" alt="gone"></p>
```

```json
[
  {"type":"paragraph","role":"image","children":[{"type":"image","src":"/a.png","alt":"A"}]},
  {"type":"paragraph","children":[{"type":"text","value":"Inline "},{"type":"image","src":"/i.png","alt":"I","attrs":{"keyValues":[["width","10"]]}},{"type":"text","value":" and gone"}]}
]
```

```carve
![A](/a.png)

Inline ![I](/i.png){width=10} and gone
```

:::

## Attributes

**C2-M-052** Each attribute of an element is read by the row of `attributes` that matches its name: a row whose match is `name`, `prefix` or `reserved`, and only when none does, the row `*`. Where the row says `key`, the attribute is a key of `attrs` with its name and its value as they stand, in the order the parser gives, except the attribute that C2-M-047 spells in upper case. A `lang` whose value is no language tag by C2-I-030, such as `en_US`, is a key as well, since the language part cannot hold it (C2-A-037). An attribute block and a code fence opener stand on one line (C2-I-028, C2-B-117), so each line break in the value of a key, an id or the title of a `<pre>` (C2-M-030) is one space, and each such value is reported once with `import-whitespace-normalized`.

**C2-M-053** The attributes that a clause of this document reads for an element, such as `href` on `<a>` or `start` on `<ol>`, are fields of its node and are not kept as keys. A `class` that a convention reads is not kept (C2-M-035).

**C2-M-054** A name that is no key by C2-I-030, such as `x:y` or `data-ü`, has no spelling in an attribute block. The attribute is dropped and reported with `import-attribute-dropped`.

**C2-M-055** A `style` is a key with its value as written, except the exact declarations of C2-M-075, the `style` of a table cell, whose alignment declarations C2-M-040 takes out, and the `style` of a `<col>`, whose declarations C2-M-041 reads. With the import option `adapter` set to `word` or `google-docs`, the declarations that C2-M-102 and C2-M-122 take out are not kept either. C2-M-102 states how the clipboard cleanup writes those that stay. No other `style` is parsed, and no other tree fact is taken from it. The renderer tests it when it writes it (C2-H-162).

Example 28 (verified)

::: compare

```html
<p id="p1" class="lead note" lang="de" data-id="7" style="color: red" onclick="go()">Text</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"Text"}],"lang":"de","attrs":{"id":"p1","classes":["lead","note"],"keyValues":[["data-id","7"],["style","color: red"]]}}
]
```

```carve
{#p1 .lead .note :de data-id=7 style="color: red"}
Text
```

:::

`onclick` is dropped and reported (C2-H-161).

Example 29 (verified)

::: compare

```html
<p><span x:y="1" data-k="2">t</span></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"span","children":[{"type":"text","value":"t"}],"attrs":{"keyValues":[["data-k","2"]]}}]}
]
```

```carve
[t]{data-k=2}
```

:::

## Elements without a counterpart

**C2-M-056** Every element is read by its row of `elements`. An element with no row is read by the row `*`: an inline `span`. The treatment of a row is one of these:

- `map`: the element is the node its clauses name.
- `div`: the element is a `div` with its attributes and its children read as blocks.
- `span`: the element is a `span` with its attributes and its children read as inline content.
- `unwrap`: the element gives no node, and its children are read in its place.
- `raw`: the element is raw HTML (C2-M-065) when the import option `rawHtml` is on, and gives nothing when it is off (C2-M-066).
- `drop`: the element and its content give nothing.

**C2-M-057** Every treatment but `map` and `unwrap` is reported: `div` and `span` with `import-element-mapped`, `drop` with `import-element-dropped`, and `raw` as C2-M-066 states. `unwrap` is reported with `import-element-mapped` unless the row says otherwise. The choice is fixed by the row; an importer does not choose another treatment.

**C2-M-058** An element whose counterpart needs a parent element and that stands outside it, such as an `<li>` outside a list or a `<figcaption>` outside a `<figure>`, is read with the treatment `unwrap`: its children are read in its place. These are `li`, `dt`, `dd`, `caption`, `figcaption`, `summary` and `legend`. The HTML parser already drops table parts outside a table.

**C2-M-059** `<details>` is a `div`. Its first `<summary>` child is a paragraph of the summary's inline content, the first block of the div.

**C2-M-060** An `<aside>` that is no admonition of the table "Conventions" is a `div`, as is every row with the treatment `div`.

Example 30 (verified)

::: compare

```html
<details><summary>More</summary><p>Body</p></details>
```

```json
[
  {"type":"div","children":[{"type":"paragraph","children":[{"type":"text","value":"More"}]},{"type":"paragraph","children":[{"type":"text","value":"Body"}]}]}
]
```

```carve
:::
More

Body
:::
```

:::

Example 31 (verified)

::: compare

```html
<header class="top"><h1>Site</h1></header>
```

```json
[
  {"type":"div","children":[{"type":"heading","level":1,"children":[{"type":"text","value":"Site"}]}],"attrs":{"classes":["top"]}}
]
```

```carve
::: top
= Site
:::
```

:::

Example 32 (verified)

::: compare

```html
<p>A <small>fine</small> <cite>print</cite> <my-tag>x</my-tag></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"A "},{"type":"span","children":[{"type":"text","value":"fine"}]},{"type":"text","value":" "},{"type":"span","children":[{"type":"text","value":"print"}]},{"type":"text","value":" "},{"type":"span","children":[{"type":"text","value":"x"}]}]}
]
```

```carve
A [fine]{} [print]{} [x]{}
```

:::

## Footnotes

**C2-M-061** A `<section>` with `role="doc-endnotes"`, or whose classes include `footnotes`, is a footnote section. Each `<li>` of its first `<ol>` that has an `id` is a `footnote` whose blocks are those of the item. The key is the value of `data-carve-footnote-label` where C2-H-186 reads it; otherwise the `id` without a leading `user-content-fn-`, `fn-` or `fn`. An item with no `id`, or whose key would be empty, is dropped and reported with `import-structure-repaired`. A heading element among the children of the section before that `<ol>`, the label other renderers write for their notes, gives no node and is dropped without a report.

**C2-M-062** An `<a>` with `role="doc-noteref"` or the attribute `data-footnote-ref` is a `footnote_ref` whose key is that of the note its `href` names, or else its fragment without the prefixes of C2-M-061. When its `href` names no note and has no fragment, or a fragment that is empty once the prefixes are cut, it is no note reference: it is read as any `<a>` (C2-M-050), a link that keeps `role` or `data-footnote-ref` as a key. A `<sup>` whose only content is such an `<a>`, or whose first class is `footnote-ref` and which holds one, is that reference alone. The `id` a render generates on a reference (C2-H-088) is not kept.

**C2-M-063** A backlink of a note, an `<a>` with `role="doc-backlink"`, with the attribute `data-footnote-backref` or with the class `footnote-backref`, is dropped without a report, with the spaces before it. A paragraph that held only backlinks is dropped. A note that then holds no block, as one whose only content is its backlink, holds one paragraph whose only child is a braced comment with an empty value, as a parse of `[^1]: {%%}` gives, and nothing is reported: a footnote body is never empty (C2-B-082, C2-W-057). The comment renders nothing, so the note renders as before and its reference stays resolved.

**C2-M-064** The footnote definitions stand after the blocks of the document and after the rebuilt link definitions (C2-H-194), in the order of the notes. A footnote section with a title or a label, or with blocks after it, gives a `footnotes` directive at its place (C2-H-158). Its title and its label are the `admonition-title` and `div-label` paragraphs of C2-M-035 among its children before its first `<ol>`; the generated `id` of the title and the `aria-labelledby` of the section are not kept.

Example 33 (verified)

::: compare

```html
<p>x<sup><a href="#fn-1" id="fnref-1" data-footnote-ref>1</a></sup></p>
<section class="footnotes"><ol><li id="fn-1"><p>Note <a href="#fnref-1" data-footnote-backref class="footnote-backref">↩</a></p></li></ol></section>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"x"},{"type":"footnote_ref","key":"1","namespace":"footnote"}]},
  {"type":"footnote","key":"1","namespace":"footnote","children":[{"type":"paragraph","children":[{"type":"text","value":"Note"}]}]}
]
```

```carve
x[^1]

[^1]: Note
```

:::

Example 59 (unverified)

::: compare

```html
<p><a href="/u" role="doc-noteref">x</a> and <a href="#fn" role="doc-noteref">y</a></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"link","href":"/u","children":[{"type":"text","value":"x"}],"attrs":{"keyValues":[["role","doc-noteref"]]}},{"type":"text","value":" and "},{"type":"link","href":"#fn","children":[{"type":"text","value":"y"}],"attrs":{"keyValues":[["role","doc-noteref"]]}}]}
]
```

```carve
[x](/u){role=doc-noteref} and [y](#fn){role=doc-noteref}
```

:::

The first `href` names no note and has no fragment, and the fragment of the second is empty once `fn` is cut, so both are links (C2-M-062).

## Raw content

**C2-M-065** With the import option `rawHtml` on, a comment is a `raw_inline` with the format `html` in inline content and a `raw_block` with the format `html` among blocks. An element of the treatment `raw` is the same, with its outer HTML as serialized by the HTML Standard as the value. A raw block value ends with a line feed (C2-A-045, C2-A-048).

Example 45 (verified, import option `rawHtml` on)

::: compare

```html
<div><!--x--><p>y</p>a<!--z--></div>
```

```json
[
  {"type":"div","children":[{"type":"raw_block","format":"html","value":"<!--x-->\n"},{"type":"paragraph","children":[{"type":"text","value":"y"}]},{"type":"paragraph","children":[{"type":"text","value":"a"},{"type":"raw_inline","format":"html","value":"<!--z-->"}]}]}
]
```

````carve
:::
```=html
<!--x-->
```

y

a`<!--z-->`{=html}
:::
````

:::

The first comment has no inline content beside it before the block element, so it is a raw block; the second stands in the run of `a` and is a raw span of that paragraph.

**C2-M-066** The importer reads the option `rawHtml` of C2-H-137, whose default is off. With it off, every comment, every element of the treatment `raw` and every `data-carve-raw` span (C2-H-186) is dropped with its content and attributes, and each is reported with one `import-element-dropped` entry whose `foreignType` is its tag name or `#comment` (C2-M-081). Such an import loses every comment, every script and style, every embedded object, media element, canvas, image map and form control of `elements`, every `<svg>`, `<noscript>` and `<template>` that is no accepted carrier template (C2-H-187, C2-H-217, C2-H-227), and every `<input>` that is no task box. The tree then holds no raw node, so neither the written source nor a later render with any setting carries raw content of the input. With the option on, the raw nodes of C2-M-065 are kept and are not reported, since each holds its element whole. Whether raw HTML then reaches the output is decided where the tree is rendered: with `rawHtml` off, which is the default, a raw block renders as a code block and a raw span as its escaped text (C2-H-050, C2-H-051), and the profile `article` refuses both (C2-H-129). Raw content in the tree is data and not a grant (C2-H-189).

**C2-M-067** A reserved name of C2-H-115 is removed from an element before the element is serialized as raw content, as C2-H-186 requires.

Example 34 (verified, import option `rawHtml` on)

::: compare

```html
<!-- note --><p>a<!-- inline -->b</p><script>run()</script>
```

```json
[
  {"type":"raw_block","format":"html","value":"<!-- note -->\n"},
  {"type":"paragraph","children":[{"type":"text","value":"a"},{"type":"raw_inline","format":"html","value":"<!-- inline -->"},{"type":"text","value":"b"}]},
  {"type":"raw_block","format":"html","value":"<script>run()</script>\n"}
]
```

````carve
```=html
<!-- note -->
```

a`<!-- inline -->`{=html}b

```=html
<script>run()</script>
```
````

:::

Example 35 (verified, import option `rawHtml` on)

::: compare

```html
<p>Video: <iframe src="/v"></iframe></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"Video: "},{"type":"raw_inline","format":"html","value":"<iframe src=\"/v\"></iframe>"}]}
]
```

```carve
Video: `<iframe src="/v"></iframe>`{=html}
```

:::

Example 41 (verified)

::: compare

```html
<!-- note --><p>a<!-- inline -->b</p><script>run()</script>
<p>Video: <iframe src="/v"></iframe></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"ab"}]},
  {"type":"paragraph","children":[{"type":"text","value":"Video:"}]}
]
```

```carve
ab

Video:
```

:::

The input of Examples 34 and 35 with `rawHtml` off, the default. The two comments, the script and the iframe give four `import-element-dropped` entries. The text around the inline comment is joined (C2-M-015), and the space before the iframe is removed at the end of its paragraph (C2-M-018) and reported with `import-whitespace-normalized`.

Reported: `import-element-dropped`, `import-whitespace-normalized`.

Example 42 (verified)

::: compare

```html
<p>a<span data-carve-raw="html">&lt;script&gt;x()&lt;/script&gt;</span>b</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"ab"}]}
]
```

```carve
ab
```

:::

With `rawHtml` off, the default, the raw span that a render with `roundtrip` wrote is dropped and gives one `import-element-dropped` entry whose `foreignType` is `span`. The text around it is joined (C2-M-015).

Reported: `import-element-dropped`.

## Normalization

**C2-M-068** The importer returns a tree that the 0.2 reader accepts and that the writer can spell wherever the HTML holds a fact Carve can hold. C2-M-069 to C2-M-074 state how.

**C2-M-069** A `paragraph`, `heading` or `definition_term` with no content after the rules of this document is dropped. So is an inline node that needs content and has none (C2-W-116), except a `span` with attributes, which Carve spells as `[]{...}`, or a `link` with `href`, which Carve spells as `[](URL)` even with no content. A drop that loses an attribute is reported with `import-structure-repaired`; one that loses nothing is not reported.

**C2-M-116** A `list_item` or `definition_description` that holds no block after the rules of this document, as when C2-M-069 or C2-M-070 drops every block it held, holds one line comment with an empty value, as a parse of `- %%` or `: %%` gives (C2-A-186, C2-W-057), and nothing is reported. The comment renders nothing, so the item is still an empty `<li>` and the description an empty `<dd>`.

**C2-M-070** A `list` with no item and a `definition_list` with no entry are dropped and reported with `import-structure-repaired`.

**C2-M-071** The HTML parser never puts an `<a>` inside an `<a>` (C2-M-003), so the tree holds no link inside a link.

**C2-M-072** Ids are kept as written, also when two elements carry the same id. The tree then holds a duplicate id, which the reader reports with `duplicate-id` (C2-A-039); the importer adds no report and changes no id.

**C2-M-074** A tree that holds a fact the writer has no spelling for in that place, such as blocks in a table cell, a row span the source cannot express or a `dir`, is returned as it stands. The writer reports it with `field-unspellable` or `structure-unspellable` (C2-W-117), in the same record.

**C2-M-121** The importer reads `alignmentClasses`, an optional map from `left`, `center` and `right` to one class name each. Its default is empty. A key outside those three or a value that is not one class name under C2-I-030 is refused with an option error before import. On a `<p>`, `<div>` or heading, when the map has the effective text alignment, the importer appends its class to the element’s existing classes and does not keep the alignment as an `align` key or a `style` key. When the `style` holds any `text-align` declaration, its effective value is the last one marked important, or else the last one, read as C2-M-041 reads declarations; an unsupported or unmapped effective value makes no class, and the attributes follow C2-M-075 and C2-M-055 unchanged. Only where `style` holds no `text-align` declaration does an `align` attribute of value `left`, `center` or `right` choose the alignment to map. When the effective value is mapped, all `text-align` declarations are removed from `style`, the other declarations remain in their order, and any `align` attribute beside a mapped style is dropped and reported as C2-M-075 reports it. The class is appended even when the element already has that class. On a table cell, C2-M-040 still gives the structural alignment; the map does not replace it. The option changes no render, parse or other import format.

**C2-M-075** On a `<p>`, a `<div>` and a heading element, a `style` that is exactly `text-align: VALUE;`, as a render writes it, with a VALUE that C2-H-015 reads as `left`, `right` or `center`, is the key `align` with the value C2-H-015 reads. An `align` attribute of the same element is then dropped, since the declaration wins in a browser, and reported with `import-attribute-dropped`.

Example 51 (unverified)

::: compare

```html
<p align="right" style="text-align: left;">x</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"x"}],"attrs":{"keyValues":[["align","left"]]}}
]
```

```carve
{align=left}
x
```

:::

The declaration wins, as it does in a browser.

Reported: `import-attribute-dropped`.

Example 36 (verified)

::: compare

```html
<p></p><p><b></b>x<span id="a"></span></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"x"},{"type":"span","children":[],"attrs":{"id":"a"}}]}
]
```

```carve
x[]{#a}
```

:::

Example 37 (verified)

::: compare

```html
<p><a href="/x">a <a href="/y">b</a></a></p>
```

```json
[
  {"type":"paragraph","children":[{"type":"link","children":[{"type":"text","value":"a "}],"href":"/x"},{"type":"link","children":[{"type":"text","value":"b"}],"href":"/y"}]}
]
```

```carve
[a ](/x)[b](/y)
```

:::

Example 38 (verified)

::: compare

```html
<h2 id="a">A</h2><h2 id="a">B</h2>
```

```json
[
  {"type":"heading","level":2,"children":[{"type":"text","value":"A"}],"attrs":{"id":"a"}},
  {"type":"heading","level":2,"children":[{"type":"text","value":"B"}],"attrs":{"id":"a"}}
]
```

```carve
{#a}
== A

{#a}
== B
```

:::

Example 39 (verified)

::: compare

```html
<p>a<wbr>b</p>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"ab"}]}
]
```

```carve
ab
```

:::

## Diagnostics

**C2-M-080** An importer reports into the diagnostics record of C2-A-172. Every entry has a code, a severity, a position, a message and a channel (C2-A-173). The codes of the importer are in the render-loss channel, as those of the writer are (C2-W-104), and a code keeps that channel in every tool.

**C2-M-081** The position of an importer entry is a range in UTF-8 bytes of the HTML input: the start and the end of the element, attribute owner or text node the entry is about, as the HTML parser locates them. An element the HTML parser inserts without a tag of its own starts at the token that caused its insertion and ends where that element ends. An entry may also carry the path of the node it produced in the imported tree. The entry names that node in the field `foreignType` (C2-A-173): its lower-case tag name, or `#comment`, `#text` or `#doctype`.

**C2-M-082** Every fact of the input that the tree does not hold, and every change of a fact, is reported, except where a clause says the drop is not reported. The importer reports what it changed; the writer reports what it cannot spell (C2-M-074). `strictLosses` makes every render-loss entry an error (C2-H-130), the importer's included.

**C2-M-083** The codes are the rows of `codes` in `data/import-html.json`, with their severity and what each reports.

## The guarantee

**C2-M-090** For Carve HTML rendered with `roundtrip`, C2-H-188 to C2-H-196 state what survives. Both guarantees assume an import with the option `adapter` set to neither `word` nor `google-docs`, whose passes change the parsed tree (C2-M-102), and with the option `rawHtml` on; with it off, the comments and the elements of the treatment `raw` that the render passed through and the raw spans it wrote with `data-carve-raw` are also lost (C2-M-066).

**C2-M-091** For Carve HTML rendered without `roundtrip` and not changed afterwards, an import without the passes of the adapters `word` and `google-docs` (C2-M-090) gives back the parsed tree of the source, except for these losses: the losses of a render with `roundtrip` (C2-H-119, C2-H-193, C2-H-194, C2-H-195), the facts that the render itself does not write (comments, smart punctuation as glyphs, unresolved references, includes, denied destinations, filtered attributes and the other render losses of `html.md`), every fact a carrier of C2-H-186 sets, and, with the import option `rawHtml` off, what C2-M-066 drops. Without the carrier, each element reads as it stands; the rows of `losses` in `data/import-html.json` say what comes back:

| Carrier | Comes back as |
|---|---|
| `data-carve-abbreviations` | each `<abbr>` is a span with the key `abbr`; the definitions are gone |
| `data-carve-autolink` | a link whose text is its target |
| `data-carve-caption-number` | the number as text in the caption |
| `data-carve-div` | nothing: a plain div reads as a div |
| `data-carve-explicit-id` | nothing: every id reads as authored |
| `data-carve-footnote-label` | the key from the note id, the footnote number |
| `data-carve-frontmatter` | the frontmatter and later metadata blocks are gone |
| `data-carve-generated-id` | the generated id as an authored `attrs.id` |
| `data-carve-inline-footnote` | a footnote reference and a footnote definition |
| `data-carve-label` | no `groupLabel` on the code block |
| `data-carve-line-block` | a div with class `line-block` of paragraphs with hard breaks |
| `data-carve-loose` | spacing by C2-M-033: a loose list reads as tight if no item begins with an attribute-free `<p>` and no item holds more than one block that is no list |
| `data-carve-raw` | the payload as text |
| `data-carve-ref` | an inline link or image with its `href`, `src` and `title`; no definition is rebuilt |
| `data-carve-ref-attrs` | as `data-carve-ref`: the attributes the definition merged stand on each link or image |
| `data-carve-ref-collapsed` | as `data-carve-ref` |
| `data-carve-ref-shortcut` | as `data-carve-ref` |
| `data-carve-snippet` | the copied content as ordinary content in place of each use |
| `data-carve-snippet-mark` | as `data-carve-snippet`: each copy keeps its own note mark |
| `data-carve-snippet-scope` | nothing |
| `data-carve-snippets` | nothing: the snippet definitions are gone |
| `data-carve-source-level` | a heading at its shifted level |
| `data-carve-src` | nothing |
| `data-carve-tight` | spacing by C2-M-033: a tight list with more than one item reads as loose if an item holds more than one block that is no list, or begins with an attribute-free `<p>` that C2-H-018 keeps |
| `data-carve-xref` | a link to `#ID` whose text is the generated text |
| `data-marker` | the bullet `-` |

**C2-M-092** The list of C2-M-091 is complete as far as known. A tree fact that it does not name is expected to survive a render without `roundtrip` and an import. A round trip that loses another fact is a defect of this specification or of the engine.

**C2-M-093** Evidence, measured on the 434 examples of the specification that the harness of the reference importer reads (`import/scripts/roundtrip.ts`, `carve-js` commit `cd8e431b`), whose importer keeps raw content as the option `rawHtml` on does. With `roundtrip`: 320 trees are equal as they stand and 431 after the losses the harness applies. Without `roundtrip`: 250 are equal as they stand and 337 after the same losses. Of the other 97, 94 differ only in facts of the table above, so 431 are equal after the losses of C2-M-091; this count attributes each remaining difference of the harness to a carrier and is not a mode of the harness. The remaining three are the same three in both runs, and their only differences are C2-H-195 row 7 and the declared head count, which was then the tree field `table_body.headRows` and is now a sidecar fact (C2-A-088); the harness applies neither. With those two all 434 come back equal after the listed losses.

Example 40 (verified)

::: compare

```html
<section id="Intro">
  <h1>Intro</h1>
  <p>See <a href="/guide" title="Guide">the guide</a> and <a href="https://example.com">https://example.com</a>.</p>
  <ul>
    <li>one
      <p>more</p>
    </li>
    <li>two</li>
  </ul>
</section>
```

```json
[
  {"type":"heading","level":1,"children":[{"type":"text","value":"Intro"}],"attrs":{"id":"Intro"}},
  {"type":"paragraph","children":[{"type":"text","value":"See "},{"type":"link","children":[{"type":"text","value":"the guide"}],"href":"/guide","tooltip":"Guide"},{"type":"text","value":" and "},{"type":"link","children":[{"type":"text","value":"https://example.com"}],"href":"https://example.com"},{"type":"text","value":"."}]},
  {"type":"list","children":[{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"one"}]},{"type":"paragraph","children":[{"type":"text","value":"more"}]}]},{"type":"list_item","children":[{"type":"paragraph","children":[{"type":"text","value":"two"}]}]}],"marker":{"kind":"bullet","char":"-"},"spacing":"loose"}
]
```

```carve
{#Intro}
= Intro

See [the guide](/guide "Guide") and [https://example.com](https://example.com).

- one

  more

- two
```

:::

This is the render of `# Intro`, a paragraph with the reference `[the guide][g]` and the autolink `<https://example.com>`, and a tight list whose first item holds two paragraphs, without `roundtrip`. The generated id comes back as authored, the reference as an inline link with its title, the autolink as a link whose text is its target, and the tight list as loose, since its first item holds two blocks.

## Editor adapters

**C2-M-102** The importer reads the option `adapter`, which names the editor that wrote the HTML: `generic`, the default, `tiptap`, `prosemirror`, `ckeditor`, `tinymce`, `word` or `google-docs`. Any other value is refused with an option error before the import starts, and `--adapter` with any other value with the category `usage`. The rows `adapters` of `data/import-html.json` say what each value does. `generic` and the editor values `tiptap`, `prosemirror`, `ckeditor` and `tinymce` read the input as this document states and nothing more, since its mapping already reads what these editors write. `word` and `google-docs` run the note pass of C2-M-103 to C2-M-110 on the parsed tree before the mapping, the same pass for both: a word processor exports its notes as a pair of links, the reference to the note and the note back to the reference, and the pass reads such a pair as a footnote. Both also run the page pass of C2-M-122 to C2-M-124. For `word`, a clipboard fragment marked by `StartFragment` or an input with a paragraph or heading carrying `mso-list` has classes whose names begin with `Mso` and CSS declarations whose names begin with `mso-` removed. Saved-page input without either marker keeps those attributes. Where this clause reads the declarations of a `style`, for the `mso-` cleanup, for `mso-list` and for the font declarations of `google-docs`, a semicolon inside CSS quotes or parentheses ends no declaration. Outside them, a CSS comment is read as in C2-M-122: it runs from `/*` to the next `*/` or to the end of the value, it holds no declaration, a semicolon in it ends none, and it is no part of a property name or a value when a declaration is compared. A comment stays as written, also when it stands alone, unless it is inside a declaration that is removed. In every `style` that the `mso-` cleanup reads, and in the `style` of every `<span>` that `google-docs` reads for its font declarations, the declarations that stay are written as `name: value`, the name in lower case and without the ASCII whitespace around name and value, joined by `; `. What stands between two semicolons without a colon and without a comment is no declaration and is not kept, and a `style` with nothing left is not kept. The `word` adapter turns consecutive `<p>` or heading elements with a `mso-list` declaration of the form `lN levelN lfoN` into list items before removing the declaration. Whitespace or comments between such blocks do not end the list when `rawHtml` is off; other content does. With `rawHtml` on, a comment ends the list run and stays in its source position. The first pasted item's `level` is the run's root; later levels are relative to it and are limited to one deeper than the preceding item. A marker in a descendant with `mso-list:Ignore` chooses an ordered list when it begins with a number or letters followed by `.` or `)`, or when that value is enclosed in parentheses; it chooses an unordered list otherwise. The closing punctuation gives the list delimiter, with `)` for a parenthesized marker. When a marker has several value-and-punctuation parts, the final part gives its value and delimiter. An ordered marker beginning with a number gives the list's start value. One or more letters give the list type `a` or `A` and their base-26 alphabetic start value, subject to the Roman reading below and the writer fallback in C2-W-045 when the value is past `z`. A canonical Roman marker of two or more letters, or `I` or `i` at the start of a run without a same-case alphabetic successor at the same list level, gives type `I` or `i` and its Roman value. A single-letter marker at the start of a run takes alphabetic type when the next marker at the same list level is its same-case alphabetic successor. A single Roman letter at the start of a run also gives a Roman type when the next marker at the same list level in that run is its next Roman value and has two or more letters; nested items between them do not change that choice; an alphabetic run keeps its type through `I` or `i`. A later explicit marker that is not the next value begins a new list at that value. The generated marker and its `supportLists` conditional content are removed; an empty span with an authored bookmark target remains. Other paragraph attributes move to the list item; a heading stays a heading inside its list item, with its remaining attributes. The `google-docs` adapter unwraps a `<b>` whose id begins with `docs-internal-guid-`. It maps a `<span>` whose effective `font-weight` is `bold` or a numeric weight of at least 600 to strong, and one whose effective `font-style` is `italic` to emphasis; the last declaration of each property is effective, and both styles nest emphasis inside strong. An explicit normal weight in a descendant span interrupts an inherited bold run, which resumes after that span; if the descendant is also italic, its text keeps emphasis. An explicit normal font style in a descendant span interrupts an inherited italic run, which resumes after that span. Effective styles pass through inline wrappers without adding duplicate strong or emphasis nodes. These two CSS declarations are consumed, while other attributes remain.

**C2-M-103** In the note pass, an *anchor* is an `<a>` that C2-M-062 and C2-M-063 do not read, whose `href` is `#` and a fragment that is not empty, where the fragment names an element: the first element in document order whose `id` is the fragment, or else the first `<a>` whose `name` is. The *identity* of an anchor is its `id`, or else its `name`. The *block* of an anchor is the element its fragment names when that is an `li`, `div`, `section`, `aside`, `p`, `td` or `blockquote`, and otherwise the nearest ancestor that is one of these, below the `<body>`. When the parent of that block is a `div`, `li`, `section` or `aside` with an `id` that is not empty, and the parent and its descendants hold exactly one element that the fragment of an anchor names, the parent is the block: Word and LibreOffice wrap each note in such an element. An anchor whose block contains it, or that finds no such element below the `<body>`, has no block.

**C2-M-104** An anchor is a *candidate* when it has a block and that block holds an `<a>` whose `href` is `#` and the anchor's identity, or when the classes of the anchor include `footnote-ref` or `footnoteRef`. Of two candidates each inside the block of the other, one is the reference and the other its backlink: the one whose classes include `footnote-ref` or `footnoteRef`, when only one does; else the one whose classes do not include `footnote-back`, when only one does; else the one earlier in document order. Every candidate that is not such a backlink is a *reference*, and its block is a *note*. A note that contains another note is no note, and its references are anchors again. Every other anchor outside the notes whose fragment is that of a reference of a note is a reference of the same note too.

**C2-M-105** The pass then changes the parsed tree, and the mapping reads the changed tree. Each reference becomes a note reference of C2-M-062 to its note, in the place of the reference or, when the reference is the only element of a `<sup>` and the rest of it is whitespace, in the place of that `<sup>`. The attributes of the element it replaces are not kept.

**C2-M-106** A backlink of a note is an `<a>` inside it whose `href` is `#` and the identity of one of its references, whose identity is the fragment of one of its references, or whose classes include `footnote-back`. It leaves the tree with its content, and so does a `<sup>` or `<span>` that it leaves holding only whitespace.

**C2-M-107** A note that is an item of the first `<ol>` of a footnote section (C2-M-061) and has an `id` stays where it is, and its references name it. Every other note leaves its place: the notes, in document order, become the items of one footnote section at the end of the document, each item with the content of its note, and the note element itself and its attributes are not kept. They take the keys `1`, `2` and so on, skipping a key that a footnote section of the input gives.

**C2-M-108** Before the first note that leaves its place, every `<hr>` and `<br>` among its preceding siblings is dropped up to the first that is no whitespace, comment, `<hr>` or `<br>`, and when there is none, the same is done for the preceding siblings of its parent, up to the `<body>`: that is the separator a word processor writes above its notes.

**C2-M-109** An element that holds only whitespace, comments, `<hr>` and `<br>` after the notes have left it is dropped, and so is its parent when that one is left in the same way, up to the `<body>`. The comments of a dropped element take its place, in their order.

**C2-M-110** The pass reports nothing. The references, the backlinks, the separator and the elements it empties are the navigation and the layout of the export, and the attributes of the notes and of the replaced references are its ids and its styling. Every other element, comment and attribute of the input is read by the mapping and reported as in any import, so a comment the pass moves out of a dropped element is a raw node with `rawHtml` on and is reported with `import-element-dropped` with it off (C2-M-065, C2-M-066).

**C2-M-122** The *page pass* reads a CSS page break as a page break (C2-A-199). It runs after the note pass, for `word` before the list items are built and the `mso-` declarations are removed, and for `google-docs` after the other changes of C2-M-102. A `style` is read as declarations as C2-M-041 reads the `style` of a `<col>`, but a semicolon inside CSS quotes or parentheses ends no declaration. Outside them, a CSS comment, from `/*` to the next `*/` or to the end of the value, holds no declaration, and a semicolon in it ends none. It is no part of a property name or a value when a declaration is compared. Of the declarations `page-break-before` and `break-before` of an element, taken together, the one that applies is the last one marked important, or else the last one. It puts a page break in front of the element when it is `page-break-before: always` or `break-before: page`, the value compared without ASCII case. In the same way the declarations `page-break-after` and `break-after` put one behind the element. On a side that gets a break, all its declarations are taken out of the `style`. The declarations left, each without leading and trailing ASCII whitespace and in their order, joined by `; `, are its value, and a `style` with none left is dropped. A side with any other value gets no break and keeps its declarations.

**C2-M-123** Whether a page break can stand is read at the element that has the declaration or, when that element is empty (C2-M-124), at the outermost empty element around it. So the place of a `<br>` that is the only content of a `<span>` in a `<p>` is the place of the `<p>`. A break in front of the heading that opens a section (C2-M-026) stands in front of the `<section>`. Where the `<section>` gives a break in front as well, one is written. A heading that is dropped as empty (C2-M-124) opens no section here. A page break stands among the children of the document, and of a `<body>`, a `<div>`, `<section>`, `<aside>`, `<blockquote>`, `<li>`, `<dd>` or an element of the treatment `div`, when that element stands in such a place itself. A `<ul>`, `<ol>`, `<menu>` or `<dl>`, and a `<div>` group of a `<dl>`, may stand between them. A `<div>` with the `role` `heading` or with `data-carve-line-block` is no such place. An `<li>`, `<dt>`, `<dd>`, `<caption>`, `<figcaption>`, `<summary>` or `<legend>` gets no break beside it, and neither does an element of the treatment `drop`. In every other place, as in a paragraph with other content, a table cell or a figure, the pass changes nothing: the declaration stays, and the element is read as without the pass. That holds for a cell of a table that C2-M-112 makes a list table too, since the pass runs before a table is read.

**C2-M-124** Where a page break stands, the pass writes an `<hr>` with the class `page-break`, which the mapping reads as a `thematic_break` (C2-M-029). An `<hr>` that gets a break on either side by C2-M-122 is that break, and no other `<hr>` is written beside it: it takes the class `page-break` after its own classes, unless it has it. An element is *empty* when it has neither an `id` nor a `name` and is a `<br>` whose declarations give a break (C2-M-122), or a `<p>`, `<h1>` to `<h6>`, `<div>`, `<section>`, `<aside>`, `<span>`, `<b>`, `<strong>`, `<i>`, `<em>`, `<u>` or an element of the treatment `div` or `span` that holds only ASCII whitespace, comments and empty elements. An element whose `data-carve-snippet` the importer reads (C2-H-186) is not empty. Where a page break stands, an empty element whose declarations give one, or that holds such an element, is dropped with its attributes, and its breaks and comments take its place, in their order. So the paragraph around a `<br>` that Word writes for a page break is dropped with it. Where only ASCII whitespace and comments stand between the break behind one element and the break in front of the next, the second is not written. An `<hr>` that is a break counts as one on each side its declarations name, and the other break is the one not written. The pass reports nothing.


Example 65 (unverified, import option `adapter` set to `word`)

::: compare

```html
<p>Data<a href="#_ftn1" name="_ftnref1" title=""><span class="MsoFootnoteReference">[1]</span></a> centre.</p>
<div><br clear="all">
<hr align="left" size="1" width="33%">
<div id="ftn1">
<p><a href="#_ftnref1" name="_ftn1" title=""><span class="MsoFootnoteReference">[1]</span></a> NCAS British Atmospheric Data Centre</p>
</div>
</div>
```

```json
[
  {"type":"paragraph","children":[{"type":"text","value":"Data"},{"type":"footnote_ref","key":"1","namespace":"footnote"},{"type":"text","value":" centre."}]},
  {"type":"footnote","key":"1","namespace":"footnote","children":[{"type":"paragraph","children":[{"type":"text","value":"NCAS British Atmospheric Data Centre"}]}]}
]
```

```carve
Data[^1] centre.

[^1]: NCAS British Atmospheric Data Centre
```

:::

The reference names `_ftn1`, the marker anchor of the note, whose nearest block is the `<p>`; its parent `<div id="ftn1">` holds one named element, so it is the block. The note points back at `_ftnref1`, the identity of the reference, and the reference comes first. The marker anchor of the note is its backlink, the `<br>` and the `<hr>` before the note are the separator, and the outer `<div>` is left empty. With `adapter` set to `generic`, the same input gives two links and a thematic break.

## Counts

**C2-M-099** This document holds 107 clauses: 106 rules and 1 exception. It holds 69 examples: 46 verified and 23 unverified. `data/import-html.json` holds 118 element rows, 11 attribute rows, 10 conventions, 7 codes, 26 loss rows and 7 adapter rows.

The reduction of 17 November 2026 deleted C2-M-073, whose rule other clauses state or give; its id is not reused.
