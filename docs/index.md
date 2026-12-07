---
layout: home

hero:
  name: Carve
  text: A post-Markdown lightweight markup language
  tagline: Write plain text and get clean HTML. It reads like Markdown, with fewer surprises, and tables, captions, and cross-references are built in.
  image:
    src: /logo.svg
    alt: Carve logo
  actions:
    - theme: brand
      text: Playground
      link: /playground
    - theme: alt
      text: Get Started
      link: /get-started
    - theme: alt
      text: Cheat Sheet
      link: /cheatsheet
    - theme: alt
      text: What's new
      link: /whats-new-0-2

features:
  - title: Same result in every tool
    details: A written specification says what each line of Carve means and which HTML it becomes, so every tool that follows it renders your document the same way.
  - title: Use it from your language
    details: The JavaScript, PHP, and Rust libraries pass the same tests and share one carve command with the same options. Packages for other languages, editor plugins, and site generator plugins build on them.
    link: /ecosystem
    linkText: Ecosystem
  - title: HTML, PDF, and more
    details: Carve renders to HTML. The libraries also write Markdown, plain text, and colored terminal text. Other tools add PDF, and pandoc-carve converts to LaTeX, Typst, DOCX, and other pandoc formats.
    link: /ecosystem#pdf-output
    linkText: Output tools
  - title: Reuse without copying
    details: Snippets repeat a value inside a document. Includes pull in sections, lines, regions, or code from other files.
  - title: Safe by default
    details: HTML tags you type show as text, so a pasted comment cannot inject markup. Raw HTML needs a marked form and a site that allows it.
  - title: Tools included
    details: The carve command tidies your files, checks them for mistakes, fixes what it can, expands included files into one file, and converts HTML to Carve. In the JavaScript library, carve upgrade rewrites 0.1 documents.
description: Carve syntax, specification, engines, and tools.
---

Carve is a lightweight markup language for documents: you write plain text with a few marks, and Carve turns it into HTML. It reads like Markdown, with fewer surprises, and tables, captions, and cross-references are built in.

## Write a document

```crv
= Release notes

This has /emphasis/, *strong text*, and {=highlight=}.

- [x] Publish the release
- [ ] Update the package

|= Package |= Version |
| carve-js | 0.2 |
^ Published packages

::: note
A note box sets a tip or a warning apart from the main text.
:::
```

| Construct | Syntax |
|---|---|
| Heading | `= Heading`, `== Section` |
| Emphasis, strong | `/emphasis/`, `*strong*` |
| Underline, strike, highlight | `{_text_}`, `{~text~}`, `{=text=}` |
| Superscript, subscript | `{^2^}`, `{,2,}` |
| Link | `[text](https://example.com)` |
| Image | `![alt](image.png)` |
| Cross-reference | `</#Install>` links the heading `= Install`; the id keeps the heading's case |
| Footnote | `[^note]` |
| Inline math | `` $`x + y` `` |
| Attributes | `{#id .class key=value}` on the line above a block |
| Definition | `:: Term` then `: Definition` |
| Note box | `::: note` |
| Snippet | `{$ver}: 0.2.0`, then <code v-pre>{{ $ver }}</code> |

The [cheat sheet](./cheatsheet) lists every construct. [Examples](./examples) show Carve source beside its HTML output. Try any of it in the [playground](./playground).

## Why Carve

- Cross-references and numbered captions keep labels and link text in sync.
- Tables have captions, alignment, rowspan, and colspan without HTML.
- Headings, terms, and captions can run over several lines.
- Every Carve library is tested against the same Carve inputs and expected HTML.
- One `carve` command line works the same in every library: `render`, `ast`, `fmt`, `lint`, `fix`, `flatten`, `diagnostics`, and `import --from html`.
- Text written for a feature your site does not support still shows up as plain text instead of disappearing.
- HTML tags you type are literal text. Raw HTML is off unless your site turns it on.

## Coming from 0.1

Carve 0.2 is a source break: some 0.1 documents render differently. [What's new in 0.2](./whats-new-0-2) lists the additions, and [Upgrading from 0.1](./upgrade-0-2) lists each change with the old and the new source. `carve upgrade` rewrites a 0.1 document for you.

## Influences

- **Markdown**: the common baseline
- **[Djot](https://djot.net/)** (John MacFarlane): rigorous parsing and attributes
- **Org-mode**: `/emphasis/` syntax
- **Creole**: `|=` table headers
- **AsciiDoc**: admonitions and document structure
- **CriticMarkup**: editorial marks

## Reference

- [Extensions](./extensions)
- [Security](./security)
- [Implementation comparison](./implementation-comparison)
- [Ecosystem](./ecosystem)
- [Terms used in this documentation](./terms)

## Scope

Carve 0.2 is the current version. Before 1.0 a minor release may change the syntax; see [Versioning](./versioning). The [specification map](./grammar) introduces the specification: it says how Carve source is read and which HTML it becomes.

A `.crv` file is Carve source. The specification fixes the HTML output only. Every library also writes Markdown, plain text, and terminal text, but each library decides the exact shape of that output. See [security](./security) for how Carve handles text from untrusted writers.

**Specification (external):** [freeze status](https://github.com/markup-carve/carve/blob/main/spec/0.2/STATUS.md), [block syntax](https://github.com/markup-carve/carve/blob/main/spec/0.2/syntax-blocks.md), [inline syntax](https://github.com/markup-carve/carve/blob/main/spec/0.2/syntax-inline.md), [HTML](https://github.com/markup-carve/carve/blob/main/spec/0.2/html.md), [tooling](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md).
