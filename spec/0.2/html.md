# Carve 0.2: HTML rendering

Status: part of Carve 0.2.0; see `STATUS.md`.

This document defines how a 0.2 tree becomes HTML. The block and inline chapters say which tree a source gives, `ast.md` defines the tree, and `writer.md` defines the way back to source. It ports PART 10 of the 0.1 grammar and the rendering parts of PART 9 and PART 9R, and applies the 0.2 decisions.

Conventions:

- A clause is a paragraph that starts with an id of the form `C2-H-nnn`. `C2-A-nnn`, `C2-B-nnn`, `C2-I-nnn`, `C2-L-nnn`, `C2-M-nnn` and `C2-W-nnn` name clauses of the AST document, the block and inline chapters, the sidecar document, the HTML import document and the writer document. `CARVE-Pn-nnn` names a 0.1 clause.
- A clause that starts with the word "Exception" is a carve-out from a more general clause. Exceptions are counted at the end.
- Each example is a `compare` container that holds the Carve input and the expected HTML. The line above it gives its number and its status. *Generated* means the HTML was produced by the 0.1 reference engine, because the 0.2 rule equals 0.1 behavior for that input. A flag named beside the status was passed to the engine. *Unverified* means the HTML was written by hand from the clauses and has not been run through any engine.
- Generated examples write headings with `#`, which 0.2 accepts (C2-B-152), because the 0.1 engine reads `=` as text.
- Where a clause says "as in 0.1", the 0.1 definition holds unchanged and is not restated here.

## Output form

**C2-H-001** The renderer returns an HTML fragment: no document wrapper, and no line ending after the last block.

**C2-H-002** In text content `&`, `<` and `>` are written as `&amp;`, `&lt;` and `&gt;`, and a no-break space (U+00A0) is written as `&nbsp;`. No other entity is produced.

**C2-H-003** An attribute value stands in double quotes, and `&`, `<`, `>`, `"` and `'` in it are written as `&amp;`, `&lt;`, `&gt;`, `&quot;` and `&apos;`. A no-break space in a value stays the character.

**C2-H-004** A void element is written without a trailing slash: `<hr>`, `<img>`, `<br>`, `<input>`.

**C2-H-005** Each block element starts on its own line. A list, a quote, a table, a div, a figure, a section and the footnote section indent their child blocks by two spaces per level. Inline content stays on the line of its block, and a line break inside it is written as a line break with no indent.

**Exception C2-H-006** A quote whose only visible child is one paragraph without a caption is written on one line: `<blockquote><p>q</p></blockquote>`.

**Exception C2-H-007** A list item whose only visible block is one paragraph without a caption, bare or wrapped, is written on one line. An item with more blocks puts a first paragraph, bare or wrapped, on the line of `<li>` and each later block on its own line. A bare block image paragraph (C2-H-020) is not a paragraph in the sense of this clause, of C2-H-006 and of C2-H-040: its `<img>` stands on its own lines inside the item, the description or the quote. A captioned paragraph is written as its figure (C2-H-062), on its own lines as in a quote (C2-H-006).

**C2-H-008** A container whose body renders nothing keeps one empty line between its tags. This holds for a quote, a div, an admonition, a line block, a hard-break block and a figure group, and a body that holds only comments is such a body. The line is empty, with no indent. A table with no rows is not such a container: it is written as `<table>` and `</table>` on two lines.

Example 1 (generated)

::: compare

```carve
:::
:::

> %% note
```

```html
<div>

</div>
<blockquote>

</blockquote>
```

:::

## Attributes

**C2-H-009** The attributes of an element are written in one fixed order: the structural attributes of C2-H-010, then `id`, then `class`, then the language and the direction, then the keys in the order written, then the generated attributes that are not structural (`role`, `aria-label`, `aria-labelledby` and a generated `style`), then the render annotation of C2-H-016. A generated `style` merged with an authored `style` stands at the place of the authored `style` key, wherever the `align` key stands; without an authored `style`, the `style` of an `align` key stands at the place of the `align` key (C2-H-015, C2-H-032, C2-H-057). The language is written as the `lang` attribute (C2-A-037) and the direction as the `dir` attribute (C2-A-031). Where C2-H-015 or C2-H-057 merge an authored `style` with generated declarations, the value is the authored value without its trailing spaces and `;`, then `; ` when that value is not empty, then the generated declarations.

**C2-H-010** A structural attribute is one the element derives from its own marker, destination or resolution: `type`, `start` and `data-delim` on `<ol>`; `data-task-state` on `<li>`; `href` and `title` on `<a>`; `src`, `alt` and `title` on `<img>`; the `title` from the info string on the `<pre>` of a code block, unless an authored `title` key wins (C2-H-048); `role` on a footnote reference; `title` on `<abbr>` and `datetime` on `<time>` (C2-H-075); `rowspan`, `colspan` and `scope` on a cell; and, with `roundtrip` on, the carriers of C2-H-112. They are written in the order this clause names them.

**Exception C2-H-011** On a footnote reference the `id` stands before `href`, and on the `<li>` of a note before the carriers. On a mention or a tag the class stands first, and on the title paragraph of an admonition the class stands before the `id`. On a link `rel` stands directly behind `href` and `title`, before the carriers (C2-H-167).

**C2-H-012** All classes of an element form one `class` value, joined by one space. A base class that the element's kind requires stands first: `task-list`, `math inline` or `math display`, `admonition` and the admonition kind, the name of a div's opener, `carve-figure-group`, `carve-figure-panel`. The classes the author wrote follow in the order written. A class the marker generates stands last: `line-block`. The class `hardbreaks` is a class of the tree and stands where `attrs.classes` has it (C2-A-068). A class that occurs more than once is written once, at its first place; the tree keeps every occurrence.

**C2-H-013** Attribute names compare without regard to ASCII letter case. The keys `abbr`, `time` and `kbd` that make an element (C2-H-075) are no attribute names in this sense: they match in lower case only, and a key in another case is an ordinary attribute. A structural attribute replaces an authored key of the same name, except where a clause says the authored key wins (C2-H-048, C2-H-075), and an authored key replaces every other generated attribute of the same name, except a `style`, which is merged (C2-H-015, C2-H-032, C2-H-057). No element carries one name twice. A `lang` key beside the language part of an attribute block, as in `{lang=de :en}`, is such a case: the language part decides, and the key is not written. A `dir` key beside the `dir` field of a supplied or imported tree is the same case: the field decides.

**C2-H-014** An attribute whose value is the empty string is written as `name=""`.

**C2-H-015** An authored `align` key whose value is `left`, `right` or `center` once ASCII whitespace at its ends is removed and its ASCII letters are folded to lower case, on an element `<p>`, `<div>` or `<h1>` to `<h6>`, is written as `style="text-align: VALUE;"` with that folded value: on a paragraph, a heading, a div, a line block, a hard-break block and a directive that writes a `<div>`. An authored `style` on the same element keeps its value and takes the declaration after it. On every other element `align` stays an ordinary attribute. As in 0.1.

Example 74 (unverified)

::: compare

```carve
{align=center}
::: |
Roses are red,
violets are blue.
:::
```

```html
<div class="line-block" style="text-align: center;">
  <p>Roses are red,<br>
violets are blue.</p>
</div>
```

:::

Example 62 (generated)

::: compare

```carve
{style="color:red" align=center k=v}
Text.

{k=v align=center}
Text.
```

```html
<p style="color:red; text-align: center;" k="v">Text.</p>
<p k="v" style="text-align: center;">Text.</p>
```

:::

Example 65 (generated)

::: compare

```carve
{style="color: red; " align=center}
T

{style="url(x)" align=center}
U
```

```html
<p style="color: red; text-align: center;">T</p>
<p style="text-align: center;">U</p>
```

:::

**C2-H-016** With `sourceLines` on, each block element carries `data-source-line`, the number of the source line it starts on, counted from 1, as its last attribute. The generated value replaces an authored key of that name, as a structural attribute does (C2-H-013). Block elements here are the element of each block node, the `<figure>` around a captioned block (C2-H-062), and `<li>`, `<dt>`, `<dd>`, `<thead>`, `<tbody>`, `<tfoot>` and `<tr>`; not `<section>`, `<caption>`, `<figcaption>`, `<th>`, `<td>`, nor the `<hr>` and the `<li>` of the footnote section. A bare block image (C2-H-020) and the `<p>` of a stanza of a line block (C2-H-043) are the element of no block node and carry none.

**C2-H-017** Attribute names, attribute values and destinations pass the filter of C2-H-128 before they are written. The filter removes attributes and blanks destinations. It never removes an element.

In 0.1 the authored attributes kept their written order, so the id followed a class written before it. The next example shows the 0.2 order.

Example 2 (unverified)

::: compare

```carve
{.c k=v #i}
- a

[t]{z=1 .x #y}
```

```html
<ul id="i" class="c" k="v">
  <li>a</li>
</ul>
<p><span id="y" class="x" z="1">t</span></p>
```

:::

Example 3 (generated)

::: compare

```carve
{.verse}
::: |
roses
:::

1) one
2) two
```

```html
<div class="verse line-block">
  <p>roses</p>
</div>
<ol data-delim=")">
  <li>one</li>
  <li>two</li>
</ol>
```

:::

## Paragraphs, headings and sections

**C2-H-018** A paragraph is `<p>` around its inline content, except where a tightness rule writes it bare (C2-H-034, C2-H-040). A paragraph that carries attributes or a `lang` is never written bare, in an item and in a description alike: the `<p>` is what carries them. A block image is no such paragraph: its `<img>` carries them (C2-H-020). A paragraph otherwise written bare by C2-H-034 or C2-H-040 keeps its `<p>` if its bare content would be a run of only `<img>` elements, whitespace and comments (Exception C2-M-013), or if a following bare block image of the same item would join its run (C2-M-012).

**C2-H-019** A paragraph that holds one or more comments and nothing else but the breaks between them renders nothing: no element and no empty line (C2-B-140). A paragraph of breaks alone holds no comment and is written with `<p>`. A paragraph whose content, after the breaks that C2-H-069 does not write, holds only comments renders nothing as well, and so does a paragraph whose content writes nothing once the profile has degraded it (C2-H-165).

Example 67 (generated)

::: compare

```carve
\
```

```html
<p><br>
</p>
```

:::

**C2-H-020** A paragraph promoted to a block image (C2-B-157, C2-A-136) is written without its `<p>`: the bare `<img>` on its own line. The attributes and the `lang` of the paragraph, which its attribute line gives, are written on the `<img>`, merged before the image's own as if they were the first of its glued blocks (C2-I-039): the classes of the paragraph come first, and for an id or another key the image's value wins. So `{.c}` above `![a](y.png)` gives `<img src="y.png" alt="a" class="c">`, as in 0.1. Where the image is an unresolved reference, C2-H-085 writes it as text, and text needs a block around it: the paragraph then keeps its `<p>`. That `<p>` carries the attributes and the `lang` of the paragraph.

**C2-H-021** A heading is `<h1>` to `<h6>` by its level. HTML has no element for a level above 6, which only a supplied tree (C2-A-071) or `headingShift` (C2-H-208) gives: such a heading is written as `<div role="heading" aria-level="N">` with its true level, so the level is not lost. It takes its attributes and its id like any heading, and it nests sections by its level (C2-H-026).

**C2-H-022** Unless `headingIds` is `off`, every heading has an id: the id the author wrote, or a generated one. A generated id is the slug of the heading's plain text, computed as in 0.1 (CARVE-P2-004) and stated in C2-H-143 to C2-H-148. With `keep-case` the case is kept and a run of spaces becomes one hyphen. `lower` also folds the slug to lower case. `ascii` also transliterates it to ASCII by the table of C2-H-147 and keeps its case, as 0.1 `asciiHeadingIds` did. What it shares with 0.1 is the case and the characters the table cannot map, which stay as they are; the ids are not those of 0.1 byte for byte, since the table is narrower than the 0.1 map and keeps characters 0.1 transliterated, a no-break space and Cyrillic letters among them. `ascii-strict` also drops what the transliteration leaves outside ASCII, as 0.1 `asciiHeadingIds: 'strict'` did; `ascii-lower` and `ascii-strict-lower` also fold the result to lower case, as each of the two with 0.1 `lowercaseHeadingIds` did.

**C2-H-024** Generated ids are unique in the document: heading ids by this clause, the ids of notes and their marks by C2-H-202. Authored ids are reserved first, in document order. Generated ids follow in document order, and a slug that is already taken gets the suffix `-2`, then `-3`, and so on. An authored id is written as the author wrote it, also where two nodes carry the same one: the renderer does not change it, each later one is reported (C2-A-039), and a reference to that id resolves to the first node that carries it. An id in the value of a snippet definition is not reserved, as no element carries it (C2-N-092).

**Exception C2-H-025** The headings of a footnote body take their generated ids after every heading of the document body, in the order of the footnote numbers. A heading in an unused footnote definition takes none.

A heading `fn1` takes its id before the notes do, so the first note becomes `fn1-2` (C2-H-202). 0.1 gave both the id `fn1`.

Example 60 (unverified)

::: compare

```carve
# fn1

a[^x]

[^x]: n
```

```html
<section id="fn1">
  <h1>fn1</h1>
  <p>a<a id="fnref1" href="#fn1-2" role="doc-noteref"><sup>1</sup></a></p>
</section>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1-2">
      <p>n<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-026** With `sections` on, each top-level heading opens a `<section>` that holds the heading and every following top-level block up to the next heading of the same or a lower level number. Sections nest by level, and a level that is skipped makes no section of its own.

**C2-H-027** The id of a heading that opens a section is written on the `<section>`. Every other attribute of that heading stays on the heading element.

Example 4 (generated)

::: compare

```carve
# One

## Two words

# One

{#mine .c k=v}
## Three

> # Quoted
```

```html
<section id="One">
  <h1>One</h1>
  <section id="Two-words">
    <h2>Two words</h2>
  </section>
</section>
<section id="One-2">
  <h1>One</h1>
  <section id="mine">
    <h2 class="c" k="v">Three</h2>
    <blockquote>
      <h1 id="Quoted">Quoted</h1>
    </blockquote>
  </section>
</section>
```

:::

**C2-H-143** The plain text of a heading is the text its inline nodes give, in order. `text`, `code`, `literal_inline` and `math` give their value, and `non_breaking_space` gives a no-break space. `soft_break` and `hard_break` give one space. `smart_punctuation` gives the glyph it is written as. `image` gives its alt text, or nothing when it has none, `autolink` its visible text, `abbreviation` the term as written, `mention` an at-sign and its target, `tag` a `#` and its name, and `caption_number` its number, or nothing while it has none. A `ruby` gives, for each pair, the base, `(`, the annotation and `)`. Every other node with inline children gives the text of its children: emphasis, strong, the braced forms, a span, a link and an inline extension. An inline extension named `index` gives nothing. `footnote_ref`, `inline_footnote`, `xref`, `symbol`, `raw_inline`, `critic_comment`, `comment` and `citation_group` give nothing, so a comment never moves an id. Which nodes give text is fixed by the node type, before any reference or symbol is resolved.

**C2-H-144** The plain text is normalized to NFC, so a precomposed and a decomposed character give the same id. Then the characters of the list `removed` in `data/heading-slug.json`, bidirectional controls and invisible characters, are removed.

**C2-H-145** Each glyph of the list `reversed` in `data/heading-slug.json` is replaced by its ASCII source, whether smart typography wrote it or the author typed it: `’` becomes `'` and `→` becomes `-->`. Every other character stays.

**C2-H-146** Each maximal run of characters that are not an ASCII letter, an ASCII digit or a character at or above U+0080 is replaced by one hyphen. Leading and trailing hyphens are then removed. ASCII letters keep their case, and every character at or above U+0080 is kept as it is: letters of any script, symbols, punctuation outside ASCII, and the no-break space.

**C2-H-147** With `lower`, each character of the result of C2-H-146 is then mapped to lower case on its own, by the Unicode lowercase mapping of that character with no context, so `Σ` becomes `σ` also at the end of a word and `İ` becomes `i` followed by U+0307. With `ascii`, the result is transliterated to ASCII by the table `transliteration` of `data/heading-slug.json`: each letter of its `folds` is replaced by its ASCII spelling, so `ß` becomes `ss`, then the text is decomposed canonically, the combining marks U+0300 to U+036F are removed and the rest is composed canonically again, so `é` becomes `e` and a Hangul syllable stays one character. A character the table cannot map is kept as it is, and C2-H-146 is applied again; ASCII letters keep their case, as in 0.1. `ascii-strict` works the same, except that each character at or above U+0080 that the transliteration leaves is then treated as a character that is not an ASCII letter or digit, so C2-H-146 makes a run of them one hyphen: `Café 日本語` gives `Cafe` where `ascii` gives `Cafe-日本語`. `ascii-lower` and `ascii-strict-lower` are `ascii` and `ascii-strict` with the result then lowered as with `lower`. Every engine uses that table, so these four values give one id in every engine; an ASCII heading keeps its slug, `Hello-World` under `ascii` and `hello-world` under `ascii-lower`.

**C2-H-148** A result whose first character is a Unicode number (general category N, not only an ASCII digit) gets the prefix `s-`, and an empty result becomes `s`. The category is that of the pinned Unicode version (C2-I-127). This is the slug. A duplicate slug then takes its suffix (C2-H-024), so the suffix follows the prefix: two headings `1` give `s-1` and `s-1-2`.

Example 24 (generated)

::: compare

```carve
# Hello, World!

# Don't stop -- go

# Café 日本語

# 2nd *try*

# ***

# Hello-World
```

```html
<section id="Hello-World">
  <h1>Hello, World!</h1>
</section>
<section id="Don-t-stop-go">
  <h1>Don’t stop – go</h1>
</section>
<section id="Café-日本語">
  <h1>Café 日本語</h1>
</section>
<section id="s-2nd-try">
  <h1>2nd <strong>try</strong></h1>
</section>
<section id="s">
  <h1>***</h1>
</section>
<section id="Hello-World-2">
  <h1>Hello-World</h1>
</section>
```

:::

Under `ascii` an ASCII heading keeps its case, as under 0.1 `asciiHeadingIds: true`.

Example 81 (unverified, `--heading-ids ascii`)

::: compare

```carve
# Hello World

# API v2
```

```html
<section id="Hello-World">
  <h1>Hello World</h1>
</section>
<section id="API-v2">
  <h1>API v2</h1>
</section>
```

:::

Example 25 (generated, `--heading-ids lower`)

::: compare

```carve
# Ärger mit ΣΑΣ

# İstanbul Straße
```

```html
<section id="ärger-mit-σασ">
  <h1>Ärger mit ΣΑΣ</h1>
</section>
<section id="i̇stanbul-straße">
  <h1>İstanbul Straße</h1>
</section>
```

:::

An attribute line on a block image paragraph goes onto the bare `<img>`, as a `lang` does (C2-H-020).

Example 37 (unverified)

::: compare

```carve
{.c #i}
![a](x.png)

{:de}
![b](y.png)

![c](z.png)
```

```html
<img src="x.png" alt="a" id="i" class="c">
<img src="y.png" alt="b" lang="de">
<img src="z.png" alt="c">
```

:::

In a quote and in an item the attribute line goes onto the bare `<img>` the same way (C2-H-020, C2-H-007).

Example 78 (unverified)

::: compare

```carve
> {.c}
> ![a](y.png)

- {#i}
  ![b](z.png)
```

```html
<blockquote>
  <img src="y.png" alt="a" class="c">
</blockquote>
<ul>
  <li>
    <img src="z.png" alt="b" id="i">
  </li>
</ul>
```

:::

## Lists

**C2-H-029** A bullet list is `<ul>`, an ordered list is `<ol>`, and an item is `<li>`.

**C2-H-030** An ordered list carries `type` when its style is not decimal (`a`, `A`, `i` or `I`) and `start` when it does not start at 1.

**C2-H-031** An ordered list whose delimiter is `)` carries `data-delim=")"`. A list with the dot carries no such attribute. Both delimiters are meaning (C2-B-037), so the attribute is written on every render, with `roundtrip` on or off.

**C2-H-032** A task item carries the base class `task`. In a bullet list it also carries `style="list-style: none"`, so its bullet is never shown. In an ordered list the number remains visible and the item has no generated style declaration. An authored `style` that is not empty (C2-H-162) follows the generated declaration after `; `, as written, where there is one. The item starts with `<input type="checkbox" disabled aria-label="TEXT">` and one space, with `checked` before `disabled` for `x`; TEXT is the plain text (C2-H-143) of its direct paragraph and heading children, in order and joined by one space; when that text is empty or consists only of whitespace, C2-H-174 supplies TEXT. These are the children of the tree, not their degraded forms (C2-H-165, C2-H-177): a table child gives no text also where the profile writes it as a paragraph, and a heading child gives its plain text without the `#` of its degraded form, so the label does not change with the profile. The box and its space stand directly behind `<li>`: before a `<p>` on the same line, and before a nested block at the end of the line. A `<ul>` or `<ol>` with a task item carries class `task-list`; its other items are plain `<li>` elements. The ordered list's `start` and `type` attributes follow C2-H-030.

**C2-H-033** A task item carries `data-task-state` with its mark (C2-A-060). Of the nine box characters, `x` and `X` both give `x`, the space gives no attribute, and `_`, `/`, `!`, `-`, `>` and `?` give themselves.

**C2-H-034** In a tight list a paragraph is written bare, without `<p>`, only when it is the first block of its item. Every other paragraph of the item gets `<p>`.

**C2-H-035** In a loose list every paragraph of every item gets `<p>`.

**C2-H-036** The renderer reads `list.spacing` (C2-A-059) and never derives tightness from blank lines or from the blocks of an item. A list with one item is always tight in a parsed tree (C2-B-062).

**C2-H-037** The bullet character adds nothing to the default output. Under `roundtrip` it is carried by `data-marker` (C2-H-112).

Example 5 (unverified)

::: compare

```carve
1) a
2) b

- [ ] open
- [x] done
- [-] dropped
- [_] kept
- [/] half
- [!] urgent
- [>] moved
- [?] unsure
- [X] Done
```

```html
<ol data-delim=")">
  <li>a</li>
  <li>b</li>
</ol>
<ul class="task-list">
  <li class="task" style="list-style: none"><input type="checkbox" disabled aria-label="open"> open</li>
  <li data-task-state="x" class="task" style="list-style: none"><input type="checkbox" checked disabled aria-label="done"> done</li>
  <li data-task-state="-" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="dropped"> dropped</li>
  <li data-task-state="_" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="kept"> kept</li>
  <li data-task-state="/" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="half"> half</li>
  <li data-task-state="!" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="urgent"> urgent</li>
  <li data-task-state="&gt;" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="moved"> moved</li>
  <li data-task-state="?" class="task" style="list-style: none"><input type="checkbox" disabled aria-label="unsure"> unsure</li>
  <li data-task-state="x" class="task" style="list-style: none"><input type="checkbox" checked disabled aria-label="Done"> Done</li>
</ul>
```

:::

Example 6 (generated)

::: compare

```carve
- one
- two

- three
```

```html
<ul>
  <li><p>one</p></li>
  <li><p>two</p></li>
  <li><p>three</p></li>
</ul>
```

:::

In 0.1 the blank line inside the second item made this list loose. In 0.2 it is tight.

Example 7 (unverified)

::: compare

```carve
- a
- b

  c
- d
```

```html
<ul>
  <li>a</li>
  <li>b
    <p>c</p>
  </li>
  <li>d</li>
</ul>
```

:::

Example 8 (unverified)

::: compare

```carve
- > quote

  after
```

```html
<ul>
  <li>
    <blockquote><p>quote</p></blockquote>
    <p>after</p>
  </li>
</ul>
```

:::

The label of the box joins the texts of the item's two paragraphs; the quote gives none (C2-H-032).

Example 40 (unverified)

::: compare

```carve
- [ ] first *a*

  second

  > quote
```

```html
<ul class="task-list">
  <li class="task" style="list-style: none"><input type="checkbox" disabled aria-label="first a second"> first <strong>a</strong>
    <p>second</p>
    <blockquote><p>quote</p></blockquote>
  </li>
</ul>
```

:::

## Description lists

**C2-H-038** A description list is `<dl>`, a term is `<dt>`, and a description is `<dd>`.

**C2-H-039** A term holds inline content and never a `<p>`.

**C2-H-040** A description with one visible block writes a paragraph without a caption bare; a captioned one is its figure (C2-H-062). A description with several visible blocks gives every paragraph `<p>`, the first one included (C2-B-073, C2-B-077). The rule reads the visible blocks of the description, as C2-H-006 does for a quote: a comment and a definition are not counted. A description list has no `spacing` field.

A lone block image in a description stands on its own line, as in an item (C2-H-007).

Example 63 (generated)

::: compare

```carve
:: T
: ![a](x.png)
```

```html
<dl>
  <dt>T</dt>
  <dd>
    <img src="x.png" alt="a">
  </dd>
</dl>
```

:::

Example 9 (generated)

::: compare

```carve
:: Term
: one

:: Other
: one

  two
```

```html
<dl>
  <dt>Term</dt>
  <dd>one</dd>
  <dt>Other</dt>
  <dd>
    <p>one</p>
    <p>two</p>
  </dd>
</dl>
```

:::

## Quotes, divs and their sigil forms

**C2-H-041** A quote is `<blockquote>`.

**C2-H-042** A div is `<div>`. The name on its opener is its first class. A title on its opener is written as its first child, `<p class="admonition-title">`, as in 0.1. An admonition and a directive render as in 0.1. C2-H-154 to C2-H-158 state how. An extension renderer receives `host.blockDepth` as the current block indent in two-space units (C2-X-033). The host indents the first line of the renderer's serialized block output (C2-X-085); the renderer indents later lines by that depth through its `text` and `content` nodes.

**C2-H-043** A line block is `<div class="line-block">` around one `<p>` per stanza; a comment in it writes nothing. Every line break in it is `<br>`. It keeps the whitespace of its lines as 0.1 did: the run of spaces and tabs that leads a line is written as `&nbsp;`, one per column, and so is a run of spaces and tabs inside a line that covers two or more columns, while a run that covers one column is one space. A tab advances to the next multiple of 4, counted from the start of the text node that holds it, so `tab`, a tab and `gap` write one space, and `wide`, two tabs and `gap` write eight `&nbsp;`. Runs and columns are taken within one text node of the line, at any inline depth. The text of a code, math, raw or literal span is written as it stands. A hard break that ends a line which another line of its stanza follows writes nothing: the `<br>` of that line end stands for it, as in 0.1.

Example 73 (unverified)

::: compare

```carve
::: |
a\
\
b

c\
:::
```

```html
<div class="line-block">
  <p>a<br>
<br>
b</p>
  <p>c<br>
</p>
</div>
```

:::

**C2-H-044** A hard-break block is a `<div>` around its blocks, with the classes of the tree in their order (C2-A-068). Every `hard_break` inside the block is `<br>`; a soft break of a supplied tree is written by C2-H-045.

**C2-H-045** A hard break is `<br>` followed by a line break. A soft break is written as `softBreak` says (C2-H-203): a line break by default.

**C2-H-046** A thematic break is `<hr>`.

Example 10 (generated)

::: compare

```carve
::: |
roses are red
  violets
:::

::: \
a
b
:::

{.hardbreaks}
:::
a\
b
:::
```

```html
<div class="line-block">
  <p>roses are red<br>
&nbsp;&nbsp;violets</p>
</div>
<div class="hardbreaks">
  <p>a<br>
b</p>
</div>
<div class="hardbreaks">
  <p>a<br>
b</p>
</div>
```

:::

**C2-H-136** A line of a line block that holds only a braced comment is a `line` node that holds the comment (C2-A-069). It renders as an empty line.

**C2-H-154** An admonition is `<aside>` whose classes are `admonition`, then its kind, then the authored classes: `::: note` gives `<aside class="admonition note">`. A title on the opener is its first child, `<p class="admonition-title">`, and a label in brackets follows as `<p class="div-label">`. Each is written only when the author wrote it, and an empty quoted title still gives an empty title paragraph. No title is made from the kind.

**C2-H-155** An admonition carries an accessible name. With a title, the title paragraph takes a generated id (C2-H-156) and the `<aside>` carries `aria-labelledby` with that id. Without a title, the `<aside>` carries `aria-label` with the `labels` string whose key is `admonition` followed by the kind with its first letter in upper case: `admonitionNote`, whose default is `Note`. When the attribute line carries `aria-label` or `aria-labelledby`, in any ASCII letter case, the renderer writes neither attribute itself and generates no id, and the title paragraph has no id.

**C2-H-156** The generated ids are `adm-1`, `adm-2` and so on. They count the titled admonitions and the titled `footnotes` directive that places the footnote section, in document order, and then those inside footnote bodies, in the order of the footnote numbers. An unused footnote definition counts none. Every authored id and every generated heading id is reserved first. An `adm-N` that is taken gets the suffix `-2`, then `-3`, until it is free.

**C2-H-157** A plain div writes its title and its label as an admonition does, and carries no name and no generated id.

**C2-H-169** The blocks inside the directive that places the footnote section are written before the section, in their order. The attributes of the directive are not written, and the section is named with `aria-labelledby` also when the directive carries an authored `aria-label`: the attributes of this directive are not written, so the exception of C2-H-155 for an authored name does not apply to it.

**C2-H-158** The first top-level `footnotes` directive (C2-A-066) places the footnote section at its own place (C2-H-093); a later one places nothing. Its title and its label are the first children of the `<section>`, before `<hr>`. A titled one carries `aria-labelledby` and a generated id as in C2-H-155, in place of the `aria-label` of C2-H-089. The other five directives, `toc`, `glossary`, `index`, `bibliography` and `references`, place nothing in the core: each is written as `<div class="KIND">` that holds its title, its label and its blocks as a plain div does. What a directive places beyond this is left to a later extension, such as a table of contents for `toc`. A `footnotes` directive that places nothing is written as `<div class="footnotes">` in the same way.

Example 68 (generated)

::: compare

```carve
a[^n]

::: footnotes
:::

b

::: footnotes
:::

[^n]: x
```

```html
<p>a<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>x<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
<p>b</p>
<div class="footnotes">

</div>
```

:::

The first directive places the section, and the second places nothing.

Example 28 (generated)

::: compare

```carve
::: note
Plain.
:::

::: warning "Be careful"
Body.
:::

::: tip [Tab]
Labeled.
:::

::: custom "Title"
c
:::

::: toc "Contents"
:::

::: index
:::
```

```html
<aside class="admonition note" aria-label="Note">
  <p>Plain.</p>
</aside>
<aside class="admonition warning" aria-labelledby="adm-1">
  <p class="admonition-title" id="adm-1">Be careful</p>
  <p>Body.</p>
</aside>
<aside class="admonition tip" aria-label="Tip">
  <p class="div-label">Tab</p>
  <p>Labeled.</p>
</aside>
<div class="custom">
  <p class="admonition-title">Title</p>
  <p>c</p>
</div>
<div class="toc">
  <p class="admonition-title">Contents</p>
</div>
<div class="index">

</div>
```

:::

Example 29 (generated)

::: compare

```carve
Text[^1].

::: footnotes "Notes"
:::

[^1]: A note.

::: footnotes
:::
```

```html
<p>Text<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a>.</p>
<section role="doc-endnotes" aria-labelledby="adm-1">
  <p class="admonition-title" id="adm-1">Notes</p>
  <hr>
  <ol>
    <li id="fn1">
      <p>A note.<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
<div class="footnotes">

</div>
```

:::

## Code and raw content

**C2-H-047** A code block is `<pre><code>` around its escaped value, with `class="language-X"` on `<code>` when it has a language. The value is written as it is, its final line ending included, and nothing is added.

**C2-H-048** The attributes of a code block go on `<pre>`. A title is the `title` attribute of `<pre>`, and an authored `title` key wins over the title of the info string.

**C2-H-049** A code span is `<code>` around its escaped content. A literal-text span is its escaped content with no element, or a `<span>` when it carries attributes (C2-I-018).

**C2-H-050** With `rawHtml` off, which is the default, a raw block with the format `html` is written as a code block with the language `html`: `<pre><code class="language-html">`, the escaped payload, `</code></pre>`.

**C2-H-051** With `rawHtml` off, a raw span with the format `html` is written as its escaped payload. With `roundtrip` off no element stands around it; with `roundtrip` on it stands in `<span data-carve-raw="html">` (C2-H-114). The carrier is written for no other raw span: with `rawHtml` on a raw span with the format `html` is verbatim (C2-H-053), and a raw span in any other format renders nothing (C2-H-054), also under `roundtrip`.

**C2-H-052** The escaped form is not a render loss. The CLI prints one line on stderr per run in which it escaped raw HTML, and the line names the flag `--raw-html`.

**C2-H-053** With `rawHtml` on, a raw block and a raw span with the format `html` are written verbatim. A raw block is written at column 0 on its own lines, with no element around it.

**C2-H-054** Raw content in any other format renders nothing in HTML and is reported as the render loss `raw-format-dropped`.

Example 11 (generated, `--no-raw-html`)

::::: compare

````carve
```=html
<b>x</b>
```

a `<i>y</i>`{=html} b
````

```html
<pre><code class="language-html">&lt;b&gt;x&lt;/b&gt;
</code></pre>
<p>a &lt;i&gt;y&lt;/i&gt; b</p>
```

:::::

With `roundtrip` on and `rawHtml` off, the escaped payload of the raw span stands in its carrier element (C2-H-051).

Example 49 (unverified, `--roundtrip`)

::: compare

```carve
`<b>x</b>`{=html}
```

```html
<p><span data-carve-raw="html">&lt;b&gt;x&lt;/b&gt;</span></p>
```

:::

**C2-H-134** With `rawHtml` on, a raw HTML block whose payload has no line and one whose payload is one blank line both write one empty line. HTML does not show the difference that `value` keeps (C2-A-048).

**C2-H-206** `codeBlockRenderer` is a host function that writes code blocks, for a host that highlights them. The renderer calls it once for each `code_block` it writes, in the order of the output, wherever the block stands: in a container, in a caption figure, in a code group, in the fallback of an extension node and in the children of an expanded include. It is called in both modes and under every profile, but not for a code block outside the profile, which is written in its degraded form (C2-H-165). It is not called for any other node: not for a raw block, also where `rawHtml` off writes it as a code block (C2-H-050), not for a code span, a math node or an extension node that a renderer writes. It takes two arguments: the node, which it reads and does not change, with the language in `syntax`, the text in `value` and, where the tree has them, `title`, `groupLabel` and `attrs`; and the default HTML, the `<pre>` element that C2-H-047 and C2-H-048 give for the block, with its attributes, the carriers of `roundtrip` and the line of `sourceLines`. For a code block with a caption it is called for the block inside the `<figure>` (C2-H-062), so the node has no `caption`, `lang` or `dir`, its `attrs` hold only the line options that stay on `<pre>` (C2-H-063), and the default HTML carries no other of their attributes; the figure and its caption are written as without the function.

**C2-H-207** The function returns HTML as text, or nothing. Text is written in place of the default HTML, after the same indentation and otherwise as it is: it is trusted host HTML, which the URL filter (C2-H-161), the character replacement (C2-H-176) and the profile do not touch, and the host answers for its safety and, in static mode, for its being self-contained (C2-H-122). Nothing writes the default HTML. A value that is neither text nor nothing is refused with an option error that names `codeBlockRenderer`, and the render returns no output. An error the function throws is the host's own and leaves the call unchanged; it is no refusal of C2-T-006. The tree does not change, and no entry of the record reports a replaced block. Without the option every code block is written as C2-H-047 says.

**C2-H-211** Line options are attributes, not syntax: the class `line-numbers` asks a host for a line-number gutter, `data-line-start` names the number of the first line, and `data-highlight` names the lines to highlight. The renderer gives them no meaning and writes them on `<pre>` as any other attribute of the block (C2-H-048), also where the block has a caption (C2-H-063); the writer and the HTML importer keep them as any other key. The fence opener takes them only in an attribute block (C2-B-254); bare words there, such as `showLineNumbers`, are further words (C2-B-122).

**C2-H-212** For a host that reads them, `data-line-start` is a decimal number without a leading zero, at least 1; without it, or with any other value, the gutter starts at 1. `data-highlight` is a list of items separated by commas, without spaces, each a line number or a range `N-M` of such numbers with N not greater than M, the shape of a `lines` range (C2-B-205). The numbers count the lines of the block from 1, whatever `data-line-start` says. Items may overlap and stand in any order, a line past the last line of the block is not highlighted, and a value outside this shape highlights no line. The renderer and lint check neither value.

**C2-H-213** A code include gives its child no line option of its own: the child carries the attribute line of the include (C2-N-042), so the gutter starts at the number the author writes, also where the selection starts later in the file, and `data-line-start=auto` is the text `auto`, no value of C2-H-212.

## Tables

**C2-H-055** A table is `<table>` with `<thead>`, one `<tbody>` for each body and `<tfoot>` for its groups. Each group tag stands on its own line and each row is one line: `<tr>`, its cells, `</tr>`. An empty group is not written.

**C2-H-056** A header cell is `<th>` and a data cell is `<td>`. Explicit `table_cell.scope` writes `scope` with its value; otherwise a head header uses `scope="col"` and another header uses `scope="row"`. In a body with `rowHeadColumns` N, a cell that starts in one of the first N columns is written as a header cell. `headerIds` writes a space-separated `headers` attribute in its listed order, and each id names a header cell.

**C2-H-057** A cell with a resolved alignment (C2-B-213) carries `style="text-align: VALUE;"`. A resolved vertical alignment adds `vertical-align: VALUE;` after it, one space apart, and stands alone where the cell has no horizontal alignment: `style="vertical-align: top;"`. A cell with no alignment on either axis carries no `style`. An authored `style` keeps its value and takes the declarations after it.

Example 71 (generated)

::: compare

```carve
{valigns="middle"}
| a |
|{?v style="color: red;"} b |
```

```html
<table>
  <tbody>
    <tr><td style="vertical-align: middle;">a</td></tr>
    <tr><td style="color: red; vertical-align: bottom;">b</td></tr>
  </tbody>
</table>
```

:::

**C2-H-058** `rowspan` and `colspan` are written only from the counts of the cell and only for a count above 1, so an authored key of either name on a cell is never written: the span marks alone shape the grid, as in 0.1. A cell that a span covers is not written.

The authored keys stay in the tree and give no span; the class is written (C2-H-058).

Example 72 (unverified)

::: compare

```carve
|{rowspan=2} a |{ColSpan=3 .wide} b |
| c | d |
```

```html
<table>
  <tbody>
    <tr><td>a</td><td class="wide">b</td></tr>
    <tr><td>c</td><td>d</td></tr>
  </tbody>
</table>
```

:::

**C2-H-061** The caption of a table is `<caption>`, the first child of `<table>`. The attributes of the table stay on `<table>`.

Example 12 (generated)

::: compare

```carve
|= Name |={>} Price |
| tea   | 2         |
^ Table #: Drinks
```

```html
<table>
  <caption>Table 1: Drinks</caption>
  <thead>
    <tr><th scope="col">Name</th><th scope="col" style="text-align: right;">Price</th></tr>
  </thead>
  <tbody>
    <tr><td>tea</td><td style="text-align: right;">2</td></tr>
  </tbody>
</table>
```

:::

**C2-H-152** A table with at least one column that has a `width` writes `<colgroup>` after its caption and before its first group, with one `<col>` per column. A column with a width carries `style="width: P%;"`, where P is the width times 100 written as a decimal number without trailing zeros, so `0.305` gives `30.5%` and `0.25` gives `25%`. A column without a width is a bare `<col>`. A table where no column has a width has no `<colgroup>`.

**C2-H-153** `aligns`, `valigns`, `widths`, `header-rows`, `footer-rows`, `body-rows`, `body-header-rows` and `body-header-cols` on a table are never written as HTML attributes, whether the table consumed the key or kept it in `attrs` (C2-B-227). `header-cols` on a pipe table or a delimited table is written as an ordinary attribute (C2-B-214).

**C2-H-200** A cell whose children are not one `cell_paragraph` holds the blocks of an imported or supplied tree (C2-A-091), and each `paragraph` among them is written with `<p>`. A cell of one paragraph stays on the line of its row: `<td><p>c</p></td>`. Any other such cell is written as a list item with more blocks is (C2-H-007): a first paragraph on the line of the cell tag, every other block on its own line one level deeper than the row, and the closing cell tag on its own line at the indent of the row, after which the row goes on.

## Captions and figures

**C2-H-062** An image paragraph, a code block, a quote or a math block that carries a caption (C2-A-082) is written as `<figure>` around the block and then `<figcaption>` with the caption. The tree has no node for this `<figure>`. With `sourceLines` on it carries the line the block starts on, and the element of the block inside it the line of the block's own opening markup, after its attribute lines.

**C2-H-063** The `attrs`, `lang` and `dir` of such a block are written on its `<figure>`, its id included (C2-A-183). The block inside carries only what it generates itself, so a captioned block image is the bare `<img>` (C2-H-020). The line options of a code block (C2-H-211) are the exception: the class `line-numbers` and the keys `data-line-start` and `data-highlight` stay on its `<pre>` and are not written on the `<figure>`. C2-X-082 adds the keys `alt` and `inline` for a code block that an extension claims.

**C2-H-064** A figure group is `<figure class="carve-figure-group">`. Each panel in it (C2-A-084) is `<figure class="carve-figure-panel">` in place of the `<figure>` of C2-H-062, and the caption of the group is the last child of the group. A table panel is wrapped too: the panel figure holds the `<table>`, which keeps its caption as `<caption>` (C2-H-061) and has no `<figcaption>`.

**C2-H-065** A caption holds blocks (C2-A-081). A caption with one paragraph, which is every parsed caption, writes that paragraph bare inside `<figcaption>` or `<caption>`, and line breaks in it are soft breaks, written as `softBreak` says (C2-H-203). In a supplied caption with several blocks every paragraph gets `<p>`.

**C2-H-066** The caption number mark `#` in a caption is replaced by the number of the caption in its sequence. The sequences, the label word that selects one, and the numbering of equations are as in 0.1. C2-B-207, C2-B-208 and C2-H-149 to C2-H-151 state them. A panel caption takes no number. The number mark of a caption that takes no number, such as the caption of a panel, is written as the character `#`.

**C2-H-067** With `roundtrip` off the number is plain text. With it on, the number is wrapped in `<span data-carve-caption-number>`.

**C2-H-068** `caption.short` is not written to HTML (C2-A-175).

Example 13 (generated)

::::: compare

````carve
{#fig-sun}
![a](x.png)
^ Figure #: The sun

{#l1}
```js
x
```
^ Listing #: Code

> q
^ Someone

{#e1}
$$`E=mc^2`
^ Equation #: Mass

See </#fig-sun>, </#l1>, </#e1> and </#none>.
````

```html
<figure id="fig-sun">
  <img src="x.png" alt="a">
  <figcaption>Figure 1: The sun</figcaption>
</figure>
<figure id="l1">
  <pre><code class="language-js">x
</code></pre>
  <figcaption>Listing 1: Code</figcaption>
</figure>
<figure>
  <blockquote><p>q</p></blockquote>
  <figcaption>Someone</figcaption>
</figure>
<figure id="e1">
  <p><span class="math display" role="math">\[E=mc^2\]</span></p>
  <figcaption>Equation 1: Mass</figcaption>
</figure>
<p>See <a href="#fig-sun">Figure 1</a>, <a href="#l1">Listing 1</a>, <a href="#e1">Equation 1</a> and &lt;/#none&gt;.</p>
```

:::::

Example 14 (generated)

::: compare

```carve
::: figure
![a](a.png)
^ (a) First

![b](b.png)
^ (b) Second
:::
^ Figure #: Both
```

```html
<figure class="carve-figure-group">
  <figure class="carve-figure-panel">
    <img src="a.png" alt="a">
    <figcaption>(a) First</figcaption>
  </figure>
  <figure class="carve-figure-panel">
    <img src="b.png" alt="b">
    <figcaption>(b) Second</figcaption>
  </figure>
  <figcaption>Figure 1: Both</figcaption>
</figure>
```

:::

**C2-H-149** Each sequence key (C2-B-208) has its own count, from 1, in the order of C2-H-170. Each caption with a mark takes the next number of the sequence of its key. The label words are not a closed list: `Figure`, `Table`, `Listing` and `Equation` have no special meaning, the block under the caption does not select the sequence, and `Fig.`, `figure` and `Figure` count apart. The number is written in place of the mark as a decimal number, and the rest of the caption is written as it stands. A caption without a mark is written as it stands and takes no number.

**C2-H-150** The captions and numbered equations of footnote bodies take their numbers after those of the document body, in the order of the footnote numbers. One in an unused footnote definition takes none.

**C2-H-170** Captions and numbered equations of one key are counted in document order, a node before the nodes inside it, the document body first and then the footnote bodies (C2-H-150): the caption of a table takes its number before an equation in a cell of that table.

**C2-H-151** In a supplied tree, a display `math` node that carries `numberPrefix` takes the next number of the sequence whose key is its `numberPrefix`, counted together with the captions of that key. The number is written after the math element as ` <span class="equation-number">PREFIX N</span>`. Inline math takes no number. A display math node inside a block or a `figure_group` whose caption has a mark takes no number of its own: the nearest such caption around it owns the number. `numberPrefix` has no source spelling, so a parsed tree holds no numbered equation, and `^ Equation #` numbers a caption.

Example 26 (generated)

::: compare

```carve
![a](a.png)
^ Figure #: One

![b](b.png)
^ *Figure* #. Two # more

![c](c.png)
^ Fig. # Three

![d](d.png)
^ figure #: Four

![e](e.png)
^ Figure \#5
```

```html
<figure>
  <img src="a.png" alt="a">
  <figcaption>Figure 1: One</figcaption>
</figure>
<figure>
  <img src="b.png" alt="b">
  <figcaption><strong>Figure</strong> 2. Two # more</figcaption>
</figure>
<figure>
  <img src="c.png" alt="c">
  <figcaption>Fig. 1 Three</figcaption>
</figure>
<figure>
  <img src="d.png" alt="d">
  <figcaption>figure 1: Four</figcaption>
</figure>
<figure>
  <img src="e.png" alt="e">
  <figcaption>Figure #5</figcaption>
</figure>
```

:::

Example 27 (generated)

::: compare

```carve
See[^a].

![a](a.png)
^ Table #: Body

[^a]: Note.

    | x |
    ^ Table #: In the note

[^b]: Unused.

    | y |
    ^ Table #: Never
```

```html
<p>See<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a>.</p>
<figure>
  <img src="a.png" alt="a">
  <figcaption>Table 1: Body</figcaption>
</figure>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>Note.</p>
      <table>
        <caption>Table 2: In the note</caption>
        <tbody>
          <tr><td>x</td></tr>
        </tbody>
      </table>
      <p><a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

A table panel stands in a panel figure like the image panel, and keeps its own `<caption>` (C2-H-064).

Example 38 (unverified)

::: compare

```carve
:::: figure
![a](a.png)
^ First

| t |
^ Second
::::
```

```html
<figure class="carve-figure-group">
  <figure class="carve-figure-panel">
    <img src="a.png" alt="a">
    <figcaption>First</figcaption>
  </figure>
  <figure class="carve-figure-panel">
    <table>
      <caption>Second</caption>
      <tbody>
        <tr><td>t</td></tr>
      </tbody>
    </table>
  </figure>
</figure>
```

:::

## Comments, frontmatter and definitions

**C2-H-069** A comment renders nothing in every form: line, block and braced. The whitespace around a braced comment stays as written. A *comment line* of a paragraph or another leaf, a line that holds nothing but comments of any form and spaces, takes one of the two line breaks around it with it: the break behind it is not written, or the break before it when the content ends with the comment. The test is made in each list of inline children on its own, also in the children of an inline node such as a strong span: a line of that list is what stands between two of its breaks, and the end of the list counts as the end of the content. The tree keeps both breaks.

**C2-H-070** With `roundtrip` off, the following rule applies. Every frontmatter node, leading or later and whether keyed or unkeyed, renders nothing. With `roundtrip` on, a document child writes a template (C2-H-226). Its attributes stay off the element and create no HTML id. An id on it is no link or cross-reference target (C2-A-218).

**C2-H-071** A link definition and an abbreviation definition render nothing, except that with `roundtrip` on a run of abbreviation definitions writes a template (C2-H-178). A footnote definition renders only through the footnote section (C2-H-089).

Example 15 (generated)

::: compare

```carve
a %% c

{% only %}

%%%
block
%%%

b {% mid %} c
```

```html
<p>a</p>
<p>b  c</p>
```

:::

The line `%% c` holds only a comment within the children of the strong span, so the break behind it is not written (C2-H-069).

Example 47 (unverified)

::: compare

```carve
a
{*x
%% c
*} b
```

```html
<p>a
<strong>x
</strong> b</p>
```

:::

**C2-H-133** An include directive that was not expanded is an `include` node (C2-A-181). It renders as a paragraph that holds the directive as text, written bare or with `<p>` as a `paragraph` node at its place would be (C2-H-006, C2-H-007, C2-H-034, C2-H-040): `{{`, a space, the path as C2-H-171 writes it, the section, the options in the order of C2-W-058 and the entries of `invalid` as the tree holds them, each after one space, a space and `}}`. An unexpanded include that has a caption is never written bare: its paragraph and the paragraph of the caption (C2-N-074) each get `<p>` on lines of their own. It is reported with the code `include-unresolved`. An include is unexpanded when no resolver was given or when its expansion failed (C2-N-061); an expanded include writes its children and nothing else (C2-N-075).

An unexpanded include that is the first block of a tight item is written bare, as a paragraph there is.

Example 64 (unverified)

::: compare

```carve
- {{ a.crv }}
- b
```

```html
<ul>
  <li>{{ a.crv }}</li>
  <li>b</li>
</ul>
```

:::

Reported: `include-unresolved`.

With a caption the include is not bare, and the caption follows as one more paragraph. 0.1 read the caret line as text (U-360).

Example 70 (unverified)

::: compare

```carve
- {{ a.txt @code }}
  ^ cap
- b
```

```html
<ul>
  <li>
    <p>{{ a.txt @code }}</p>
    <p>cap</p>
  </li>
  <li>b</li>
</ul>
```

:::

Reported: `include-unresolved`.

**C2-H-171** When an unexpanded include is written, a path that holds a space, a tab, `#`, `@`, `}`, `"` or `“` stands in double quotes, with a backslash before each `"` and `\` in it, as the writer writes it (C2-B-202, C2-W-058), so the text reads back as the same directive. An option value that holds a space, a tab, `@` or `}` stands in double quotes, and every other value stands bare. The value is the one the tree holds. An invalid option is written as the source spelled it (C2-A-181), so `@cols:"a,,b"`, which is no list of names (C2-B-205), stays `@cols:"a,,b"`. A `cols` list of names is written as its names joined by commas in one pair of double quotes; the tree keeps no quotes (C2-A-181). The writer does the same (C2-W-058). A value that starts with a double or a single quote is written in double quotes too, since bare it would read as the start of a quoted value (C2-B-204).

**C2-H-214** A snippet definition renders nothing. A snippet use renders the copy that the expansion put at its place (C2-N-091): an inline use the nodes of the copy, inside a `<span>` that carries the definition's attributes when it has any, and a block use one `<p>` that holds the copy and carries those attributes. A use that was not expanded renders its source spelling `{{ $name }}` as text, a block use inside a `<p>` (C2-N-093). The `<p>` of a block use, expanded or not, is the element of the `snippet_use` and carries the line the use starts on under C2-H-016; the nodes of the copy carry none (C2-A-158). The copy renders as the same nodes elsewhere would: a link in a copy that stands in link text is unwrapped (C2-H-081), and a note mark in it moves behind the outermost link (C2-H-088).

## Inline elements

**C2-H-072** The inline nodes map to elements as follows.

| Node | HTML |
|---|---|
| `emphasis` | `<em>` |
| `strong` | `<strong>` |
| `underline` | `<u>` |
| `strike` | `<s>` |
| `highlight` | `<mark>` |
| `superscript` | `<sup>` |
| `subscript` | `<sub>` |
| `insert` | `<ins>` |
| `delete` | `<del>` |
| `span` | `<span>` |
| `math` | `<span class="math inline" role="math">\(...\)</span>`, or `math display` with `\[...\]` |
| `critic_comment` | `<span class="critic-comment">` |

**C2-H-073** A replacement is a `delete` followed by an `insert` (C2-A-097) and renders as `<del>` directly followed by `<ins>`, with no wrapper.

**C2-H-074** Emphasis and strong nest in the tree order: `<strong><em>` or `<em><strong>`, as written (C2-A-096).

**C2-H-075** A span with one of the keys `abbr`, `time` or `kbd` is written as the element of that name in place of `<span>`. A value of `abbr` becomes `title` and a value of `time` becomes `datetime`, each only when it is not empty, so `[x]{time}` and `[x]{time=""}` are `<time>x</time>`; a value of `kbd` is dropped. Several keys nest in the fixed order `abbr`, `time`, `kbd` from inside out, and the remaining attributes go on the outermost element. An authored `title` or `datetime` wins over the derived one. The three keys match in lower case only: a key in another case, `KBD` or `Abbr`, is an ordinary attribute, so `[x]{KBD}` is `<span KBD="">x</span>` (C2-H-013). As in 0.1 (CARVE-P10-003 to CARVE-P10-007).

**C2-H-076** The names `samp`, `var`, `cite`, `dfn` and `q` are not core. Without their extension, `[x]{samp}` is a span with the attribute `samp=""`. The registered `carve.semanticSpan` extension gives `q` the quote rendering and the valued `cite` exception of C2-X-066. An unqualified inline extension with no renderer is `<span class="ext-NAME">` around its content. The core never turns an extension name into an element name. In 0.2.0 an extension may give qualified `inline_extension` and `block_extension` nodes. A matching renderer returns structured output, which the host checks and writes under C2-X-034. An unknown optional extension renders through its fallback, inside an element that carries the node's attributes where it has any (C2-X-035), and is reported with the code `extension-fallback-rendered`.

**C2-H-218** An unqualified leaf extension with no renderer is `<div class="ext-NAME">` around its label as inline content, on its own line as a block. The class `ext-NAME` comes before the classes of its attributes, as on an inline extension (C2-H-076). An empty label gives an empty element: `::embed[]` is `<div class="ext-embed"></div>`.

**C2-H-077** A math block is a paragraph that holds nothing but one display math span. The fact is set when the paragraph closes (C2-B-158, C2-B-198) and is the mark `role: "math"` (C2-A-184), as for a block image. It is written as `<p>` around the display form of C2-H-072, and it takes a caption (C2-H-062).

**C2-H-078** A smart-punctuation node is written as its glyph. With `smartTypography` off it is written as its `source` (C2-A-098).

Example 16 (generated)

::: compare

```carve
Press [Tab]{kbd} for [HTML]{abbr="HyperText Markup Language"} at [noon]{time="12:00" #t}.

"q" -- a --- b ... --> (tm)
```

```html
<p>Press <kbd>Tab</kbd> for <abbr title="HyperText Markup Language">HTML</abbr> at <time datetime="12:00" id="t">noon</time>.</p>
<p>“q” – a — b … → ™</p>
```

:::

Example 77 (unverified)

::: compare

```carve
[x]{time} and [y]{abbr=""}
```

```html
<p><time>x</time> and <abbr>y</abbr></p>
```

:::

A semantic key in another case is an ordinary attribute, beside a semantic key or alone.

Example 80 (unverified)

::: compare

```carve
[x]{KBD} and [y]{abbr="a" ABBR="b"}
```

```html
<p><span KBD="">x</span> and <abbr title="a" ABBR="b">y</abbr></p>
```

:::

**C2-H-142** Three shapes reach the renderer only in a supplied tree (C2-A-175). `small_caps` is `<span class="smallcaps">` around its content. `ruby` is `<ruby>` that holds, for each pair, the base, then `<rp>(</rp>`, `<rt>` around the annotation and `<rp>)</rp>`. A `section` node is `<section>` around its blocks, indented like every container.

**C2-H-210** The revision keys `author` and `datetime` (C2-I-063) map on three nodes. On `<ins>` and `<del>`, `author` is written as `data-author`, and `datetime` and `cite`, which are HTML attributes of these elements, are written as they are. On the span of a `critic_comment`, `author` and `datetime` are written as `data-author` and `data-datetime`. Each keeps its place among the attributes. An authored `data-author` or `data-datetime` wins over the derived one, which is then not written (C2-H-013). The keys match in lower case only. On every other node they are ordinary attributes.

## Links, images and references

**C2-H-079** A link is `<a href="URL">` around its content, with `title` when it has one. An autolink is a link whose content is its body as written. The destination of an email autolink is `mailto:` followed by the address, and its content is the address.

**C2-H-080** An image is `<img src="URL" alt="ALT">`, with `title` when it has a tooltip. `alt` is written empty for a decorative image and not at all for an image whose alt text is unknown, which has neither `alt` nor `decorative` (C2-A-115): an empty `alt` says that the image is decorative, and only a missing one says that no text alternative is known. `<img src="x">` is the unknown state. A supplied image without `src` writes `src=""`. A `longDescription` writes its blocks as visible HTML after the block that contains the image. This keeps block elements outside a paragraph and needs no generated id or reference.

**C2-H-081** A direct link, a reference link, or an autolink inside link text is unwrapped: its content is written and its anchor is not (C2-A-111). A resolved cross-reference inside link text writes its generated plain text without an anchor. A mention or tag with a `social` URL inside link text writes its inert span instead of an anchor. These rules apply at every depth of the link text. An unresolved reference or cross-reference writes its ordinary text. Raw HTML, trusted symbol values, and extension renderer output remain verbatim; the core does not inspect anchors supplied by those payloads. A core citation group writes text and makes no anchor.

**C2-H-082** A destination that `urlPolicy` denies is written as the empty string, and the element stays: `<a href="">`. The denial is reported as the render loss `destination-denied`.

**C2-H-083** A link reference resolves against the link definitions, then against the headings (C2-I-081, C2-I-084). A reference that a heading resolves is `<a href="#ID">` with the id of that heading. The first matching heading in document order wins.

**C2-H-085** An unresolved full or collapsed reference renders its brackets and label as literal text: `[`, rendered children, `]`, then `[key]` for `refForm: "full"` or `[]` for `refForm: "collapsed"`. An image adds `!` and uses its `alt` as text. No source form is rebuilt for the children. A footnote reference or inline footnote among them keeps its ordinary meaning. A shortcut of parsed source has a matching definition and never reaches this rule (C2-I-072); an unresolved shortcut of a supplied tree (C2-A-213) renders `[`, its rendered children and `]`, with no label after them. The attribute blocks glued to the reference follow its text as one brace block in the fixed order (C2-I-085, C2-H-139), for a render of source and of a supplied tree alike.

**C2-H-086** An unresolved footnote reference renders as the text `[^key]`, and an unresolved cross-reference as the text `</#key>`.

Example 17 (generated)

::: compare

```carve
# Intro

See [Intro][] and [x][nope] and ![i][nope] and [^zz].

[a](javascript:alert(1)) and <https://example.org>
```

```html
<section id="Intro">
  <h1>Intro</h1>
  <p>See <a href="#Intro">Intro</a> and [x][nope] and ![i][nope] and [^zz].</p>
  <p><a href="">a</a> and <a href="https://example.org">https://example.org</a></p>
</section>
```

:::

Reported: `destination-denied`.

In 0.1 the full form did not reach the heading lookup and stayed text.

Example 18 (unverified)

::: compare

```carve
# Intro

See [the intro][Intro].
```

```html
<section id="Intro">
  <h1>Intro</h1>
  <p>See <a href="#Intro">the intro</a>.</p>
</section>
```

:::

The children of an unresolved reference are rendered, and its brackets, its label and its attribute block are text. In 0.1 the whole reference was written as typed.

Example 19 (unverified)

::: compare

```carve
See [*a*][nope]{.c #i} and [/b/][].
```

```html
<p>See [<strong>a</strong>][nope]{#i .c} and [<em>b</em>][].</p>
```

:::

**C2-H-139** An attribute block that is attached to an unresolved reference is written after it as text, as one brace block in the fixed order: id, classes, language, keys. A key with an empty value is written as its name alone. A value that holds whitespace, `"`, `'`, a backslash, `|` or `}` stands in double quotes, with a backslash before each `"` and each backslash in it; every other value stands bare.

**C2-H-141** The attributes of a link definition are merged into every link and image that resolves through it. The classes of the definition come first and the classes of the reference follow. An id, a language and a key of the reference win over those of the definition. The language of either side is its language part or, without one, its `lang` key, also an empty one: a definition `{:en}` and a reference `{lang=fr}` give `lang="fr"`. The keys of the definition that the reference does not carry come first, in the definition's order, then the keys of the reference in its order: a definition `{j=2 k=1}` and a reference `{m=4 j=3}` give `k="1" m="4" j="3"`.

## Footnotes

**C2-H-087** Footnotes are numbered from 1 in the order of their first reference in the document. A labeled footnote and an inline footnote share the one sequence. A later reference to the same label reuses its number. References in the body of the document are numbered first, in document order; references that stand inside a note are numbered after them, note by note in the order of the notes' numbers.

A footnote reference in the title of a div is reached before the children of the div, as in the source (C2-A-025).

Example 56 (unverified)

::: compare

```carve
::: note "[^a]"
[^b]
:::

[^a]: A
[^b]: B
```

```html
<aside class="admonition note" aria-labelledby="adm-1">
  <p class="admonition-title" id="adm-1"><a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a></p>
  <p><a id="fnref2" href="#fn2" role="doc-noteref"><sup>2</sup></a></p>
</aside>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>A<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn2">
      <p>B<a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-088** A footnote reference or inline footnote writes its note mark as `<a id="fnrefN" href="#fnN" role="doc-noteref"><sup>N</sup></a>`. The second and later references to one note have the ids `fnrefN-2`, `fnrefN-3`, and so on, each suffixed when taken (C2-H-202). An id the author wrote on a reference replaces the generated one, and the backlink of the note points to it. When a note mark occurs anywhere in the text of a direct or reference link, including inside an inline descendant, nothing is written at its place. The marks are written directly after the closing `</a>` of the outermost rendered link in source order. The footnote and inline footnote nodes stay at their places in the tree, and the backlinks point to the moved marks. An image's alternative text and every other plain text rendering are unchanged. A cross-reference has generated plain text and no inline children that can hold a note mark. A heading's generated id is on its heading or section element, not on an enclosing anchor, so a link inside a heading follows this rule as elsewhere.

**C2-H-089** The footnotes are written in one section: `<section role="doc-endnotes" aria-label="LABEL">`, then `<hr>`, then `<ol>` with one `<li id="fnN">` per note in number order, its id suffixed when taken (C2-H-202). LABEL is the `endnotes` string of `labels`.

**C2-H-202** The ids of C2-H-088 and C2-H-089 take part in the uniqueness of C2-H-024. They are allocated after every other generated id (C2-H-024, C2-H-025, C2-H-156, C2-H-158), reference by reference in the order of C2-H-087: a reference that introduces note N allocates `fnN` and then its own id, and a later reference to note N allocates its own id. An id that is already taken gets the suffix `-2`, then `-3`, until it is free, so a taken `fnref1-2` becomes `fnref1-2-2`. The `href` of the reference and the backlinks of the note use the final id. An id the author wrote on a reference is reserved first like every authored id and is kept. 0.1 left these ids out, so an authored id or a heading slug could duplicate them.

Example 85 (unverified)

::: compare

```carve
a^[x] and b[^n]{#fn1}

[^n]: y
```

```html
<p>a<a id="fnref1" href="#fn1-2" role="doc-noteref"><sup>1</sup></a> and b<a id="fn1" href="#fn2" role="doc-noteref"><sup>2</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1-2">
      <p>x<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn2">
      <p>y<a href="#fn1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

Example 86 (unverified)

::: compare

```carve
a^[x]{#fnref2} b^[y]
```

```html
<p>a<a id="fnref2" href="#fn1" role="doc-noteref"><sup>1</sup></a> b<a id="fnref2-2" href="#fn2" role="doc-noteref"><sup>2</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>x<a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn2">
      <p>y<a href="#fnref2-2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-090** The body of an inline footnote is one paragraph.

Example 66 (generated)

::: compare

```carve
a[^n]

[^n]: ![a][nope]
```

```html
<p>a<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>![a][nope]<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-091** The backlinks are appended to the last block of the note that renders something when that block is written as `<p>`, and otherwise stand in a paragraph of their own. The blocks of an expanded include count in its place, recursively (C2-N-075), and an unexpanded include is written as `<p>` (C2-H-133), so the backlinks close its paragraph, or the paragraph of its caption when the caption renders something (C2-N-074). A note with one reference has one backlink, `<a href="#fnrefN" role="doc-backlink" aria-label="LABEL">↩</a>`, where LABEL is the `footnoteBacklink` label (C2-H-125). A note with several has one per reference, each with `<sup>K</sup>` after the glyph and `LABEL K` as its label, joined by one space.

A comment after the last paragraph renders nothing and does not move the backlinks; a block image is no `<p>`, so they take a paragraph of their own.

Example 61 (generated)

::: compare

```carve
a[^n]

[^n]: ![a](x.png)
```

```html
<p>a<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <img src="x.png" alt="a">
      <p><a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-092** A footnote definition that no reference uses is not written.

**C2-H-093** The section stands at the end of the document, after the last block, unless a `footnotes` directive places it (C2-H-158). As in 0.1 (CARVE-P9-073).

**C2-H-094** With no numbered footnote in the document, no section is written. A note whose every reference is degraded (C2-H-165) or stands in a note that is not written is not written, and with no note left no section is written, as in 0.1.

Example 20 (generated)

::: compare

```carve
a[^n] b^[inline *x*] c[^n]

After.

[^n]: Note.

    More.
```

```html
<p>a<a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a> b<a id="fnref2" href="#fn2" role="doc-noteref"><sup>2</sup></a> c<a id="fnref1-2" href="#fn1" role="doc-noteref"><sup>1</sup></a></p>
<p>After.</p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>Note.</p>
      <p>More.<a href="#fnref1" role="doc-backlink" aria-label="Back to reference 1">↩<sup>1</sup></a> <a href="#fnref1-2" role="doc-backlink" aria-label="Back to reference 2">↩<sup>2</sup></a></p>
    </li>
    <li id="fn2">
      <p>inline <strong>x</strong><a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

Example 33 (unverified)

::: compare

```carve
[see *this[^a]* and ^[inline] page[^b]](/u)

[^a]: A
[^b]: B
```

```html
<p><a href="/u">see <strong>this</strong> and  page</a><a id="fnref1" href="#fn1" role="doc-noteref"><sup>1</sup></a><a id="fnref2" href="#fn2" role="doc-noteref"><sup>2</sup></a><a id="fnref3" href="#fn3" role="doc-noteref"><sup>3</sup></a></p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1">
      <p>A<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn2">
      <p>inline<a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn3">
      <p>B<a href="#fnref3" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

## Cross-references and abbreviations

**C2-H-095** A cross-reference resolves against the ids of headings, of numbered captions and of the panels of a figure group whose caption is numbered (C2-A-084), under NFC and without case folding (C2-I-097). The id of a numbered caption or of a panel is the `attrs.id` of the block that carries it.

**C2-H-096** A resolved cross-reference is `<a href="#ID">` around generated text. For a heading the text is the plain text of the heading. For a numbered caption it is the label word and the number, such as `Figure 1`. For a panel it is the label word and the number of its group and the letter of the panel in panel order, `a` to `z`, then `aa`, `ab` and so on, such as `Figure 1a`, as in 0.1. With `xrefDisplay` off, or with no `display` on the `xref`, this is the text for every resolved cross-reference. With `xrefDisplay` on, `display: "number"` selects the default numbered text of a caption or panel; `display: "title"` selects the plain text of the target caption with its label word, number mark and adjacent punctuation removed; and `display: "full"` selects the numbered text followed by `: ` and that title when the title is nonempty. The first top-level caption number mark counts even when it is in a later caption block; title selection removes that mark, its label word in that block and adjacent punctuation, keeps the text of earlier blocks and joins blocks with one space. For a panel, the target caption is the panel's own caption and, when it has no number mark, its plain text is used without dropping an initial word or punctuation; an absent caption has an empty title. For a heading, `title` and `full` select its plain text, and `number` also selects that text because core headings have no number. `display: "page"` always selects the default text: page numbers belong to paged bridges. The title is derived from the caption's inline content by C2-H-143, with one space for each block boundary, and HTML escaping and the derived-text budget apply to the selected text as they do to the default text. The display field is kept in the tree; source syntax does not set it (C2-A-116).

Example 76 (unverified)

::: compare

```carve
{#fig-x}
::: figure
{#fig-x-a}
![a](a.png)
^ Before

{#fig-x-b}
![b](b.png)
^ After
:::
^ Figure #: Both

See </#fig-x-b> and </#fig-x>.
```

```html
<figure id="fig-x" class="carve-figure-group">
  <figure id="fig-x-a" class="carve-figure-panel">
    <img src="a.png" alt="a">
    <figcaption>Before</figcaption>
  </figure>
  <figure id="fig-x-b" class="carve-figure-panel">
    <img src="b.png" alt="b">
    <figcaption>After</figcaption>
  </figure>
  <figcaption>Figure 1: Both</figcaption>
</figure>
<p>See <a href="#fig-x-b">Figure 1b</a> and <a href="#fig-x">Figure 1</a>.</p>
```

:::

**C2-H-098** An abbreviation node is `<abbr title="EXPANSION">` around the term.

**Exception C2-H-099** Inside a span that carries the `abbr` key an abbreviation node writes only its text, so no `<abbr>` nests in another.

Example 21 (generated)

::: compare

```carve
*[HTML]: HyperText Markup Language

HTML and *HTML* and `HTML`.
```

```html
<p><abbr title="HyperText Markup Language">HTML</abbr> and <strong><abbr title="HyperText Markup Language">HTML</abbr></strong> and <code>HTML</code>.</p>
```

:::

**C2-H-201** One render has a budget for derived text: `derived_text_bytes` of `data/limits.json`, 1,000,000 bytes, or `derived_text_factor`, 8, times the source length in UTF-8 bytes, whichever is more. The source length is the byte length of the source the renderer parsed; for a supplied tree it is the root's `srcByteLength` (C2-A-010), 0 where that is absent, and, for a tree read from JSON text, never more than the byte length of that text; a call given a tree as a value has no such text, and the cap does not apply. Snippet copies draw on it first, when the expansion admits them, before any document transform (C2-N-094). Abbreviation nodes written as `<abbr>` (C2-H-098) and resolved cross-references (C2-H-096) then draw on what remains, in the order the renderer writes them. An abbreviation costs the UTF-8 byte length of its expansion as the definition holds it, before escaping; a cross-reference costs the byte length of its generated text as written in HTML, after escaping. A node whose cost is more than what remains draws nothing and is written in its plain form: an abbreviation as its term, with no `<abbr>` and no `title`, and a cross-reference as `<a href="#ID">` around its key. A later node that fits what remains still draws on it. The first node of a render that does not fit reports `derived-text-budget` in the render-loss channel, once per render. A resolved cross-reference that a profile degrades (C2-H-165), on its own or inside a degraded node, draws on it in the same way, where its text is written: past the budget its degraded text is its key, as plain text. The source length is an input of the render beside the tree: tree equality skips `srcByteLength` (C2-A-162), so two equal trees with different lengths can render different HTML where the budget binds. A supplied tree without `srcByteLength` has the fixed budget of 1,000,000 bytes, whatever the length of its JSON text. A host may raise neither number. As in 0.1, which reported nothing.

## Mentions, tags and symbols

**C2-H-100** A mention is `<span class="mention"><strong>@NAME</strong></span>` and a tag is `<span class="tag"><strong>#NAME</strong></span>`. When `social` gives a URL for it, the element is `<a class="mention" href="URL">@NAME</a>` or `<a class="tag" href="URL">#NAME</a>`, with no `<strong>`, as in 0.1. Where a mention carries `label` (C2-A-101), the label replaces `@NAME`, inside `<strong>` in the span and directly inside `<a>` in the link.

**C2-H-101** A symbol whose name is in the `symbols` table is written as the table's value, verbatim. A symbol with no entry is written as its source, `:NAME:`. A symbol that carries attributes is wrapped in a `<span>` that carries them, around the value or the source.

Example 22 (generated)

::: compare

```carve
Hi @ann and #tag and :smile: and :kbd[Tab].
```

```html
<p>Hi <span class="mention"><strong>@ann</strong></span> and <span class="tag"><strong>#tag</strong></span> and :smile: and <span class="ext-kbd">Tab</span>.</p>
```

:::

A template gives the mention its link; the tag has no template and stays an inert span (C2-H-126).

Example 35 (unverified, `--social {"mentionUrl":"https://x.org/u/{name}"}`)

::: compare

```carve
@ann.b and #topic
```

```html
<p><a class="mention" href="https://x.org/u/ann.b">@ann.b</a> and <span class="tag"><strong>#topic</strong></span></p>
```

:::

A linked tag holds its text directly; the inert mention keeps its `<strong>`.

Example 79 (unverified, `--social {"tagUrl":"/t/{name}"}`)

::: compare

```carve
#news and @ann
```

```html
<p><a class="tag" href="/t/news">#news</a> and <span class="mention"><strong>@ann</strong></span></p>
```

:::

A linked mention is a link for the profile: `minimal` has no `link`, so the mention is its inert span (C2-H-167).

Example 36 (unverified, `--social {"mentionUrl":"https://x.org/u/{name}"}`, `--profile minimal`)

::: compare

```carve
@ann
```

```html
<p><span class="mention"><strong>@ann</strong></span></p>
```

:::

## State beyond the current block

A renderer that writes each block as soon as it is parsed needs the following state. Each clause names what has to be known before a byte of the affected element can be written.

**C2-H-102** *Definitions.* Link, footnote and abbreviation definitions stand anywhere at the top level, also after their uses. A streaming renderer buffers every leaf that holds a reference or, for abbreviations, every leaf, until the end of the document, unless the caller supplies the definitions in advance.

**C2-H-103** *Id collision counter.* The set of authored ids of the whole document is needed before the first generated id is final (C2-H-024), and every other generated id of the document before the first note id is final (C2-H-202). A streaming renderer buffers from the first heading without an authored id, or the first note mark, to the end of the document, or runs a first pass that collects the authored ids and allocates the generated ids.

**C2-H-104** *Forward references.* A heading reference, a cross-reference and a caption number in a cross-reference can point at a block further down. They resolve only at the end of the document.

**C2-H-105** *Footnotes.* The number of a note is known at its first reference (C2-H-087), but the ids of its mark and its `href` are final only when every id of C2-H-103 is known, so a reference outside link text can be written at once only when the definitions are known and a first pass has allocated the ids. A reference inside link text waits for the link's closing tag (C2-H-088). The note bodies and their backlinks are buffered to the place of the section, and a `::: footnotes` div above the last reference has to wait for the end.

**C2-H-106** *Tightness.* Whether a list is loose is known only when the list closes (C2-B-191). A streaming renderer buffers each top-level list as a whole, because the first item's `<p>` depends on a blank line that may follow the last item but one.

**C2-H-107** *Captions.* A caption line follows its block (C2-B-146), and it decides whether a `<figure>` wraps the block and whether a table has a `<caption>` as its first child. A streaming renderer holds back each image, table, code block, quote, math block and figure group until the next line is read.

**C2-H-108** *Sections.* A section closes at the next heading of the same or a lower level number, or at the end. Its opening tag needs only the heading, so sections need a stack and no buffer.

**C2-H-109** *Description wrapping.* Whether the first paragraph of a description is bare is known only when the description closes (C2-H-040).

**C2-H-110** *Task lists and table groups.* The `task-list` class and the head and the foot of a table are known when the list or the table closes.

**C2-H-111** A renderer may buffer more than these clauses require. Its output has to equal the output of a renderer that works from the finished tree. 0.2.0 defines no streaming renderer with weaker guarantees.

## Roundtrip carriers

**C2-H-112** With `roundtrip` on, the renderer adds attributes that carry tree facts HTML has no spelling for, and writes the abbreviation and snippet definitions as templates (C2-H-178, C2-H-216). The option adds the carriers, the carrier element of a raw span (C2-H-051) and the abbreviation templates, and changes no rendered text. It is off by default.

**C2-H-113** A carrier exists only for a fact the tree holds. A spelling that the sidecar holds has no carrier, and neither has a field that 0.2 deleted.

**C2-H-114** The carriers of 0.1 (CARVE-P10-015, CARVE-P10-016) and their fate in 0.2:

| Attribute | On | Carries | 0.2 |
|---|---|---|---|
| `data-marker` | `<ul>` | the bullet character, when it is not `-` | stays: `marker.char` is in the tree |
| `data-char` | `<hr>` | the character of a thematic break | goes: `thematic_break.marker` is deleted (C2-A-072) |
| `data-carve-explicit-id` | `<section>` or heading | the heading id was authored | stays |
| `data-carve-id-slot` | `<section>` | the place of the id among the heading's attributes | goes: `attrs.order` is deleted (C2-A-033) |
| `data-carve-generated-id` | `<section>` or heading | the heading id was generated | stays |
| `data-carve-source-level` | heading | the rendered element level minus the `headingShift` value N | new in 0.2 (C2-H-208); the 0.1 PHP engine wrote it for its heading shift |
| `data-carve-ref` | `<a>`, `<img>` | the key of a reference | stays; its value is the folded `key` |
| `data-carve-ref-collapsed` | `<a>`, `<img>` | the reference was written in the collapsed form | new in 0.2 (C2-H-140) |
| `data-carve-ref-shortcut` | `<a>`, `<img>` | the reference was written in the shortcut form | new in 0.2 (C2-H-140) |
| `data-carve-ref-attrs` | `<a>`, `<img>` | the attributes and the language that the definition of the reference merged into it | new in 0.2 (C2-H-224) |
| `data-carve-autolink` | `<a>` | the link is an autolink | stays |
| `data-carve-footnote-label` | the reference `<a>`, the note `<li>` | the footnote key | stays |
| `data-carve-inline-footnote` | the note `<li>` | the note is an inline footnote | stays |
| `data-carve-raw` | `<span>` | a raw span and its format | stays |
| `data-carve-escaped` | `<span>` | one escaped character | goes: `escaped_text` is not a node type (C2-A-041) |
| `data-carve-abbreviations` | `<template>` | a run of abbreviation definitions, as Carve source (C2-H-179) | stays; the text is no longer one definition per line |
| `data-carve-frontmatter` | `<template>` | a frontmatter block as Carve source (C2-H-226) | new in 0.2 |
| `data-carve-col-widths` | `<table>` | the dash widths of a separator row | goes: the separator row is cut and `table.separatorWidths` is deleted |
| `data-carve-label` | `<pre>` | the label of a code fence | stays |
| `data-carve-tight` | `<ul>`, `<ol>` | the list is tight | stays; written on every tight list (C2-H-138) |
| `data-carve-loose` | `<ul>`, `<ol>` | the list is loose | new in 0.2; written on every loose list with two or more items (C2-H-138) |
| `data-carve-xref` | `<a>` | the link is a cross-reference | stays |
| `data-carve-caption-number` | `<span>` | the caption number mark | stays |
| `data-carve-div` | `<div>` | a div with no other attribute written, `data-source-line` included | stays |
| `data-carve-line-block` | `<div>` | a line block | stays |
| `data-carve-substitution` | `<span>` | a substitution node | goes: a replacement is a `delete` and an `insert` (C2-A-097) |
| `data-carve-snippet` | the root element of a snippet copy, or a `<span>` around it | an expanded snippet use, its ordinal, mode and name | new in 0.2 (C2-H-215) |
| `data-carve-snippet-mark` | the reference `<a>` | a note mark moved out of a snippet copy | new in 0.2 (C2-H-215) |
| `data-carve-snippet-scope` | an element with `data-carve-snippet`, `<template>` | the snippet came from an included file | new in 0.2 (C2-H-215) |
| `data-carve-snippets` | `<template>` | a run of snippet definitions, as Carve source (C2-H-216) | new in 0.2 (C2-H-216) |
| `data-carve-src` | none | reserved, never written | stays reserved |

Five carriers go: `data-char`, `data-carve-id-slot`, `data-carve-escaped`, `data-carve-col-widths` and `data-carve-substitution`.

**C2-H-115** The reserved names are the 26 names of this table that stay, are new or stay reserved: 15 stay, 10 are new, and `data-carve-src` stays reserved. The set is a list, not a prefix: another `data-carve-` name is an ordinary authored attribute.

**C2-H-116** An authored attribute with a reserved name is dropped on every element, with `roundtrip` on or off, and reported as the render loss `carrier-attribute-dropped`. The attribute line of a definition inside an abbreviation template (C2-H-179) is text and not an attribute of an element: it keeps every key it holds, a reserved name included.

In 0.1 the attribute passed through when `roundtrip` was off.

Example 59 (unverified)

::: compare

```carve
[<img src=x onerror=alert(1)>]{data-carve-raw=html}
```

```html
<p><span>&lt;img src=x onerror=alert(1)&gt;</span></p>
```

:::

Reported: `carrier-attribute-dropped`.

**C2-H-117** A presence carrier is written as the bare attribute name, with no value. A reader takes the name as presence and does not compare a value.

**C2-H-119** The quote form, the form of a hard-break block, the numbering form of an ordered list, continuation rows, the table form, the declared head count of a delimited table and the verbatim text of a reference are sidecar facts (C2-L-016 to C2-L-023, C2-L-057) and have no carrier. Source that is imported back from HTML is written with the defaults of C2-L-030 to C2-L-041.

**C2-H-120** The HTML importer is part of 0.2.0. It reads the 25 carriers of C2-H-115, the abbreviation, frontmatter and snippet templates among them, and the reserved name `data-carve-src`, as the section "Import" states (CARVE-P10-017, CARVE-P10-021), and maps every other element and attribute as `import-html.md` states.

The 0.1 engine writes three of these carriers with the value `1`. The expected output has the bare names of C2-H-117.

Example 23 (unverified, `--roundtrip`)

::: compare

```carve
# H

[x][r] </#H> <https://example.org> a[^n] ^[inl]

:::
in
:::

[r]: /u
[^n]: N.
```

```html
<section data-carve-generated-id id="H">
  <h1>H</h1>
  <p><a href="/u" data-carve-ref="r">x</a> <a href="#H" data-carve-xref>H</a> <a href="https://example.org" data-carve-autolink>https://example.org</a> a<a id="fnref1" href="#fn1" role="doc-noteref" data-carve-footnote-label="n"><sup>1</sup></a> <a id="fnref2" href="#fn2" role="doc-noteref"><sup>2</sup></a></p>
  <div data-carve-div>
    <p>in</p>
  </div>
</section>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1" data-carve-footnote-label="n">
      <p>N.<a href="#fnref1" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn2" data-carve-inline-footnote>
      <p>inl<a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

**C2-H-138** `data-carve-tight` is written on every tight list, with no test on its items. `data-carve-loose` is written on every loose list with two or more items, also with no test on its items. A loose list with one item carries neither: C2-B-062 makes every one-item list tight, so its spacing does not survive an import (C2-H-195 row 23).

**C2-H-140** Under `roundtrip` a resolved reference written in the collapsed form carries the presence carrier `data-carve-ref-collapsed` beside `data-carve-ref`. A reference in the full form carries `data-carve-ref` alone. A shortcut reference carries the presence carrier `data-carve-ref-shortcut` beside `data-carve-ref`.

**C2-H-224** Under `roundtrip` a resolved reference whose definition has attributes or a `lang` (C2-H-141) carries `data-carve-ref-attrs` after its other reference carriers. Its value is the attributes and the language of the definition as one attribute block, spelled as C2-H-139 spells one: the definition, not the merge, so an id or a key that the reference overrides stays in it. A reader can then tell the attributes the definition gave the element from the reference's own (C2-H-225). A reference that resolves to a heading has no definition and carries none (C2-H-198).

Example 87 (unverified, `--roundtrip`)

::: compare

```carve
[a] and [b][a]{#i k=2}

{.c k=1}
[a]: /u
```

```html
<p><a href="/u" data-carve-ref="a" data-carve-ref-shortcut data-carve-ref-attrs="{.c k=1}" class="c" k="1">a</a> and <a href="/u" data-carve-ref="a" data-carve-ref-attrs="{.c k=1}" id="i" class="c" k="2">b</a></p>
```

:::

**C2-H-178** With `roundtrip` on, each maximal run of consecutive `abbreviation_def` nodes among the children of the document is written at the place of the run as one `<template data-carve-abbreviations>`. A node of any other type ends the run, a comment included, so two definitions with a comment between them give two templates. A template stands where the first definition of its run would stand, inside the section that holds that place when `sections` is on (C2-H-026). With `roundtrip` off a definition writes nothing (C2-H-071). A profile does not degrade an `abbreviation_def`, also one outside the profile (C2-H-165): the template is data and no presentation, so it is written under every profile, and the definition is not reported as degraded.

**C2-H-179** The text of the template is the run as the canonical writer spells it: each definition by C2-W-055, with its attribute line directly above it (C2-W-047), and one blank line between two definitions (C2-W-017). No line ending follows the last line. The text is escaped as text content (C2-H-002) and stands between `<template data-carve-abbreviations>` and `</template>` with nothing else around it. The start tag stands on its own line with the indent of its level (C2-H-005); every later line of the text starts at column 0, as a line break inside inline content does.

**C2-H-180** Every definition of the run is in the text, in tree order: one that no abbreviation uses and one whose key an earlier definition holds (C2-B-085) are written like every other one. The renderer neither drops nor merges a definition.

**C2-H-181** A definition that the writer cannot spell is in the text as the writer writes it, and the render reports the writer's loss entry (C2-W-117). An expansion that holds a line break is such a case: it is written with one space in place of each line break (C2-W-055), so the template still reads back as a run of definitions (C2-H-187).

**C2-H-226** With `roundtrip` on, each `frontmatter` child of the document writes one `<template data-carve-frontmatter>` at its place, inside the current heading section when sections are on. Its text is the complete Carve block as the writer spells it at that position (C2-W-052), from its attribute lines through the opener, value and closing delimiter. Only leading YAML without attributes has the bare opener. C2-H-179 governs escaping, indentation and the absence of a line ending after the closer. All attributes stay in the text, including an id, which remains a lookup key (C2-A-218). The template is data under every profile (C2-H-178). A block of an included file writes no template (C2-N-021). For a supplied block the writer cannot spell, the template holds the nearest spelling and the render reports the writer’s loss (C2-W-117, C2-W-124), as in C2-H-181. The recovery guarantee of C2-H-188 excludes both that writer loss and the loss of a literal carriage return in the template text (C2-H-195 row 1).

With `roundtrip` on, a run of two definitions gives one template, and the blank line between them is the one the writer puts between two blocks.

Example 42 (unverified, `--roundtrip`)

::: compare

```carve
*[HTML]: HyperText Markup Language
*[CSS]: Cascading Style Sheets

HTML and CSS.
```

```html
<template data-carve-abbreviations>*[HTML]: HyperText Markup Language

*[CSS]: Cascading Style Sheets</template>
<p><abbr title="HyperText Markup Language">HTML</abbr> and <abbr title="Cascading Style Sheets">CSS</abbr>.</p>
```

:::

Two runs apart give two templates, each at its place. The second one stands inside the section of the heading above it.

Example 43 (unverified, `--roundtrip`)

::: compare

```carve
*[A]: Alpha

# H

A and B.

*[B]: Beta
```

```html
<template data-carve-abbreviations>*[A]: Alpha</template>
<section data-carve-generated-id id="H">
  <h1>H</h1>
  <p><abbr title="Alpha">A</abbr> and <abbr title="Beta">B</abbr>.</p>
  <template data-carve-abbreviations>*[B]: Beta</template>
</section>
```

:::

The attribute line of a definition is part of the text. It writes no HTML attribute.

Example 44 (unverified, `--roundtrip`)

::: compare

```carve
{#x .c}
*[A]: Alpha

A.
```

```html
<template data-carve-abbreviations>{#x .c}
*[A]: Alpha</template>
<p><abbr title="Alpha">A</abbr>.</p>
```

:::

An unused definition and a duplicate stay in the text. The first definition of `A` decides the title (C2-B-085).

Example 45 (unverified, `--roundtrip`)

::: compare

```carve
*[A]: First
*[A]: Second
*[U]: Unused

A.
```

```html
<template data-carve-abbreviations>*[A]: First

*[A]: Second

*[U]: Unused</template>
<p><abbr title="First">A</abbr>.</p>
```

:::

Reported: `duplicate-abbreviation-definition`.

The text is escaped as text content: `&`, `<` and `>` are escaped, and a quotation mark is not.

Example 46 (unverified, `--roundtrip`)

::: compare

```carve
*[RnD]: R&D <research> "and" development

RnD.
```

```html
<template data-carve-abbreviations>*[RnD]: R&amp;D &lt;research&gt; "and" development</template>
<p><abbr title="R&amp;D &lt;research&gt; &quot;and&quot; development">RnD</abbr>.</p>
```

:::

Under `comment` the abbreviation is outside the profile and gives its plain text, but the definition still writes its template (C2-H-178).

Example 50 (unverified, `--roundtrip`, `--profile comment`)

::: compare

```carve
*[A]: Able

A b
```

```html
<template data-carve-abbreviations>*[A]: Able</template>
<p>A b</p>
```

:::

Reported: `profile-construct-degraded`.

**C2-H-215** With `roundtrip` on, each expanded snippet use carries `data-carve-snippet` with the value `N:MODE:$NAME`: `N` is the place of the use among the expanded uses of the render in the order the pass admits them, counted from 1 and written without a leading zero, `MODE` is `inline` or `block`, and `NAME` the snippet name. A block use carries it on its `<p>`. An inline use carries it on the one element its copy renders as, when the copy renders as one element and nothing else, the `<span>` of the definition's attributes included; otherwise its copy is enclosed in a `<span>` that carries only the snippet carriers. A note mark that C2-H-088 moves behind a link and out of the element of its use carries `data-carve-snippet-mark="N"`, the `N` of the innermost expanded use whose copy holds its reference. A use whose definition stands in an included file, and the template that holds such a definition (C2-H-216), carry `data-carve-snippet-scope="include"` on the same element. A use that was not expanded carries nothing and renders its text.

**C2-H-216** With `roundtrip` on, each maximal run of consecutive `snippet_definition` nodes in the rendered flow, the children of an expanded include in their place, is written at the place of the run as one `<template data-carve-snippets>`, whose text is the run as the canonical writer spells it (C2-W-159), as C2-H-179 says for the abbreviation template, with one blank line between two definitions. A node of any other type ends the run. A losing duplicate is in the run too.

**C2-H-217** The importer reads the snippet carriers as C2-H-186 states, so Carve HTML rendered with `roundtrip` gives back each expanded use and each definition. An accepted `data-carve-snippet` replaces its element with one `snippet_use` with the name and mode of the value; the content of the element is generated and is not read, carriers inside it included, as for the text of a cross-reference (C2-H-096). A footnote reference `<a>` with an accepted `data-carve-snippet-mark` is dropped and gives no `footnote_ref`; the note it points to is read from the footnote section as usual (C2-H-194). The importer reports `snippet-scope-loss` at each element whose `data-carve-snippet-scope` it accepts, once per element, since the include it names is gone from the HTML: the definition reads back into the importing document. Where a sanitizer removed a carrier, the importer reads the HTML that is left and makes no use from it.

## Import

**C2-H-182** The HTML importer reads an HTML fragment and returns a tree. This section states what it does with the 26 reserved names of C2-H-115, how it rebuilds the definitions that have no carrier, and what does not survive. An element that carries none of them is read as `import-html.md` maps that element (C2-M-007). Where this section says that a carrier is ignored, the importer reads its element in the same way, as if the carrier were not there: the HTML is read as it stands.

**C2-H-197** A carrier sets only the facts its row of C2-H-186 names. How the importer reads an element that carries no carrier does not depend on carriers elsewhere in the document, except a carrier of an ancestor whose row names that reading, as `data-carve-line-block` does for the lines it holds. So `<p>a&nbsp;b</p>` imports to the same tree alone and beside `<ul data-carve-tight>`, and a render with `roundtrip` that holds no carrier imports as every other render does.

**C2-H-183** The importer parses the HTML by the HTML Standard. The text of a `<template>` is the text of its template contents, which the HTML parser places in the content fragment of the template and not among its child nodes.

**C2-H-184** A carrier is read only on an element that the importer reads as structure: an element of the kind and at the place the table of C2-H-186 names. On any other element the carrier is ignored.

**C2-H-185** A carrier whose value is malformed, which contradicts the HTML around it or which contradicts another carrier of its element is ignored. The column "Ignored when" of C2-H-186 lists these cases for each name. Where two carriers contradict each other, both are ignored. A carrier that is ignored sets no tree fact, and the other carriers of its element are read as usual. A collapsed or shortcut form carrier contradicts the text of its element when the element, written in that form beside a definition of its key where the document has one, does not parse back to a reference of that form with that key; this read-back decides, not a comparison of the HTML text with the key (C2-H-186). A `data-carve-ref` whose key has no spelling is ignored, and no definition is rebuilt for it: the element, written as a full reference or in the form it carries, beside the definition of its key where the document has one, does not parse back to that reference and that definition. A key with an unescaped `]`, or with `%%` after a space (C2-I-077), fits no label of a full reference. One with an unescaped `[` fits such a label but no definition label, so it has a spelling where the reference finds a heading and needs no definition (C2-H-198). A collapsed reference has a spelling where its own text spells a key with brackets in that way (C2-I-072), and a collapsed or shortcut image where its alt text, which is not parsed (C2-I-074), is a key with `%%`. In a table cell, a `|` behind an odd run of backslashes has no spelling either (C2-B-169). So is a `data-carve-ref` on the first element of its key where that element has an empty `href` or `src`: it would give the definition (C2-H-191), and a definition has a destination (C2-B-083).

**C2-H-186** An importer never keeps a reserved name as an authored attribute, whether it reads the carrier or ignores it. In a stanza of a `data-carve-line-block`, a `<br>` and a `soft_break` (C2-M-015) end the `line` at any inline depth: each inline node with `children` that is open there has one copy per line, with its fields. A line feed directly after a `<br>` is part of the same line end. The copies have a budget (C2-M-119). A copy that holds nothing is not written, an `attrs.id` stays on the first copy that is written, and a node of which no copy is written reads as one with no content (C2-M-069). What a reader does with each name:

| Name | Element | Tree fact it sets | Ignored when |
|---|---|---|---|
| `data-marker` | `<ul>` | `list.marker.char` is the value | the value is not `-` or `*` |
| `data-carve-tight` | `<ul>`, `<ol>` | `list.spacing` is `tight` | an item's first block is a `<p>` with no attribute, which a tight list writes bare (C2-H-034, C2-H-018), unless C2-H-018 keeps that `<p>` for its run: its content is only `<img>` elements, whitespace and comments, or the next block of the item is a bare `<img>`; the list carries `data-carve-loose` |
| `data-carve-loose` | `<ul>`, `<ol>` | `list.spacing` is `loose` | the list has one `<li>`, since a one-item list is tight (C2-B-062); it carries `data-carve-tight`; an item holds a run that C2-M-012 reads as a paragraph, other than an image run of Exception C2-M-013, since a loose list writes every paragraph in `<p>` (C2-H-034) |
| `data-carve-explicit-id` | the `<section>` of a heading (C2-H-027), or an `<h1>` to `<h6>` that opens no section | the `id` of the element is the heading's authored `attrs.id` | the element has no `id`; it carries `data-carve-generated-id`; a `<section>` whose first child is no heading element |
| `data-carve-generated-id` | as `data-carve-explicit-id` | the `id` of the element is generated: the heading has no `attrs.id`, and resolution computes `generatedId` again (C2-A-134) | the element has no `id`; it carries `data-carve-explicit-id`; a `<section>` whose first child is no heading element |
| `data-carve-source-level` | an `<h1>` to `<h6>`, or a `<div role="heading">` that C2-M-024 reads as a heading | the heading's `level` is the value, in place of the level of the element (C2-H-208) | the value is not a decimal integer of at least 1 without a leading zero; it is not smaller than the level of the element |
| `data-carve-ref` | `<a>`, `<img>` | the link or image is a reference: `key` is the value, `namespace` is `link` and `refForm` is `full` | the value is empty or differs from its folded form (C2-A-104); the element carries `data-carve-autolink` or `data-carve-xref`; the key has no spelling, or the definition it would give has no destination (C2-H-185) |
| `data-carve-ref-collapsed` | an `<a>` or `<img>` whose `data-carve-ref` is read | `refForm` is `collapsed` | the element carries `data-carve-ref-shortcut`; its text has no spelling as a collapsed label: the `<a>` imports with no content or with only spaces, tabs and line breaks, or the `alt` of the `<img>` is absent or holds only those, which folds to an empty key (C2-I-072, C2-I-079); its text does not spell the key in that form: the element written as a collapsed reference, beside a definition of the key where the document has one, parses back to no collapsed reference or to one with another key, as the text `x` for the key `u` or a label that holds a line break. The test is this read-back, not a comparison of the HTML text with the key: `<strong>x</strong>` for the key `*x*` is written `*x*` and keeps its form, and a smart punctuation glyph, which a render writes for its source (C2-M-091), spells another key. The `data-carve-ref` of such an element is still read, so it is a full reference |
| `data-carve-ref-shortcut` | an `<a>` or `<img>` whose `data-carve-ref` is read | `refForm` is `shortcut` | the element carries `data-carve-ref-collapsed`; its text has no spelling as a shortcut label: the `<a>` imports with no content or with only spaces, tabs and line breaks, or the `alt` of the `<img>` is absent or holds only those, which folds to an empty key (C2-I-072, C2-I-079); its text does not spell the key in that form: the element written as a shortcut reference, beside a definition of the key where the document has one, parses back to no shortcut reference or to one with another key, as the text `x` for the key `u` or a label that holds a line break. The test is this read-back, not a comparison of the HTML text with the key: `<strong>x</strong>` for the key `*x*` is written `*x*` and keeps its form, and a smart punctuation glyph, which a render writes for its source (C2-M-091), spells another key. The `data-carve-ref` of such an element is still read, so it is a full reference |
| `data-carve-ref-attrs` | an `<a>` or `<img>` whose `data-carve-ref` is read | the definition gave the element the attributes and the language of the value: they are the attributes of the rebuilt definition, and the reference keeps only its own (C2-H-225) | the value is no valid attribute block (C2-I-028); the element does not hold what the merge of C2-H-141 gives it: its classes do not start with the classes of the value, each written once (C2-H-009), or it has no id or no `lang` where the value has one; the first element of the key carries no `data-carve-ref-attrs` that is read, or one with another value (C2-H-192) |
| `data-carve-autolink` | `<a>` | an `autolink` whose `href` is the `href` of the element, with `text` where the text of the element differs from it (C2-A-216) | the `<a>` holds an element or has no `href`; its `href` holds whitespace; it carries `data-carve-ref` or `data-carve-xref` |
| `data-carve-footnote-label` | a footnote reference `<a>` (C2-H-088); a note `<li>` of the footnote section (C2-H-089) | the `key` of the `footnote_ref`, or of the `footnote` the note is read as, is the value | the value is empty or differs from its folded form; the `<a>` and the note it points to carry different values; the `<li>` carries `data-carve-inline-footnote`; the `<a>` carries `data-carve-xref` |
| `data-carve-inline-footnote` | a note `<li>` of the footnote section | the reference that points to the note is an `inline_footnote` whose `children` are the inline content of the note without its backlink | the `<li>` carries `data-carve-footnote-label`; the note holds more than one paragraph; no reference points to it |
| `data-carve-raw` | `<span>` | a `raw_inline` whose `format` is the value and whose `value` is the text of the span; with the import option `rawHtml` off the span is dropped instead (C2-M-066) | the value is not a raw format name (C2-B-225); the span holds an element or carries another attribute |
| `data-carve-abbreviations` | `<template>` at the top level of the flow (C2-H-187) | the `abbreviation_def` nodes of its text, at its place (C2-H-187) | it stands elsewhere; its template contents hold anything but text; its text gives a block that is no abbreviation definition |
| `data-carve-frontmatter` | `<template>` at the top level of the flow (C2-H-187) | the `frontmatter` nodes of its text, at its place (C2-H-227) | it stands elsewhere, contains markup or gives an empty document or a block other than frontmatter |
| `data-carve-label` | the `<pre>` of a code block | `code_block.groupLabel` is the value | the value holds a line break or a `]`, which the label of a fence opener cannot hold (C2-B-117), as in `data-carve-label="a]b"`; the `<pre>` holds anything but one `<code>` |
| `data-carve-xref` | `<a>` | an `xref` whose `key` is the `href` without its leading `#`; the text of the element is generated and is not read (C2-H-096) | the `href` does not start with `#` or holds nothing behind it, or what follows is no cross-reference id (C2-I-096); the element carries `data-carve-ref`, `data-carve-autolink` or `data-carve-footnote-label` |
| `data-carve-caption-number` | a `<span>` inside a `<figcaption>` or a `<caption>` | a `caption_number` node in place of the span; the digits it holds are not read | the span holds an element or carries another attribute |
| `data-carve-div` | `<div>` | a `div` | the `<div>` carries another attribute, since the renderer writes the carrier only on a div with none (C2-H-114); it carries `data-carve-line-block` |
| `data-carve-line-block` | `<div>` with the class `line-block` | a `line_block`: each `<p>` is a stanza, each `<br>` ends a `line`, and an empty `line` stands between two stanzas (C2-A-069, C2-H-043) | the `<div>` lacks the class or holds anything but `<p>` children; it carries `data-carve-div` |
| `data-carve-snippet` | an element that stands as one inline node in inline content, or a `<p>` that stands as a block | one `snippet_use` in place of the element, whose `name` and `mode` are those of the value (C2-H-217) | the value is not `N:MODE:$NAME` with `N` a decimal integer of at least 1 without a leading zero, `MODE` `inline` or `block` and `NAME` a snippet name (C2-B-236); `MODE` is `block` on an element in inline content or `inline` on a `<p>` that stands as a block; another accepted carrier of the render holds the same `N`; the element stands inside an element whose `data-carve-snippet` is read |
| `data-carve-snippet-mark` | a footnote reference `<a>` (C2-H-088) | the reference is dropped (C2-H-217) | the value is no `N` of an accepted `data-carve-snippet` |
| `data-carve-snippet-scope` | an element whose `data-carve-snippet` is read; a `<template data-carve-snippets>` that is read | `snippet-scope-loss` at the element (C2-H-217) | the value is not `include` |
| `data-carve-snippets` | `<template>` at the top level of the flow, as `data-carve-abbreviations` (C2-H-187) | the `snippet_definition` nodes of its text, at its place: its text is read as C2-H-187 reads the abbreviation template | it stands elsewhere; its template contents hold anything but text; its text gives a block that is no snippet definition |
| `data-carve-src` | any | none: the name is removed | never: no fact is read from it |

**C2-H-187** A `<template data-carve-abbreviations>` is read only at the top level of the flow: as a child of the fragment, or of a `<section>` that the importer reads as the section of a heading (C2-H-026). Its text is parsed with the Carve block reader as a document of its own, with no second grammar. When that document holds at least one block and every block is an `abbreviation_def`, those nodes are inserted, in their order, among the children of the document at the place of the template, with their attributes and without `pos` (C2-A-159). Otherwise the template gives no definition.

**C2-H-227** The importer reads a `<template data-carve-frontmatter>` only at the flow positions of C2-H-187 and only when its contents are text alone. It parses that text as a separate document with the Carve block reader. When the document holds at least one block and every block is `frontmatter`, the importer inserts those nodes in order at the template's place, with their `format`, `value`, `attrs` and `lang` and without `pos` (C2-A-159). Otherwise the carrier is ignored (C2-M-009).

**C2-H-191** A link definition renders nothing (C2-H-071) and has no carrier, as in 0.1. The importer rebuilds the definitions from the references whose `data-carve-ref` it reads. For each key it makes one `link_reference_definition` whose `href` is the `href` and whose `tooltip` is the `title` of the first `<a>` or `<img>` in document order that carries the key. The rebuilt definitions stand after the last block of the document, in the order in which their keys are first met, and the footnote definitions follow them (C2-H-194). A rebuilt definition takes its attributes and its language from the `data-carve-ref-attrs` of that first element (C2-H-225). Without that carrier it has none, and the attributes that a definition merged into its references (C2-H-141) are read as attributes of each reference.

**C2-H-225** Where the importer reads `data-carve-ref-attrs`, the rebuilt definition takes the value of the first element of the key, without a key that element does not hold, such as one the render drops (C2-H-116, C2-H-161) or a structural one such as `alt` on an `<img>`. Each reference keeps of its element's attributes only those that the merge of C2-H-141 needs beside the attributes of that definition to give them: the classes of the definition, each counted once, are removed from the front of the classes of the element, and an id, a `lang` and each key whose name and value equal those of the definition are removed. What is left is the reference's own, so a key that only a later element holds stays on its reference. Where no definition of the key is rebuilt (C2-H-198), or none can be because no element of the key has a destination, the attributes of the value stay on each reference, as without the carrier. The read-back of a collapsed or shortcut form (C2-H-185) writes the reference with its own attributes: so a shortcut use whose definition carries a class keeps its form. Without the carrier every attribute of the element is the reference's own, and `<a href="/u" data-carve-ref="b" data-carve-ref-shortcut id="r">b</a>` reads back as `[b]{#r}`, a span: it is a full reference, `[b][b]{#r}`. An id, a `lang`, a class or a key of the reference that the definition also gives is not told apart from it and comes back on the definition alone (C2-H-195 row 14).

**Exception C2-H-198** No definition is rebuilt for a key whose first element is an `<a>` with the `href` `#ID`, where the heading lookup of the key (C2-I-084) finds the heading with the id ID in the imported tree. That reference resolved to the heading and needs no definition. A key that the lookup does not match, such as `d` in `[x][d]` with `[d]: #intro`, gets its definition.

**C2-H-192** Two elements with one key and a different `href` or `title` occur only in HTML that was changed after the render, since every reference of a key resolves to one definition. The first element decides the definition. A later element is still read as a reference with the key, so it resolves through that definition: its own `href` and `title` are not read.

**C2-H-193** HTML holds no trace of three facts of link definitions, so they do not survive: a definition that no reference uses, a later definition of a key that an earlier one holds (C2-B-085), and the place of a definition among the blocks. In the source, `unused-link-reference-definition` (C2-W-106) reports the first and `duplicate-link-reference-definition` the second.

**C2-H-194** A footnote definition renders only as a note of the footnote section (C2-H-089), which holds one note per used footnote, in the order of the footnote numbers. The importer reads each note that carries `data-carve-footnote-label` as a `footnote` whose key is the value and whose blocks are the blocks of the note without its backlinks. These definitions follow the rebuilt link definitions, in the order of the notes. A note that carries `data-carve-inline-footnote` gives no definition: its reference reads back as the inline footnote (C2-H-186). The key and the blocks of every used footnote survive, and so does the place of the footnote section (C2-H-158). Where the section stands before a later block, C2-M-064 rebuilds a placing `footnotes` directive; at document end its place is implicit, and an otherwise empty directive may disappear. As for link definitions, an unused footnote definition, a later definition of a key and the place of a definition among the blocks do not survive. `unused-footnote-definition` (C2-W-106) and `duplicate-footnote-definition` report the first two in the source.

Example 51 (unverified, `--roundtrip`)

::: compare

```carve
[a][r] and [b][r], [r][] and [r].

[u]: /unused

[r]: /dest "Title"

Tail.

[r]: /later
```

```html
<p><a href="/dest" title="Title" data-carve-ref="r">a</a> and <a href="/dest" title="Title" data-carve-ref="r">b</a>, <a href="/dest" title="Title" data-carve-ref="r" data-carve-ref-collapsed>r</a> and <a href="/dest" title="Title" data-carve-ref="r" data-carve-ref-shortcut>r</a>.</p>
<p>Tail.</p>
```

:::

Reported: `duplicate-link-reference-definition`.

Importing this HTML gives the four references with their forms and one definition of `r` after the last block, `[r]: /dest "Title"`. The unused definition of `u`, the later definition of `r` and the place of the first one are gone.

Example 52 (unverified, `--roundtrip`)

::: compare

```carve
A[^n], B[^m] and ^[inline] C[^n].

[^u]: Unused.

[^m]: M.

Middle.

[^n]: N.
```

```html
<p>A<a id="fnref1" href="#fn1" role="doc-noteref" data-carve-footnote-label="n"><sup>1</sup></a>, B<a id="fnref2" href="#fn2" role="doc-noteref" data-carve-footnote-label="m"><sup>2</sup></a> and <a id="fnref3" href="#fn3" role="doc-noteref"><sup>3</sup></a> C<a id="fnref1-2" href="#fn1" role="doc-noteref" data-carve-footnote-label="n"><sup>1</sup></a>.</p>
<p>Middle.</p>
<section role="doc-endnotes" aria-label="Footnotes">
  <hr>
  <ol>
    <li id="fn1" data-carve-footnote-label="n">
      <p>N.<a href="#fnref1" role="doc-backlink" aria-label="Back to reference 1">↩<sup>1</sup></a> <a href="#fnref1-2" role="doc-backlink" aria-label="Back to reference 2">↩<sup>2</sup></a></p>
    </li>
    <li id="fn2" data-carve-footnote-label="m">
      <p>M.<a href="#fnref2" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
    <li id="fn3" data-carve-inline-footnote>
      <p>inline<a href="#fnref3" role="doc-backlink" aria-label="Back to reference">↩</a></p>
    </li>
  </ol>
</section>
```

:::

Importing this HTML gives the paragraphs `A[^n], B[^m] and ^[inline] C[^n].` and `Middle.`, then `[^n]: N.` and `[^m]: M.` in the order of the notes. The definition of `u` is gone, and so are the places of the two others.

**C2-H-188** Round trip is promised only for HTML that the renderer wrote with `roundtrip` on, with an empty `idPrefix` (C2-H-223), and that was not changed afterwards. For such HTML the importer recovers each fact that a carrier names. It does not recover what has no carrier: the sidecar facts of C2-H-119 and the facts that HTML and the carriers do not hold. A comment (C2-H-069) is one such fact.

**C2-H-195** The facts of this table are known not to survive a render with `roundtrip` and an import, in addition to the sidecar facts of C2-H-119 and the definitions of C2-H-193 and C2-H-194. 0.2.0 adds no carrier for them. Each row gives a minimal input, in which `⏎` stands for a line break, and the source that the import gives back as the canonical writer spells it. Rendering that source again gives the same HTML, except for rows 1, 5, 6, 12, 15, 18, 22, 23 and 28.

| Row | Fact | Input | Comes back as |
|---|---|---|---|
| 1 | a literal carriage return in a text, code or math value, in an HTML attribute value or in the text of a carrier template (C2-H-179, C2-H-216, C2-H-226) | `a`, U+000D, `b` | `a⏎b` in prose. The HTML parser turns the carriage return into a line feed without a diagnostic (C2-M-003). In an `href` such as `/u`, U+000D, `b`, the importer encodes that line feed and gives `/u%0Ab` without a diagnostic (C2-M-050). In a template the block reader receives the line feed, so a value can change, one block can become several or the importer can ignore the carrier (C2-H-187, C2-H-217, C2-H-227). |
| 2 | the type of a raw block in the format `html` with `rawHtml` off | ```` ```=html⏎<b>x</b>⏎``` ```` | ```` ```html⏎<b>x</b>⏎``` ````: a code block, as it was written (C2-H-050) |
| 3 | a `non_breaking_space` node | `a\ b` | `a`, U+00A0, `b`: the character in text. A literal U+00A0 writes the same `&nbsp;` (C2-H-002) and survives |
| 4 | a `non_breaking_space` node that starts a line of a line block | `::: \|⏎\ a⏎:::` | `::: \|⏎ a⏎:::`: a leading space, which C2-H-043 writes as the same `&nbsp;` |
| 5 | a soft break directly before a hard break | `a⏎\⏎b` | `a\⏎b`: the line ending before `<br>` is layout |
| 6 | a line feed in the text of a delimited-table cell | ```` {table}⏎```csv⏎x⏎"2⏎3"⏎``` ```` | `\|= x \|⏎\| 2 3 \|`: the line feed reads as a space |
| 7 | the column that supplied an alignment, where a head row exists | `{aligns="center"}⏎\|= a \|⏎\| b \|` | `\|={~} a \|⏎\| b \|`: every cell writes its resolved alignment (C2-H-057), and it comes back as a mark on the header cell, which aligns the column (C2-B-213); `aligns` is gone, and `valigns` in the same way |
| 8 | a plain div whose first class is a directive kind | `{.toc}⏎:::⏎a⏎:::` | `::: toc⏎a⏎:::`: the directive, which writes the same `<div class="toc">` (C2-H-158) |
| 9 | a span whose first class is `ext-NAME`, NAME an inline extension name (C2-I-094) | `[x]{.ext-a}` | `:a[x]`: the inline extension `a`, which writes the same `<span class="ext-a">` (C2-H-076) |
| 10 | an authored key `lang` on a span | `[x]{lang=de}` | `[x]{:de}`: `node.lang`, which writes the same `lang` attribute (C2-H-009) |
| 11 | a paragraph that holds only one display math node and has no role, in a supplied tree | the tree of `` $$`more` `` without `role` | `` $$`more` ``: a paragraph of the role `math`, which writes the same element (C2-H-077) |
| 12 | the case of an attribute name | `[s]{Clk=v}` | `[s]{clk=v}`: the HTML parser lowers the case of attribute names (C2-H-183) |
| 13 | a link definition whose destination is the heading its key finds | `[Intro][]⏎⏎[Intro]: #intro⏎⏎{#intro}⏎# Intro` | `[Intro][]⏎⏎{#intro}⏎= Intro`: no definition, by C2-H-198; the reference resolves to the heading |
| 14 | an id, a language, a class or a key of a reference that its definition also gives | `[x][r]{k=1}⏎⏎{k=1}⏎[r]: /u` | `[x][r]⏎⏎{k=1}⏎[r]: /u`: the element holds `k="1"` once, and C2-H-225 gives it to the definition |
| 15 | the whitespace at the edge of a delimited-table cell | ```` {table}⏎```csv⏎a, d⏎``` ```` | `\|= a \|= d \|`: the cell is written `<th scope="col"> d</th>`, and the import removes the space at the edge of its inline content (C2-M-018) |
| 16 | an authored key with the name of a structural attribute that its element does not generate | `[a](/u){title=x}` | `[a](/u "x")`: the import reads the attribute as the structure it names (C2-H-013); `{type=A}` above `. a` comes back as a list of the style `A` the same way |
| 17 | a hard break that ends a line of a line block other than the last line of its stanza, where the line holds more than the break and its last inline node before the break is no text ending in a space or tab | `::: \|⏎a\⏎b⏎:::` | `::: \|⏎a⏎b⏎:::`: the one `<br>` reads as the line end (C2-H-043); a line that holds only the break, or whose last inline node before it is text ending in a space or tab, keeps it, since an empty line ends a stanza (C2-A-069) and only a backslash keeps that whitespace (C2-I-002, C2-I-102) |
| 18 | a semantic key in another case on a span | `[x]{KBD}` | `[x]{kbd}`: the HTML parser lowers the case of the attribute name (C2-H-183), and the key in lower case is the element of that key, `<kbd>x</kbd>` (C2-H-075); 0.1 had the same limit |
| 19 | the key of a cross-reference typed in another normal form than its id | `= Café⏎⏎</#Cafe`, U+0301 and `>` | `</#Café>` with the precomposed `é`: the `href` names the id (C2-I-097), and `data-carve-xref` takes the key from the `href` (C2-H-011) |
| 20 | a body with no rows in a table with `body-rows` | `{body-rows="1,0,1"}⏎\| a \|⏎\| b \|` | `{body-rows=1,1}⏎\| a \|⏎\| b \|`: a body with no rows writes no `<tbody>` (C2-H-056), and `body-rows` is never written (C2-H-153) |
| 21 | `rowHeadColumns` of a body | `{body-rows=2 body-header-cols=1}⏎\| a \| b \|⏎\| c \| d \|` | `\|= a \| b \|⏎\|= c \| d \|`: header cells, since `<th scope="row">` (C2-H-056) carries no count (C2-H-153) |
| 22 | the absence of a final line feed in a supplied nonempty code block value | a supplied `code_block` with value `a` | a `code_block` with value `a⏎`: C2-M-030 appends a line feed when the `<pre><code>` text has none |
| 23 | loose spacing of a supplied list with one item, even when the item starts with a paragraph | a supplied one-item `list` with `spacing` `loose` and paragraph `a` | a tight list with the same item: C2-M-033 makes every one-item list tight |
| 24 | a tab in a line of a line block, outside a code, math, raw or literal span | `::: \|⏎wide`, two tabs, `gap⏎:::` | `::: \|⏎wide        gap⏎:::`: the spaces of its columns, which C2-H-043 writes as the same `&nbsp;` |
| 25 | a U+00A0 in a line of a line block that leads the line, stands beside another U+00A0, or stands beside a run of spaces and tabs of two or more columns, unless its run of U+00A0 stands beside a run of spaces and tabs of one column, which C2-H-043 writes as one space (C2-M-111) | `::: \|⏎a`, U+00A0, U+00A0, `b⏎:::` | `::: \|⏎a  b⏎:::`: spaces, which C2-H-043 writes as the same `&nbsp;` |
| 26 | a run of spaces and tabs of two or more columns in a line of a line block that stands beside a U+00A0, where a run of spaces and tabs of one column stands beside the same U+00A0 run | `::: \|⏎x`, two spaces, U+00A0, a space, `y⏎:::` | `::: \|⏎x`, three U+00A0, a space, `y⏎:::`: U+00A0, one per column, which C2-H-043 writes as the same `&nbsp;`; the one-column run beside them keeps the whole `&nbsp;` run a literal (C2-M-111) |
| 27 | a span with two or more of the keys `abbr`, `time` and `kbd` | `[v]{abbr kbd}` | `[[v]{abbr}]{kbd}`: one span per element, nested as C2-H-075 writes them, the remaining attributes on the outermost span (C2-M-047) |
| 28 | the type of a raw block in the format `html` with `rawHtml` on | ```` ```=html⏎<b>x</b>⏎``` ```` | `*x*`: the passed-through HTML imports as content (C2-H-053, C2-H-189); a comment or an element of the treatment `raw` in it comes back as a raw node (C2-M-065), and a raw block with an empty value writes nothing and is gone |
| 29 | the blocks of a `footnotes` directive that places the footnote section | `x[^n]⏎⏎::: footnotes⏎a⏎:::⏎⏎[^n]: y` | `x[^n]⏎⏎a⏎⏎[^n]: y`: C2-H-169 writes the blocks before the section, where they read as ordinary blocks. The directive itself comes back only where C2-M-064 finds a title, a label or blocks after the section |

**C2-H-196** The list of C2-H-195 is complete as far as known. A tree fact that neither the table of C2-H-186, nor C2-H-119, C2-H-193, C2-H-194 or the table of C2-H-195 names, nor a fact the render does not write (C2-H-188), is expected to survive a render with `roundtrip` and an import of the unchanged HTML. A round trip that loses such a fact is a defect of this specification or of the engine, and the fix is a row in that table or a fix of the engine.

**C2-H-189** With `rawHtml` on, raw HTML is passed through verbatim (C2-H-053), so a document can hold a template or a carrier that the renderer did not make. The importer cannot tell the two apart and reads them alike. A carrier is data and not a grant: reading one never makes the importer trust the HTML around it, and a renderer applies its options and the URL policy to an imported tree as to any other.

**C2-H-190** A sanitizer that removes `<template>` elements or `data-` attributes removes the facts they carry. The rest of the HTML still imports: an element whose carrier was removed is read as it stands.

**C2-H-199** A `<figure>` that holds one block element and then a `<figcaption>`, and that is no figure group, is read as that block with the caption in its `caption` slot when C2-A-082 lets that block carry a caption and it has none yet (any other such figure is a `figure_group`, C2-M-043), and the attributes of the `<figure>` and of the block element merge into the block's `attrs` (C2-M-043). A panel `<figure class="carve-figure-panel">` is read the same way without its class, and a panel that holds a `<table>` gives that table.

Importing the output of Examples 23 and 42 to 46 gives the reference forms, the ids, the autolink, the cross-reference, the footnote labels, the div and the definitions of their inputs.

## Options

**C2-H-121** Twenty-one of the 33 options affect rendering. No option of this section changes the tree, except that `headingIds` controls a resolution result.

**C2-H-122** `mode` is `interactive`, the default, or `static`. Static output is self-contained: an extension renders through its static path, and a diagram without a build-time renderer falls back to its source as a code block. An unknown value is refused.

**C2-H-168** Static mode writes core math as interactive mode does: an inline math node and a math block keep the `math` span with the TeX delimiters (C2-H-072, C2-H-077), as in 0.1. Core math has no build-time renderer, so no entry of `renderers` (C2-H-123) applies to it.

Example 69 (unverified, `--mode static`)

::: compare

```carve
- $$`x`
```

```html
<ul>
  <li><span class="math display" role="math">\[x\]</span></li>
</ul>
```

:::

**C2-H-123** `renderers` maps an extension name to a renderer, which has an interactive channel, a build-time channel or both (C2-X-052). It is read in both modes, and `mode` selects the channel: an entry without the channel of the mode is no renderer in that mode.

**C2-H-124** `symbols` maps a symbol name to its output (C2-H-101). The values are trusted and written verbatim.

**C2-H-125** `labels` replaces the strings the engine writes itself, such as the label of the footnote section and of a backlink. A label is text and is escaped where it is written. A key left out keeps its English default. The core writes no string of the keys `indexBackref`, `tabsGroup`, `codeGroup` and `tocNav`, which are kept for extensions. A key that is neither one of the core keys of `labels` in `data/options.json` nor a qualified extension name, such as `carve.spoilerBlock` (C2-X-064), is refused with `CarveOptionError`, not ignored: `tabGroup` is refused.

**C2-H-126** `social` holds the URL templates and the resolvers for mentions and tags (C2-H-100). Without it, both render as inert spans. It has five fields, each optional, and no other: `mentionUrl` and `tagUrl` are strings, `resolveMention` and `resolveTag` are functions of the host, and `context` is a value of the host that the renderer passes on and never reads. A template gives its string with each `{name}` replaced by the name, percent-encoded as UTF-8 with every character encoded except ASCII letters, digits and `-`, `_`, `.`, `!`, `~`, `*`, `'`, `(` and `)`; every other part of the template is written as it is. A placeholder is `{`, one or more ASCII letters, digits or underscores, and `}`. `{name}` is the only one: a template that holds another, such as `{user}` or `{tag}` of 0.1, is refused with an option error before the render starts (U-341). A resolver is called with one object and returns a URL, or nothing. The object has `kind`, the string `mention` or `tag` (not the `kind` of a mention node, C2-A-101), `name`, the name as written without its sigil, and `context`, the value of the field `context` unchanged, absent where `social` has none; as in 0.1, where `context` was the option `socialContext`. A resolver is final, as in 0.1: where `resolveMention` is given, `mentionUrl` is not read, and a mention for which it returns nothing or an empty URL, or for which it throws, is the inert span, as in 0.1, and the error does not leave the render; a tag works the same with its own pair. A template is used only where its pair has no resolver. An empty URL is no URL. The URL is a sink of the URL policy (C2-H-159).

**C2-H-127** `sourceLines` adds `data-source-line` (C2-H-016). Default off. `sections` turns section wrapping on or off (C2-H-026). Default on. `smartTypography` selects glyph or source for smart punctuation (C2-H-078). Default on. `roundtrip` adds the carriers (C2-H-112). Default off. `rawHtml` passes raw HTML through (C2-H-053). Default off. The HTML importer reads the same option: off, it drops comments and raw elements (C2-M-066).

**C2-H-128** `urlPolicy` sets which URL schemes pass on `href`, `src` and every other URL sink: a deny list, whose default is the 0.1 list of script schemes and protocol-handler schemes, or an allow list. The option has no off value. The filter also removes blocked attribute names, event handlers among them, and blanks a `style` value that holds a URL function, as in 0.1 (PART 9 section 25). The list of blocked attribute names is `dropped_attributes` in `data/url-policy.json`. C2-H-159 to C2-H-162 state the test and the filter. An object that holds both a deny list and an allow list is refused (C2-H-137); an empty object is the default deny list.

**C2-H-129** `profile` restricts the features a render accepts: `full`, `article`, `comment` or `minimal`, as in 0.1. C2-H-163 and C2-H-164 state what each one accepts. A construct outside the profile renders in its degraded form and is reported. The report has the code `profile-construct-degraded`.

**C2-H-130** `strictLosses` turns every render-loss entry into an error (C2-A-172): the render returns no output.

**C2-H-131** `headingIds` controls generated heading ids (C2-H-022). Its values are `off`, `keep-case`, `lower`, `ascii`, `ascii-lower`, `ascii-strict` and `ascii-strict-lower`, and the default is `keep-case`. With `off` no id is generated, and an authored id is still written.

**C2-H-132** A render loss is an entry of the diagnostics record with the channel for render losses (C2-A-173). The 0.1 loss codes that apply to HTML stay: `raw-format-dropped`, `destination-denied`, `carrier-attribute-dropped`. The catalog lists every code of the channel (C2-W-113). `destination-denied` has the severity error.

**C2-H-159** The URL sinks are the `href` of a link and of an autolink, the `src` of an image, each token of an authored attribute of the list `url_list_attributes` (C2-H-161), and a URL that a `social` template gives (C2-H-126). A destination is tested on a copy: first every character of the list `probe_removes` of `data/url-policy.json` is removed from it, anywhere in the value, so `java` U+0001 `script:` tests as `javascript:`. U+FFFD is on the list because a U+0000 of the source is read as U+FFFD (C2-B-218) before the test. When the rest starts with an ASCII letter, then ASCII letters, digits, `+`, `-` and `.`, and then a colon, that run is the scheme, compared without ASCII case. A destination with no scheme, such as a relative path or a fragment, passes under a deny list and under an allow list. A network-path reference such as `//x.org/p` is one: it takes the scheme of the page, as a relative path does. The `default` of `urlPolicy` in `data/options.json` is the default deny list. Only a bounded, percent-encoded `data:image/svg+xml` URL produced by the standard `imgFence` sanitizer and passed directly to its `<img>` source is admitted despite a denied `data` scheme (C2-X-059, C2-X-060); authored `data:` URLs and every other sink keep this test.

**C2-H-160** Under a deny list a destination fails when its scheme is on the list, and under an allow list when it is not. A failed destination is written as the empty value, `href=""` or `src=""` (under `comment` a link or an autolink has no `<a>`, C2-H-163), and is reported with `destination-denied` once per destination. The link text, the alt text and the visible text of an autolink stay. An authored `href` on a link and an authored `src` on an image are not written: the destination stands, so an attribute block cannot bring back a failed one.

**C2-H-161** On every element, an extension's included, an attribute whose name is in the list `dropped_attributes` of `data/url-policy.json`, compared without ASCII case, is not written: every name that starts with `on`, `srcdoc` and `formaction`. An authored value is written empty when its text before the first colon, with the characters of `probe_removes` removed and in ASCII lower case, is a scheme of the default deny list, whatever `urlPolicy` holds: `{title="Shell: bash"}` gives `title=""`. A value that holds no colon is not tested. An attribute of the list `url_list_attributes` is split at its separators, and the whole value is written empty when any token fails this test or the policy of C2-H-160, or when the unsplit value fails this test: `ping="java script:x"` gives `ping=""`, and so does an `https` URL in `srcset` under an allow list without `https`. An authored value is one written in an attribute block or copied by an extension onto its element. `id` is not tested, and neither is a value the renderer takes from text: a link title, alt text and the label of a task box stay as written. Three places need a word. Classes are tested one by one: an authored class that fails is left out and the others stay, the element's own classes among them. The `lang` field of a supplied tree is tested like an authored value. The expansion of an abbreviation definition is text and is not tested, while `abbr` and `time` written in an attribute block are authored values and are. The default deny list applies to authored values under every policy by intent: such a value is no URL sink that `urlPolicy` governs (C2-H-159), a script or a later tool may still read it as a URL, and the option has no value that turns the filter off (C2-H-128).

Under an allow list a token of `srcset` meets the same policy as the `src` beside it, and a network-path reference has no scheme of its own (C2-H-159, C2-H-161).

Example 55 (unverified, `urlPolicy` set to `{"allow": ["mailto"]}`)

::: compare

```carve
![x](/i.png){srcset="https://x.org/i.png 1x"}

[x](//x.org/p)
```

```html
<img src="/i.png" alt="x" srcset="">
<p><a href="//x.org/p">x</a></p>
```

:::

Reported: `destination-denied`.

A browser loads the `background` of a table cell as an image, so it is on the list as well.

Example 58 (unverified, `urlPolicy` set to `{"allow": ["mailto"]}`)

::: compare

```carve
|{background="https://x.org/b.png"} a |
```

```html
<table>
  <tbody>
    <tr><td background="">a</td></tr>
  </tbody>
</table>
```

:::

Reported: `destination-denied`.

**C2-H-162** An authored `style` value is written empty when it holds one of the texts of `style_patterns` in `data/url-policy.json`, tested after its CSS escapes are decoded, its whitespace is removed and its ASCII letters are lowered. A backslash and one to six hexadecimal digits decode to that code point and take one whitespace character after them; a backslash and a line break decode to nothing; a backslash and any other character decode to that character. The value that passes is written as the author spelled it.

A CSS image function loads a URL from a bare string, so `image(`, `image-set(` and `src(` blank the value as `url(` does, under every policy (C2-H-128).

Example 57 (unverified, `urlPolicy` set to `{"allow": ["mailto"]}`)

::: compare

```carve
{style="background:image-set(\"https://x.org/a.png\" 1x)"}
Hello
```

```html
<p style="">Hello</p>
```

:::

**C2-H-172** The bidirectional controls U+202A to U+202E and U+2066 to U+2069 are never written between tags: not in text, not in code, and not in text the renderer makes, as a title paragraph, a label paragraph, the text of a cross-reference (C2-H-096) and a degraded form (C2-H-165). They can make source read in another order than it runs. They stay in the tree and in the canonical form, and an attribute value keeps them; the scheme test removes them from its copy (C2-H-159, `probe_removes`). Raw content that is passed through unescaped is not filtered, and neither is the text of an abbreviation or frontmatter template (C2-H-179, C2-H-226), which is data for a reader and not presentation.

**C2-H-163** A profile decides for each node by its type and its axis, block or inline. A type on the deny list of its axis is outside the profile. Otherwise, when the axis has an allow list, a type is inside exactly when the list names it. Otherwise it is inside. An image paragraph, a code block, a quote or a math block that carries a caption is tested as its `<figure>` (C2-H-062), a type that no allow list names, so under an allow list it is outside and is degraded as a whole. No other rule excludes a type, an unknown one included. The four profiles are the rows of `profiles` in `data/url-policy.json`: `full` accepts everything, `article` everything but raw content, and `comment` and `minimal` the listed types. `comment` writes `rel="nofollow ugc"` on every link. Under `comment` a link or an autolink whose destination fails (C2-H-160) is written as its text with no `<a>`, as in 0.1: a link as the plain text of its children (C2-H-165), an autolink as its visible text. A container deeper than `max_nesting` container levels is outside the profile like a node of a refused type; C2-H-166 defines the count. An input longer than `max_length` UTF-8 bytes is refused before it is parsed: the render returns an error and no output.

Example 75 (unverified, `--profile comment`)

::: compare

```carve
See [x](javascript:a) and <javascript:b>[^1].

[^1]: more [^2]

[^2]: two
```

```html
<p>See x and javascript:b[^1].</p>
```

:::

**C2-H-165** The degraded form of a node outside the profile is its plain text, and no placeholder word stands for it: a node writes the text it holds and, where this clause names one, the mark of its kind, and a node that holds no text and has no such mark writes nothing. An inline node is written as the plain text of its children, and a qualified inline extension as the plain text of its fallback (C2-X-032); an image as `[img: ALT]`, the mark of its kind around its alternative text, so `[img: ]` where that is empty or absent; a no-break space as U+00A0, a hard break and a soft break as one space, a smart punctuation node as its glyph; a footnote reference as `[^` and its key and `]`; a `comment` and a `critic_comment` give no text, so a paragraph that holds only comments still writes nothing (C2-H-019); every other inline node with no children as its plain text by C2-H-143, so a `code`, a `literal_inline` and a `math` node give their value and an autolink its visible text, a `raw_inline` as its value, a resolved `xref` as the text it writes in its link (C2-H-096) and an unresolved one as typed, and a `symbol` as `:name:`, as in 0.1. These inline forms hold for an inline node that is degraded while its block stays, and for every node inside it at any depth. Inside a block that is degraded as a whole, the plain text is that of C2-H-143 for every node except an image, which keeps `[img: ALT]`, and a `raw_inline`, an `xref` and a `symbol`, which give the text of the inline forms, so a node with no children writes the same text at both levels. An include is written as the source text of its directive. A block becomes one paragraph of its plain text behind the mark of its kind: for a heading one `#` for each level and a space (the source may have used `=`), `> ` for a quote, `- ` for each item of a list, `---` for a thematic break, one line per table row with ` | ` between the cells and a hard break between the rows, the value without its final line break for a code or raw block, and the title and the blocks joined by single spaces for a div, an admonition and a directive. A block that carries a caption writes it after its degraded form, as one more paragraph of its plain text, in which `caption_number` gives its number (C2-H-143): `^ Figure #: cap` degrades to `Figure 1: cap`, and a figure group with no block still writes its caption. Any other block that holds blocks is written as those blocks in their degraded forms, in order, and any other leaf block as one paragraph of its plain text: a description list gives one paragraph for each term and the degraded blocks of each description, and a block extension the blocks of its fallback. A line block is a leaf block, since a `line` is no block (C2-A-069): it gives one paragraph of the plain text of its lines, each with the spaces that lead it (C2-B-130), joined by one space as a hard break degrades, and an empty line adds nothing. A node that leaves no text is dropped. A degraded node is reported once (C2-H-129), and the nodes inside it are not reported again.

Under `minimal` the editorial comment gives no text, and the math span gives its value (C2-H-165).

Example 48 (unverified, `--profile minimal`)

::: compare

```carve
a {#c#} b $`m`
```

```html
<p>a  b m</p>
```

:::

Reported: `profile-construct-degraded`.

The children of a degraded link take the inline forms too, at every depth: the raw span gives its value and the autolink its visible text, as they would outside the link (C2-H-165).

Example 53 (unverified, `--profile minimal`)

::: compare

```carve
[a `<br>`{=html}](u) b

[<a:b>](u)
```

```html
<p>a &lt;br&gt; b</p>
<p>a:b</p>
```

:::

Reported: `profile-construct-degraded`.

```json
[
  {
    "type": "paragraph",
    "children": [
      {
        "type": "link",
        "href": "u",
        "children": [
          { "type": "text", "value": "a " },
          { "type": "raw_inline", "format": "html", "value": "<br>" }
        ]
      },
      { "type": "text", "value": " b" }
    ]
  },
  {
    "type": "paragraph",
    "children": [{ "type": "link", "href": "u", "children": [{ "type": "autolink", "href": "a:b" }] }]
  }
]
```

A heading outside the profile becomes a paragraph, and a paragraph that is the first block of a tight item is written bare (C2-H-034, C2-H-165).

Example 54 (unverified, `--profile minimal`)

::: compare

```carve
- # H
```

```html
<ul>
  <li># H</li>
</ul>
```

:::

Reported: `profile-construct-degraded`.

No built-in profile keeps some footnote references and degrades others: `full` and `article` keep every `footnote_ref` and `inline_footnote`, and `comment` and `minimal` keep none, so the note numbers have no gap under any of them.

**C2-H-166** For `max_nesting`, the document stands at level 0. Each block container, including a list, block quote or div, adds one level; a top-level container stands at level 1. A `list_item` is a member of its list and adds no level. Paragraphs, other non-container blocks and inline nodes add no level. A container at the bound stays with its content; a container that would stand above the bound is outside the profile and is degraded as a whole. A `list_item` keeps its `<li>` when its list stays, including when another construct inside it degrades. Degradation comes before C2-H-069: a soft break beside a comment line inside a degraded construct (C2-H-069) is one space.

**C2-H-167** A link carries at most one `rel` attribute, and none when neither the author nor the profile gives a word. It stands behind `href` and `title` and before the id and the classes, and holds the authored words in their order and then the words of the profile that are not among them: `{rel=me}` under `comment` gives `rel="me nofollow ugc"`. The authored value passes C2-H-161 first, so a value that test empties gives no authored word. An autolink is a link for the profiles: it is allowed where `link` is and takes the same `rel`. A mention or a tag that `social` gives a URL is a link for the profiles too: where `link` is outside the profile it is written as its inert span (C2-H-100), and elsewhere it takes the same `rel`.

**C2-H-164** The lists name 0.2 node types. An inline literal counted as code in 0.1, so `literal_inline` stands in the lists that hold `code`.

Example 30 (generated)

::: compare

```carve
[bad](javascript:alert(1)) <JavaScript:x> [ok](/a#b) ![p](data:image/png;base64,AA)

{title="Shell: bash" onclick="x()" style="color: u\72l(a)"}
Text.
```

```html
<p><a href="">bad</a> <a href="">JavaScript:x</a> <a href="/a#b">ok</a> <img src="" alt="p"></p>
<p title="" style="">Text.</p>
```

:::

Reported: `destination-denied`.

Example 31 (generated, `--profile comment`)

::: compare

```carve
See [docs](https://x.org) and *bold*.
```

```html
<p>See <a href="https://x.org" rel="nofollow ugc">docs</a> and <strong>bold</strong>.</p>
```

:::

Example 32 (generated, `--profile minimal`)

::: compare

```carve
See [docs](https://x.org) and *bold*.
```

```html
<p>See docs and <strong>bold</strong>.</p>
```

:::

Reported: `profile-construct-degraded`.

A degraded captioned block and a degraded table keep their captions as paragraphs, with their numbers (C2-H-165).

Example 39 (unverified, `--profile comment`)

::: compare

```carve
![i](a.png)
^ Figure #: cap

| t |
^ Table #: tc

:::: figure
::::
^ Empty #
```

```html
<p>[img: i]</p>
<p>Figure 1: cap</p>
<p>t</p>
<p>Table 1: tc</p>
<p>Empty 1</p>
```

:::

Reported: `profile-construct-degraded`.

Inside a degraded captioned image and a degraded quote, code and math give their values. The math span in the paragraph, which stays, is degraded on its own and gives its value as well (C2-H-165).

Example 41 (unverified, `--profile minimal`)

::: compare

```carve
![i](a.png)
^ a `x` b $`m`

> q `c` $`n`

p $`k`
```

```html
<p>[img: i]</p>
<p>a x b m</p>
<p>&gt; q c n</p>
<p>p k</p>
```

:::

Reported: `profile-construct-degraded`.

**C2-H-177** Resolution does not read `profile`: a reference to a heading resolves as it does without a profile, and the tree does not change (C2-H-121). The render reads it. The one place resolution reads it is the view of an extension node (C2-X-032): a node the profile degrades is resolved in its fallback, and the tree does not change either. A heading outside the profile is degraded (C2-H-165) and writes no element and no id, so a reference link to it is written in its unresolved form (C2-H-085), as if the heading did not exist. A cross-reference outside the profile writes its resolved link text under C2-H-165; one inside the profile follows C2-H-086 when its heading was degraded. A link that is itself outside the profile is degraded and writes the plain text of its children.

The heading is outside the `comment` profile. Its reference is unresolved text; its degraded cross-reference writes its resolved link text (C2-H-165, C2-H-177).

Example 34 (unverified, `--profile comment`)

::: compare

```carve
## Sub *em* `code`

[Sub em code][] and </#Sub-em-code>
```

```html
<p>## Sub em code</p>
<p>[Sub em code][] and Sub em code</p>
```

:::

Reported: `profile-construct-degraded`.

**C2-H-203** `softBreak` sets how a `soft_break` is written: `newline`, the default, writes a line break; `space` writes one space; `br` writes `<br>` followed by a line break, the form of a hard break (C2-H-045), for output such as chat that shows no line break of the source. These are the three values of the 0.1 soft break mode of the PHP engine. An unknown value is refused. The option holds wherever a soft break is written, in a paragraph, a heading and a caption (C2-H-065), and for a soft break of a supplied tree in a hard-break block (C2-H-044), in both modes. Every profile admits `soft_break` (C2-H-163), so it holds under each of them. It does not change a break that C2-H-069 leaves out beside a comment line, nor the one space that a soft break gives in a degraded form (C2-H-165) and in plain text (C2-H-143). The tree does not change. The HTML importer reads the output of `space` as text and that of `br` as a `hard_break` (C2-M-046), and `roundtrip` writes no carrier for either.

**C2-H-204** `allowLosses` lists the codes of the render-loss channel of `data/lint-rules.json` that a host accepts. An entry whose code is on the list is left out of the record (C2-A-172) and counts for neither `strictLosses` (C2-H-130) nor `maxLosses` (C2-H-205), so an allowed code alone never makes a render fail. A value that is no code of that channel is refused with an option error before the render starts. The default is the empty list. The HTML importer reads the option in the same way, for its own entries and for those of the writer that spells its tree (C2-M-082, C2-W-134). It is the allow list of the 0.1 command line, which `--allow-loss` still sets (C2-T-027).

**C2-H-205** `maxLosses` caps the render-loss entries the record keeps: the first `maxLosses` of them in the order they occur stay, and the number of the others is added to `suppressedDiagnostics` of the result (C2-T-024). In a render that is the order in which it reaches their constructs, so the entry of an extension node stands before the entries inside its fallback, and an entry inside a footnote body stands where the notes are written. A note that is not written (C2-H-092) gives no entry for its body. A node outside the profile that writes nothing, such as a link definition or a comment, is reported at its place. The value is a count, a decimal integer of at least 0, and its default is 100, the default of the 0.1 cap `maxRenderLosses`; any other value is refused with an option error. Entries of the parse and lint channels and allowed entries (C2-H-204) are not counted. The cap changes no output: `strictLosses` counts every loss that is not allowed, kept or not, so a render under `strictLosses` with `maxLosses` 0 still fails on a loss. The HTML importer reads the option in the same way. The command line sets it with `--max-render-losses` (C2-T-029).

**C2-H-208** `headingShift` moves headings down, for a page that writes its own title above the document. Its value N is a count from 0 to 5, and the default is 0; any other value is refused with an option error before the render starts. The render adds N to the level of every heading of the render view, at every depth, the headings of an expanded include among them after its own `shift` (C2-N-048), so the two add, with the include clamping to 1 to 6 first. The shift is applied after includes and resolution and before the first document transform (C2-X-053), so every transform and the sections (C2-H-026) see the shifted levels, and an option of an extension that names heading levels names the shifted ones. It changes no text and no id: a generated id is the slug of the unchanged text (C2-H-022), so a cross-reference into a shifted heading still resolves. A shifted level above 6 is written as C2-H-021 states, `<div role="heading" aria-level="N">`. When N is not 0 and at least one shifted level is above 6, the render reports `heading-shift-above-6` once, at the first such heading in document order. The degraded mark of a heading (C2-H-165) counts the shifted level. With `roundtrip` on and N not 0, every heading element carries `data-carve-source-level` with its rendered element level minus N, after the id carrier where the element has one (C2-H-114, C2-H-186), and the importer ignores values below 1 under C2-H-186. Parsing, lint, the formatter and the writer do not read the option (C2-T-005): the tree and its source keep their levels.

**C2-H-209** The Markdown export (C2-T-003) reads `headingShift` as the render does, with one difference: Markdown spells only the levels 1 to 6, so a shifted level above 6 is written as 6, as an include clamps it (C2-N-048). When N is not 0 and at least one shifted level is above 6, the export reports `heading-shift-above-6` once, at the first such heading in document order. The plain-text and ANSI exports refuse the option, whatever its value, with an option error. On the command line `--heading-shift` sets the option for `render`, also with `--to markdown`; with `--to plain` or `--to ansi` the flag is refused with the category `usage`.

**C2-H-223** `idPrefix` is a string supplied by the host for HTML rendering, empty by default. A value that is not a string of ASCII letters, digits, hyphens, underscores, dots and tildes is refused with an option error before rendering. These unreserved characters keep the same bytes in an HTML `id` and a URL fragment; a percent sign in a prefix would be decoded by a browser and break its target. After the ordinary resolution and allocation of ids (C2-H-022, C2-H-024, C2-H-202), the renderer prepends the value to every `id` it emits, whether authored, generated, or written by a standard renderer. The host applies this mapping to the attributes an extension renderer generates too, including tab controls and code groups (C2-X-048, C2-X-085). It prepends the same value to every reference to such an id: fragment-only `href` values beginning with `#` and a nonempty fragment, including authored links and cross-references, footnote links and backlinks, table-of-contents links, and id-reference tokens in `aria-describedby`, `aria-labelledby`, `aria-controls`, `aria-owns`, `aria-activedescendant`, `aria-details`, `aria-errormessage`, `aria-flowto`, `for`, `headers`, `list`, `form` and `itemref`. Each whitespace-separated id-reference token is prefixed separately; an empty attribute stays empty. An `href` to another document, even one ending in `#id`, stays unchanged. A fragment-only link is prefixed even when its target is absent from the document, so it cannot reach a host-page id by accident. The option also prefixes a `name` on `a`, `img`, `form`, `embed`, `iframe` or `object`; a `name` on another element is unchanged. The `a` form can create a named property of `window`, and the other five can create named properties of `document`. The ordinary escaping of HTML attributes applies after prefixing. Id allocation, the AST, diagnostics, the formatter, the writer, import and non-HTML exports keep the unprefixed values. A nonempty prefix opts out of the unchanged-HTML round-trip guarantee of C2-H-188 and C2-H-196: the importer has no `idPrefix` setting and reads the prefixed identifiers as written. A host that needs that guarantee renders with the empty prefix. The mapping applies to the structured output of an extension renderer as to core output (C2-X-085). `rawHtml` content passed through verbatim, the HTML of `codeBlockRenderer` and the `raw` node of an extension renderer are not rewritten; a host that enables any of them must sanitize it separately. The empty default produces exactly the existing HTML.

## The option list

**C2-H-137** These are the 33 options, and there are no others. An application may spell a name by the convention of its language. An option that an engine does not offer is refused, not ignored.

| Option | Kind | Type | Default | Defined in |
|---|---|---|---|---|
| `extensions` | parse | list of extensions | empty: the core alone | the extension API; the only option that changes parsing |
| `includes` | parse | include root or resolver, with its limits | none: no directive is expanded (C2-H-133) | the Includes document (`includes.md`, C2-N-003) |
| `headingIds` | resolution | `off`, `keep-case`, `lower`, `ascii`, `ascii-lower`, `ascii-strict` or `ascii-strict-lower` | `keep-case` | C2-H-131, C2-T-042 |
| `idPrefix` | render | string | empty | C2-H-223 |
| `mode` | render | `interactive` or `static` | `interactive` | C2-H-122 |
| `renderers` | render | map from extension name to renderer | empty | C2-H-123 |
| `symbols` | render | map from symbol name to output | empty | C2-H-124 |
| `labels` | render, import | map from label key to text | the English strings | C2-H-125, C2-M-101 |
| `social` | render | URL templates, resolvers and a resolver context for mentions and tags | none | C2-H-126 |
| `sourceLines` | render | boolean | off | C2-H-127 |
| `sections` | render | boolean | on | C2-H-127 |
| `smartTypography` | render | boolean | on | C2-H-127 |
| `roundtrip` | render | boolean | off | C2-H-127 |
| `rawHtml` | render, import | boolean | off | C2-H-127, C2-M-066 |
| `urlPolicy` | render | deny list or allow list of URL schemes | the 0.1 deny list, listed in `data/options.json` | C2-H-128 |
| `xrefDisplay` | render | boolean | off | C2-H-096 |
| `profile` | render | `full`, `article`, `comment` or `minimal` | `full` | C2-H-129 |
| `strictLosses` | render, import | boolean | off | C2-H-130, C2-M-082 |
| `allowLosses` | render, import | list of render-loss codes | empty | C2-H-204 |
| `maxLosses` | render, import | count | 100 | C2-H-205 |
| `softBreak` | render | `newline`, `space` or `br` | `newline` | C2-H-203 |
| `codeBlockRenderer` | render | host function for code blocks | none | C2-H-206, C2-H-207 |
| `headingShift` | render | count from 0 to 5 | 0 | C2-H-208, C2-H-209 |
| `alignTables` | format | boolean | off | C2-W-068 |
| `normalize` | format | boolean | off | C2-W-127 |
| `rules` | lint | map from rule id to on or off | the default state of each rule in the catalog | C2-W-109 |
| `platforms` | lint | list of platform names | empty | C2-W-109 |
| `upgrade` | lint | boolean | off | C2-W-156 |
| `alignmentClasses` | import | map from `left`, `center`, `right` to class names | empty | C2-M-121 |
| `adapter` | import | `generic`, `tiptap`, `prosemirror`, `ckeditor`, `tinymce`, `word` or `google-docs` | `generic` | C2-M-102 |
| `listTable` | import | boolean | off | C2-M-112 |
| `maxNodes` | import | nonnegative count | none | C2-M-114 |
| `maxDepth` | import | nonnegative count | none | C2-M-114 |

Twenty-one are render options, counting `headingIds`, which switches a resolution result that the renderer reads. Two are parse options, two are format options, three are lint options and five, `alignmentClasses`, `adapter`, `listTable`, `maxNodes` and `maxDepth`, are options of the HTML importer alone. `rawHtml`, `strictLosses`, `allowLosses`, `maxLosses` and `labels` are read by the HTML importer as well (C2-M-066, C2-M-082, C2-H-204, C2-H-205, C2-M-101), `headingIds` by lint (C2-T-042) and `headingShift` by the Markdown export (C2-H-209). `codeBlockRenderer` takes host code and has no flag; `extensions` and `renderers` take host code as well, and only the standard extensions have a flag, `--extensions` with `--extension-options` (C2-T-010).

## The clauses of PART 10

| 0.1 clause | Subject | 0.2 |
|---|---|---|
| CARVE-P10-001 | an empty container body | C2-H-008 |
| CARVE-P10-002 | one row per line in every table group | C2-H-055 |
| CARVE-P10-003 to 007 | semantic span attributes | C2-H-075 |
| CARVE-P10-008 | the other semantic names are an extension | C2-H-076 |
| CARVE-P10-009 | task list class and task state | C2-H-032, C2-H-033 |
| CARVE-P10-010 | indentation of an element an extension places | not ported: belongs to the extension contract |
| CARVE-P10-011 | directive classes follow element ownership | not ported: belongs to the extension contract |
| CARVE-P10-012 | a raw block with no payload lines keeps its slot | not ported: HTML shows no difference (C2-H-134) |
| CARVE-P10-013 | an escaped raw block is written as code | C2-H-050 |
| CARVE-P10-014 | `data-delim` | C2-H-031 |
| CARVE-P10-015, 016 | the carriers | C2-H-112 to C2-H-115, five names removed |
| CARVE-P10-017, 021 | import of carriers | ported to the HTML importer: C2-H-120, C2-H-182 to C2-H-190 |
| CARVE-P10-018 | one option for the carriers of every target | C2-H-112; the Markdown target is not in 0.2.0 |
| CARVE-P10-019 | an authored reserved name is dropped | C2-H-116 |
| CARVE-P10-020 | retired in 0.1 | none |

The five attribute ranks of PART 10 section 1 are replaced by the fixed order of C2-H-009.

## Further clauses

**C2-H-174** When a task item's direct paragraph and heading children give no plain text or only whitespace for C2-H-032, the checkbox name is the plain text of the inline content in its other descendant blocks, in document order, trimmed at each block's edges and joined with one space. Image alt text and link text contribute as C2-H-143 states; comments contribute nothing. A definition that an include brings into the item is no block of it (C2-A-049) and gives no text. If that text is empty or consists only of whitespace, the name is the `labels.task` string, whose English default is `Task`. An empty or whitespace-only `labels.task` value uses that default, so every emitted task checkbox has a nonempty `aria-label`. The generated name is escaped as an HTML attribute value.

The item holds only a line comment, so its checkbox uses the default task name (C2-H-174).

Example 84 (unverified)

::: compare

```carve
- [x] %% hidden
```

```html
<ul class="task-list">
  <li data-task-state="x" class="task" style="list-style: none"><input type="checkbox" checked disabled aria-label="Task"> </li>
</ul>
```

:::


**C2-H-175** An `abbr` span with neither an authored `title` nor a nonempty derived abbreviation value writes no `title` attribute. The test is made on the value as written, before the filter of C2-H-161: an authored `abbr` that the filter empties gives `title=""`.

An `abbr` key with no value and no abbreviation definition writes no `title` (C2-H-175).

Example 82 (unverified)

::: compare

```carve
[a]{abbr}
```

```html
<p><abbr>a</abbr></p>
```

:::


**C2-H-173** The engine exports the scheme test of C2-H-159 and the default deny list, the `default` of `urlPolicy` in `data/options.json`, as public functions and data for every consumer that writes a URL sink. A consumer applies the same test instead of copying the policy.

**C2-H-176** In text content and attribute values, the renderer replaces a character that the HTML input stream rejects with U+FFFD. This includes U+0000, C0 controls other than tab, line feed, form feed and carriage return, U+007F, C1 controls, unpaired surrogates and Unicode noncharacters. A surrogate pair that spells a noncharacter is replaced once. This includes the text and attribute values of an extension renderer's structured output (C2-X-085). Raw HTML and the `html` of a `raw` output node (C2-X-086) remain the host's responsibility.

The control character U+0001 between `a` and `b` is written as U+FFFD (C2-H-176).

Example 83 (unverified)

::: compare

```carve
ab
```

```html
<p>a�b</p>
```

:::


## Page breaks

This section is non-normative. A page break is a thematic break with the class `page-break`; there is no other syntax and no other node for it. The renderer writes it as any thematic break with a class (C2-H-046), and an HTML import reads `<hr class="page-break">` back to the same tree.

```carve
Text of page one.

{.page-break}
***

Text of page two.
```

```html
<p>Text of page one.</p>
<hr class="page-break">
<p>Text of page two.</p>
```

A paged renderer or a print stylesheet starts a new page at that break, for example with `hr.page-break { break-after: page; }`, and may hide the rule. A screen renderer can draw it as a normal rule. An importer that reads a page break from its source writes it in this form, not as `carve.style.pageBreakBefore` (C2-A-199). The Carve writer does not convert `pageBreakBefore`: it ignores `carve.style` like the other data namespaces (C2-A-193).

## Readable tree differences

**C2-H-219** `renderDiff(before, after, options)` writes one HTML fragment that reads as the change from `before` to `after` (C2-T-055). It resolves and transforms each supplied tree as `render` does, then compares them and renders the result with the same `profile`, URL and attribute filtering, escaping, extension renderers and other render options (C2-H-002 to C2-H-017, C2-H-128, C2-H-163). Positions, source length and resolution-only fields do not make a change (C2-A-161, C2-A-162). It does not compare JSON Patch operations (C2-T-043). An expanded include is read as C2-N-075 says: its blocks are compared in its place, at every depth, as siblings of the blocks around it. The include itself is not compared, so neither its path nor another field of it makes a change. This is an exception to C2-A-162, which skips the `children` of an include, and it holds for `renderDiff` only. Where the profile writes the directive and not the children (C2-N-077), the include is compared as the block it is and its children are not compared. Two trees that are equal under C2-A-161 in this reading after those stages write exactly `render(after, options)`, without a diff marker.

**C2-H-220** The children of a block container are its blocks in the reading of C2-H-219: the blocks of an expanded include stand in the list in its place, and an include that expands to no block adds none. An unexpanded include is one child. Within each pair of corresponding block containers, align equal children by a longest common subsequence of their tree values under C2-A-161 in that reading; when several alignments have the same length, choose the one with the earliest old indices, then the earliest new indices. Every such alignment has a budget of 4,000,000 pairs. Remove the longest leading run of equal items of the two lists, then the longest trailing run of equal items of what is left, and multiply the number of old items between those runs by the number of new items between them. When the product is more than 4,000,000, the items between the runs are neither aligned nor paired: each old one is deleted and each new one inserted, all deletions before all insertions, and the items of the two runs are equal. At or below the budget the alignment is the exact one of this clause, so the budget changes no output there. These aligned children are anchors that divide each sibling list into corresponding gaps. An equal child left outside that sequence and unique among the remaining children on both sides is a move: write it as a deletion at its old place and an insertion at its new place. Within each corresponding gap, scan remaining old children in order and pair each with the earliest still-unpaired new child after the last pair whose type, attributes and every field other than child lists and `text.value` agree; compare their children or text recursively. A changed scalar payload of a code, math, raw or other node is therefore a whole-node deletion and insertion, not an inline edit. Children in different gaps do not pair. An unpaired old child is deleted and an unpaired new child inserted. An inserted block is enclosed by `<ins class="carve-diff">` and `</ins>` and a deleted block by `<del class="carve-diff">` and `</del>`, each on its own line at the block's indentation; the enclosed block is indented two spaces further and follows C2-H-005. In a structural parent such as a list, table or description list, keep its required `li`, `tr`, `td`, `dt` or `dd` children in place and put markers inside their content slots; a whole inserted or deleted row marks each cell's contents, and a whole item marks the contents of its `<li>` or `<dd>` block by block in the layout `render` gives that element: a tight lead on the opening line is marked inline, with a task checkbox first inside that marker (a checkbox with no tight lead after it is marked alone), each further block is enclosed by its own block marker one step in, and the closing tag stays where `render` writes it. Never put an `ins` or `del` where HTML does not admit it. A move has both markers, never a duplicate live node.

**C2-H-221** In paired paragraphs, headings, list-item text, captions and table cells, retain their after-version containing element and compare inline children. Align equal inline children and pair the remainder within corresponding gaps by the order and earliest-compatible rule of C2-H-220; an unmatched inline child is removed or added, even if an equal one stands in another gap. Equal inline nodes remain unmarked. A text node is split into maximal runs of four disjoint character classes, tested in this order: Unicode general categories L, N or M; the Unicode White_Space property; Unicode general category P; and every remaining code point, all under the Unicode version of C2-I-127. Align those tokens by the same longest-common-subsequence tie rule as C2-H-220. The budget of C2-H-220 applies to the alignment of inline children and to that of tokens, counted in token pairs: past 4,000,000 the old tokens between the common runs are one removed run and the new tokens one added run. A removed run is `<del class="carve-diff">` around its old rendered text and an added run is `<ins class="carve-diff">` around its new rendered text, with deletions before insertions at one boundary. Paired inline nodes whose other fields agree recurse; an inline node with a changed scalar payload, such as code or raw content, is deleted and inserted as a whole rendered run. A changed reference that resolves to nothing in the after tree renders as text with its label (C2-I-085) and is deleted and inserted as a whole too, even where only its children changed: `[the one][zz]` against `[the two][zz]` deletes the first and inserts the second. Adjacent runs of one kind at one boundary share one marker. The `ins` and `del` elements are presentation generated by the diff, not `critic_insert` or `critic_delete` nodes, and have no authored attributes.

**C2-H-222** The after tree owns all live ids, generated heading ids, note ids and cross-reference targets. Render an old-only region with its ordinary visible text and safe attributes, but omit every `id` and `name` attribute, generated anchor, roundtrip carrier and source-line annotation from that region. The structured output of an extension renderer (C2-X-034) in that region follows these rules too: the host omits the `id` and `name` attributes it writes. Old-only raw HTML and opaque HTML returned by a host renderer, `codeBlockRenderer` (C2-H-207) and the `raw` node of an extension renderer (C2-X-086), are escaped as text instead of being written verbatim, even when the host permits raw HTML. A deleted fragment cannot claim a target or shadow one in the after tree. The after region keeps its normal attributes and id allocation (C2-H-009 to C2-H-017, C2-H-024), including inside `<ins>`; the generated diff markers themselves have only `class="carve-diff"`. Thus diff markup adds no duplicate id to HTML that `render(after, options)` would write. `roundtrip` does not promise to import a diff back to either tree (C2-H-188).

## Counts

| Section | Clauses | Exceptions | Examples generated | Examples unverified |
|---|---|---|---|---|
| Output form | 8 | 2 | 1 | 0 |
| Attributes | 9 | 1 | 3 | 2 |
| Paragraphs, headings and sections | 15 | 1 | 4 | 4 |
| Lists | 9 | 0 | 1 | 4 |
| Description lists | 3 | 0 | 2 | 0 |
| Quotes, divs and their sigil forms | 13 | 0 | 4 | 1 |
| Code and raw content | 14 | 0 | 1 | 1 |
| Tables | 8 | 0 | 2 | 1 |
| Captions and figures | 11 | 0 | 4 | 1 |
| Comments, frontmatter and definitions | 6 | 0 | 1 | 3 |
| Inline elements | 10 | 0 | 1 | 2 |
| Links, images and references | 9 | 0 | 1 | 2 |
| Footnotes | 9 | 0 | 3 | 4 |
| Cross-references and abbreviations | 5 | 1 | 1 | 1 |
| Mentions, tags and symbols | 2 | 0 | 1 | 3 |
| State beyond the current block | 10 | 0 | 0 | 0 |
| Roundtrip carriers | 19 | 0 | 0 | 9 |
| Import | 20 | 1 | 0 | 2 |
| Options | 30 | 0 | 3 | 11 |
| The option list | 1 | 0 | 0 | 0 |
| Further clauses | 4 | 0 | 0 | 3 |
| Readable tree differences | 4 | 0 | 0 | 0 |
| **Total** | **219** | **6** | **33** | **54** |

The document has 219 clauses, 6 of them marked with the word "Exception", and 87 examples, 33 generated and 54 unverified. The clause count includes the exceptions. Clauses added after the first draft carry the next free number and stand at the end of their section, so the ids are not in document order everywhere. Freeze candidate 5 deleted C2-H-028, C2-H-059, Exception C2-H-084, C2-H-097, C2-H-118 and C2-H-135, whose general rules give the same result; their ids are not reused. The reduction of 17 November 2026 deleted C2-H-023, whose rule other clauses state or give; its id is not reused.
