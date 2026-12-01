# Carve

Carve is a lightweight markup language for documents and the web. Its file extension is `.crv`.

```carve
= Release notes

This has /italic/, *bold*, {_underline_}, {~strikethrough~}, and {=highlight=}.

- [x] Publish the release
- [ ] Update the package

|= Package |= Version |
| carve-js | 0.2 |
^ Published packages

::: note
Carve also has fenced containers, footnotes, math, and attributes.
:::
```

## Syntax

````text
INLINE
  /italic/  *bold*  /*bold italic*/
  {_underline_}  {~strikethrough~}  {=highlight=}
  {^superscript^}  {,subscript,}  `code`

HEADINGS AND LINKS
  = Heading                    == Section, === Subsection (# also works)
  [text](https://example.com)  ![alt](image.jpg)
  [Heading][]                  link to a heading
  </#heading-id>               cross-reference with generated text

LISTS
  - unordered item
  . ordered item               auto-numbered (canonical)
  3. ordered item              explicit start number
  - [ ] open task
  - [_] open alias
  - [/] task in progress
  - [!] blocked task
  - [x] done task
  - [-] dropped task
  - [>] deferred task
  - [?] uncertain task
  - item

    > note                     a block indented to the item's content
                               column belongs to the item

CODE AND CONTAINERS
  ```js
  const value = 1
  ```

  ::: warning
  Container content
  :::

TABLES
  |= Name |= Value |           header cells start with |=
  | One    | 1     |
  ^ Table caption

CAPTIONS AND ATTRIBUTES
  ![alt](image.jpg)
  ^ Figure caption

  {#id .class key=value}

OTHER
  $`inline math`  [^note]  @user  #tag
  %% comment
  :name[extension content]
````

See the [complete cheat sheet](https://markup-carve.github.io/carve/cheatsheet)
for definition lists, table spans and alignment, references, metadata,
editorial markup, raw content, includes, and extension syntax.

## Why Carve

- Cross-references and numbered captions keep labels and link text in sync.
- Tables support captions, alignment, rowspan, colspan, and multiline cells
  without HTML.
- JavaScript, PHP, and Rust are tested with the same Carve inputs and expected
  outputs.
- A document can be rendered as HTML, Markdown, plain text, or ANSI terminal
  text. Rendering methods can warn when an output format omits content.
- If an application does not recognize an extension, its content remains in an
  ordinary span or div.
- Bare HTML is literal text, and explicit raw HTML is off by default.

## Install

Use the [playground](https://markup-carve.github.io/carve/playground) without
installing anything, or install one of the three reference implementations:

```bash
npm install @markup-carve/carve
composer require markup-carve/carve-php
cargo install carve-lang
```

JavaScript:

```ts
import { render } from '@markup-carve/carve'

const html = render('/italic/, *bold*, and {_underline_}')
```

PHP:

```php
use MarkupCarve\Carve\Carve;

$html = Carve::toHtml('/italic/, *bold*, and {_underline_}');
```

Rust CLI:

```bash
carve input.crv
```

Python, Ruby, Go, WebAssembly, editors, and framework integrations are listed
in [Get Started](https://markup-carve.github.io/carve/get-started) and the
[Ecosystem](https://markup-carve.github.io/carve/ecosystem).

## Compatibility and scope

Carve is not Markdown. Some familiar constructs have different meanings:

| Construct | Markdown | Carve |
|---|---|---|
| `*text*` | italic | bold |
| `/text/` | plain text | italic |
| `_text_` | italic | plain text |
| `{_text_}` | plain text | underline |
| `\|= Head \|` | plain table text | header cell |

Importers from HTML, Markdown, and Djot are available, but a `.crv`
file should not be passed to a Markdown parser. See [Migration from
Markdown](https://markup-carve.github.io/carve/migrate-from-markdown) and the
[format bridges](https://markup-carve.github.io/carve/format-bridges) for the
supported interchange paths.

Core syntax is always available. Citations, automatic URL linking, diagrams,
and some application features must be enabled separately. The [optional feature
table](https://markup-carve.github.io/carve/extensions#feature-tiers-quick-reference)
lists their availability.

Bare HTML is literal text. Explicit raw HTML is disabled by default and needs
the `rawHtml` option or `carve render --raw-html`.
Renderers also restrict unsafe URL schemes and attributes; see the [security
model](https://markup-carve.github.io/carve/security).

## Specification and implementations

Carve 0.2 is specified in [`spec/0.2/`](spec/0.2/README.md). Before 1.0, minor
releases may change the grammar.
The 0.1 specification, its executable model and its corpus live on the
[`0.1` branch](https://github.com/markup-carve/carve/tree/0.1) for 0.1.x patch
releases.

- [Conformance examples](spec/0.2/conformance/README.md)
- [Upgrading from 0.1](spec/0.2/UPGRADING.md)
- [Versioning policy](VERSIONING.md)
- [JavaScript implementation](https://github.com/markup-carve/carve-js)
- [PHP implementation](https://github.com/markup-carve/carve-php)
- [Rust implementation](https://github.com/markup-carve/carve-rs)
- [Documentation](https://markup-carve.github.io/carve/)

The reference implementations are tested with the same Carve documents and
expected output. Current differences are recorded in the
[implementation comparison](https://markup-carve.github.io/carve/implementation-comparison-methodology).

## Influences

- **Markdown** - ubiquitous baseline; paragraph interruption without a blank line
- **[Djot](https://djot.net/)** (John MacFarlane) - rigorous parsing, attributes, foundation
- **Org-mode** - `/italic/` syntax, TODO states
- **Creole** - `|=` table headers
- **AsciiDoc** - admonitions, document structure
- **CriticMarkup** - editorial annotations

## Development

Contributor setup, testing, and maintenance notes are in the [development guide](docs/development.md).

## Dependency declarations

The [dependency map](tools/dependency-map.mjs) reads manifests, open pull requests, and vendored-copy headers. By default it fetches bare SSH mirrors under the default mirror directory (override with `--mirror-dir` or `DEPMAP_MIRROR_DIR`) and uses one GraphQL request for the repository and open PR list. `--stats` prints mirror, REST, and GraphQL counts. CI uses `--remote` to read through REST. Local mode treats the newest semantic version tag as the latest release because Git tags do not indicate whether a GitHub release was published.

If a repository depends on another `markup-carve` repository without a detectable pin, put `.carve-deps.json` at its root:

```json
{
  "needs": [
    { "repo": "markup-carve/carve-js", "kind": "runtime-cdn", "reason": "The site loads its browser bundle" }
  ]
}
```

`kind` must be `runtime-cdn`, `build-download`, `docs`, `vendored`, or `other`. Give each entry a reason. Declared dependencies affect the release order and appear as `undeclared` edges because the file does not pin a version.
