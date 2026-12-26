---
description: What Carve 0.2 adds for authors, hosts and tools, with a link to the upgrade guide for 0.1 documents.
---

# What's new in 0.2

Carve 0.2 adds snippets, `=` headings, multi-line headings, terms and definitions, references that resolve in more places, ordered task lists, typed metadata blocks later in a document, a heading shift for page templates, safer rendering defaults and one command line shared by every engine. It is also a source break: some 0.1 documents render differently. If you keep 0.1 files, read [Upgrading from 0.1](./upgrade-0-2) and run `carve upgrade` on each one.

## Why 0.2 {#why}

0.1 had too many surprises. 0.2 fixes their causes:

- **Paragraphs stay paragraphs.** In 0.1, a wrapped line that started with `#` or `>` could turn into a heading or a quote. In 0.2, a heading, quote or list after paragraph text needs a blank line before it.
- **Fewer ways to write the same thing.** `---` and `___` breaks and `~~~` fences are gone; of the `+` continuation only a narrow shortcut for attaching a block remains.
- **A cleaned-up specification.** The specification was rewritten from scratch, with fewer block rules and far fewer exceptions to them.
- **Safer by default.** Raw HTML is off unless you turn it on.
- **Faster.** Every engine is faster than 0.1, on most documents by a factor of two or more ([benchmarks](https://github.com/markup-carve/carve-bench)).

::: warning Before you upgrade
Some 0.1 documents look different in 0.2, without any error. Run `carve upgrade --check` on each file and read the report, then run `carve upgrade --write` once. [Upgrading from 0.1](./upgrade-0-2) has the details.
:::

## For authors

### Snippets

Name a short piece of inline text once and repeat it anywhere in the document. A definition is one line at column 0, `{$name}: value`, and <code v-pre>{{ $name }}</code> copies the value in place. Alone on its own line, a use becomes its own paragraph.

````crv
{$ver}: 0.2.1

{$rel .badge}: [0.2 overview](https://github.com/markup-carve/carve/blob/main/docs/whats-new-0-2.md)

Install {{ $ver }} today. Read the {{ $rel }}.

{{ $rel }}
````

```html
<p>Install 0.2.1 today. Read the <span class="badge"><a href="https://github.com/markup-carve/carve/blob/main/docs/whats-new-0-2.md">0.2 overview</a></span>.</p>
<p class="badge"><a href="https://github.com/markup-carve/carve/blob/main/docs/whats-new-0-2.md">0.2 overview</a></p>
```

Snippets work across included files, and lint reports unknown, unused and duplicate names. See [Snippets](./snippets).

### `=` headings

`=` now starts a heading, next to `#`: `=` is level 1, `==` level 2 and so on. Enable the `heading-marker-mixed` lint rule to flag a mix.

### Text that spans lines

Headings, description terms and captions are labels. A label continues on every line directly below it that is indented past its marker, so a long title no longer has to fit on one line. A backslash at the end of a line makes the break a hard line break.

````crv
= Release notes for the
  spring update

:: A term that is too long
   for one line
: Its description.

| a | b |
^ A table caption that
  runs onto a second line
````

```html
<section id="Release-notes-for-the-spring-update">
  <h1>Release notes for the
spring update</h1>
  <dl>
    <dt>A term that is too long
for one line</dt>
    <dd>Its description.</dd>
  </dl>
  <table>
    <caption>A table caption that
runs onto a second line</caption>
    <tbody>
      <tr><td>a</td><td>b</td></tr>
    </tbody>
  </table>
</section>
```

In 0.1 a heading and a term ended at the line break, and the next line became a paragraph. Captions already continued in 0.1, also on unindented lines; in 0.2 a caption line needs the indent like the other labels.

Definitions and references can span lines too. A link definition can put its title and attributes together on the next indented line or on two consecutive indented lines, title first. An abbreviation expansion continues over indented lines, and a reference label may wrap. `carve fmt` joins each definition back onto one line and moves the link's attributes to an attribute line above it.

<!-- carve-sample {"fmtSkip":"shows the multi-line forms that fmt joins onto one line"} -->
```crv
[a long label]: https://example.com
  "The docs" {.ext}

*[HTML]: Hyper Text
  Markup Language

See [the HTML docs][a long
label].
```

```html
<p>See <a href="https://example.com" title="The docs" class="ext">the <abbr title="Hyper Text Markup Language">HTML</abbr> docs</a>.</p>
```

### References that resolve in more places

- A shortcut reference `[text]` links when a definition `[text]:` exists. In 0.1 it stayed text.
- A full reference `[the text][My Heading]` reaches a heading, including a heading inside a quote.
- A reference in an included file resolves against the definitions of the file that includes it.

````crv
See [the docs] and [the intro][Getting started].

= Getting started

[the docs]: https://example.com "The docs"
````

```html
<p>See <a href="https://example.com" title="The docs">the docs</a> and <a href="#Getting-started">the intro</a>.</p>
<section id="Getting-started">
  <h1>Getting started</h1>
</section>
```

### Lists

Ordered lists take task boxes, and a one-letter or roman marker needs only one space (`a. one`, `i. first`).

````crv
1. [x] Write the draft
2. [ ] Review it
````

```html
<ol class="task-list">
  <li data-task-state="x" class="task"><input type="checkbox" checked disabled aria-label="Write the draft"> Write the draft</li>
  <li class="task"><input type="checkbox" disabled aria-label="Review it"> Review it</li>
</ol>
```

A line indented less than the item text, after a blank line, now stays in the item.

### Nested emphasis and editorial marks

Emphasis of the same kind nests: `/a /b/ c/` gives `<em>a <em>b</em> c</em>`. Editorial comments take attributes, and inserts, deletions and comments take `author` and `datetime` ([Revision metadata](/revision-metadata)):

````crv
{+new text+}{author=ann datetime=2026-11-01}
````

```html
<p><ins data-author="ann" datetime="2026-11-01">new text</ins></p>
```

### Metadata blocks after line 1

The first block of a document may still start with bare `---`. Later in the file, a typed opener such as `---yaml`, `---toml` or `---json` at column 0 starts another metadata block, for example one per chapter. The blocks hold data for your site or tool, such as a chapter's author; the HTML output shows nothing for them.

````crv
---
title: Book
---

= Chapter 1

{#chapter-1}
---yaml
author: Ada
---

Text.
````

```html
<section id="Chapter-1">
  <h1>Chapter 1</h1>
  <p>Text.</p>
</section>
```

See [Metadata blocks](./metadata-blocks).

### Block embeds

A line that holds only `::name[label]`, with optional attributes glued to the bracket, is a block of its own. It is meant for content that has no body, such as a video, a map or a widget. An attribute line above it works as on any other block. When your site or tool has no extension for the name, the label stays visible in a `<div>` named after it:

<!-- carve-sample {"fmtSkip":"shows the attribute line above the embed line, which fmt merges into the glued block"} -->
````crv
{#intro}
::youtube[dQw4w9WgXcQ]{title="Never gonna give you up" width=640}
````

```html
<div id="intro" class="ext-youtube" title="Never gonna give you up" width="640">dQw4w9WgXcQ</div>
```

With a media embed extension turned on, the same line renders as a video player. `:youtube[ID]` inside running text renders where it stands, inside the paragraph; `::youtube[ID]` alone on its line renders as a block. When the content holds paragraphs, lists or code, open a div with `::: name` instead. See [Block embeds](./extensions#leaf-extension-line).

### Extension forms

An extension can claim inline `:name[text]`, a one-line block `::name[label]`, a named div, or a code fence. The source remains readable when no extension is registered. For example, the core renderer writes:

````crv
:badge[New]

::youtube[dQw4w9WgXcQ]{title="Never gonna give you up" width=640}
````

```html
<p><span class="ext-badge">New</span></p>
<div class="ext-youtube" title="Never gonna give you up" width="640">dQw4w9WgXcQ</div>
```

Extension names are stricter than in 0.1. A name never ends in `-` or `_`, so `:a-[x]` is text. An inline extension does not start directly behind a colon, so `std::vec[0]` stays text; write `\::name[x]` for a literal colon in front of an extension. An empty `{}` behind the bracket adds nothing. A div name may now touch its opening colons (`:::note`); `carve fmt` writes the spaced form (`::: note`). See [Optional features and extensions](./extensions) and the [extension upgrade notes](./upgrade-0-2/extensions).

### One spelling per construct

0.2 drops several 0.1 spellings that meant the same thing as another one or surprised authors. A heading or quote directly under a paragraph line needs a blank line before it, `~~~` fences and GFM separator rows are gone, and the broad 0.1 `+` continuation became a narrow shortcut, and only `/` and `*` pair as bare emphasis delimiters. These are the changes `carve upgrade` rewrites; [Upgrading from 0.1](./upgrade-0-2) lists each one with the old and the new source.

## For hosts

### Headings under a page title

When the page template writes the document title as the `<h1>`, the render option `headingShift` moves every heading down by up to 5 levels. With `headingShift: 1`, `=` renders as `<h2>`. Ids and cross-references do not change. It replaces the 0.1 `headingLevelShift()` extension.

```sh
carve render --heading-shift=1 document.crv > document.html
```

See [headings under a page title](./static-rendering-recipes#headings-under-a-page-title).

### Raw HTML is off by default

Explicit raw HTML now needs `rawHtml: true` or `carve render --raw-html`; in 0.1 the matching option was on unless a host turned it off. Bare HTML tags in the source render as text. See [Security](./security).

### A caller limit for HTML import

`importDocument` accepts `maxNodes` to bound the parsed HTML nodes and table slots covered by spans, and `maxDepth` to bound element nesting. An input over the caller's budget raises `ImportLimitError` before returning a tree; from 0.2.1 the error names the option and the budget. The importers also keep their fixed depth limit. See [HTML import](./html-import#choose-the-options).

### Soft breaks and code highlighting

`softBreak` writes a line break inside a paragraph as a line break, one space or `<br>`, for chat and other output that shows source line breaks (`--soft-break`). `codeBlockRenderer(node, defaultHtml)` hands every code block to the host, so a highlighter can replace the default `<pre>` HTML. See [static rendering recipes](./static-rendering-recipes).

### New library calls

- `positionOf(source, offset)` turns a byte offset into a line and column.
- `diffTree` returns a standard JSON Patch (RFC 6902), and `applyPatch` applies one. Given a `treeFingerprint`, `applyPatch` refuses a patch made against another tree. The 0.1 change format is gone; 0.2.x restores three-way merge as `mergeTree` with typed conflicts.
- `prepareLint` lets a caller parse once and reuse the result for lint; `includeRegion` selects a named region from a string. See [Validation](./validation) and [Includes](./includes).
- `headingId`, `NODE_TYPES`, `VERSION` and `SPEC_VERSION` help tools inspect generated heading ids, AST types and the engine's spec revision. See [AST JSON](./ast-json) and [Versioning](./versioning).

## For tools

### The same command line in every engine

The 0.2 specification defines the library calls and the `carve` program that every engine offers, with the same flags, exit codes and reports. Render options that need no host code have a flag (`--url-policy`, `--heading-ids`, `--soft-break` and so on), and `--strict` on `render` and `lint` fails a file that reports anything. Next to `render`, `ast`, `fmt` and `lint`, it adds:

| Command | Does |
|---|---|
| `carve import --from html` | turns HTML into Carve source, with adapters for editors such as TipTap, CKEditor, Word and Google Docs |
| `carve flatten` | expands includes and writes one self-contained Carve document |
| `carve diagnostics` | prints the parse diagnostics |
| `carve fix` | applies the lint fixes |
| `carve merge` | merges two edited copies of a document with their common base and reports conflicts |
| `carve migrate-ast` | converts a stored 1.x or 2.x tree to AST 3.0 (Carve 0.2.0: 1.x to 2.0) |

The JavaScript engine also ships `carve upgrade`, which rewrites a 0.1 document and checks each rewrite against the 0.1 HTML. See the [Command line](./command-line) page for commands and flags.

For JavaScript integrations, the [Cheat Sheet](./cheatsheet) names the Prettier plugin's normalization and table alignment options. ANSI export also accepts `--no-color` or `toAnsi(tree, { useColors: false })`; see [Format bridges](./format-bridges).

### Lint

Lint has new rules that are on by default, such as `block-opener-without-blank-line` and `unattached-caption`. Separate [migration notices](./validation#migration-notices), such as `code-span-padding-kept`, report text that 0.1 read differently. They run with `carve lint --upgrade`, or when the frontmatter says `carve: 0.1`. [Validation](./validation) lists every rule.

### AST 3.0

Carve 0.2.0 moved trees to AST 2.0, and Carve 0.2.1 moves them to AST 3.0, whose one change is node identity as the core `id` field. Lists and tables use `children` like every other container, and source spelling and positions live in a separate layout sidecar (`parseWithLayout`) instead of in tree fields. A 3.0 reader refuses another major version, and `carve migrate-ast` converts stored 1.x and 2.x trees. See [AST JSON](./ast-json) and the [AST section of the upgrade guide](./upgrade-0-2/ast).

## A rewritten specification

The 0.2 specification was written fresh, in separate documents for block and inline syntax, HTML rendering, the AST, extensions, source layout, writer and fmt, includes, HTML import and tooling. Every example in it is also a test case that the engines run. Start at the [0.2 specification](https://github.com/markup-carve/carve/blob/main/spec/0.2/README.md).

## Next

- [Upgrading from 0.1](./upgrade-0-2): every source, render and tree change, and how to run `carve upgrade`.
- [Get Started](./get-started) if you are new to Carve.
