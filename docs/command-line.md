---
description: The Carve 0.2 commands, output flags, input rules and exit statuses.
---

# Command line

The `carve` command reads standard input when you omit a file or pass `-`. For each command's full flag list, run `carve COMMAND --help`. `carve COMMAND --version` prints the installed engine version. A switch such as `--sections` can be turned off with `--no-sections`; flags that take values accept either `--name value` or `--name=value`.

## Choose a command

| Command | Result |
|---|---|
| `render` | HTML, or an engine's Markdown, plain-text or ANSI export with `--to` |
| `ast` | AST 3.0 JSON (Carve 0.2.0 writes 2.0); `--positions` includes source ranges (on by default), `--no-positions` omits them and `--envelope` adds storage metadata |
| `fmt` | Canonical Carve source; `--check` compares without writing and `--write` replaces files |
| `lint` | Authoring and migration findings; `--json` writes a report and `--fix` applies available fixes |
| `diagnostics` | Parse findings without the lint rules |
| `import` | Carve source from HTML or staged BBCode; the reference engine also imports Markdown, GFM and Djot |
| `flatten` | Carve source with file includes expanded |
| `fix` | The same lint fixes as `lint --fix` |
| `merge` | Two edited copies of a document merged with their common base: `carve merge BASE OURS THEIRS`; a conflict exits with status 1 |
| `migrate-ast` | A stored AST 1.x or 2.x tree rewritten as AST 3.0 (Carve 0.2.0 rewrites 1.x as 2.0) |

The JavaScript reference engine also supplies `upgrade` for 0.1 source and `diff` for tree patches. See [Upgrading from 0.1](./upgrade-0-2#tool) for the rewrite workflow, [HTML import](./html-import) for importer options, and [Validation](./validation) for lint rules and diagnostics.

## Rendering controls

These flags change HTML output without changing the source or its parsed tree:

| Flag | Default | Effect |
|---|---|---|
| `--sections` / `--no-sections` | on | Wrap top-level headings and their following blocks in nested `<section>` elements. |
| `--smart-typography` / `--no-smart-typography` | on | Render smart punctuation as glyphs or keep its source spelling. |
| `--source-lines` / `--no-source-lines` | off | Add `data-source-line` to eligible block elements. |
| `--heading-shift N` | 0 | Move heading levels down by 0 to 5 for a page with its own title. |
| `--soft-break newline`, `space` or `br` | `newline` | Render a soft line break as a line feed, a space or `<br>`. |
| `--raw-html` / `--no-raw-html` | off | Let explicit raw HTML through or keep it escaped. |

For example, `carve render --no-sections --source-lines page.crv` writes source lines on paragraphs and headings without section wrappers. The [static rendering recipes](./static-rendering-recipes) explain heading shifts and soft breaks; [Security](./security) explains raw HTML and URL policy.

The Rust engine also offers `render --quote-locale LOCALE` to select the `carve.smartQuotes` extension's locale. It is an engine flag, outside the shared 0.2 CLI.

For ANSI output, the reference engine's `carve render --to ansi --no-color` leaves out terminal styling. The JavaScript `toAnsi` library call takes `{ useColors: false }` for the same result.

## Files, reports and status

`render`, `ast`, `lint` and `diagnostics` expand includes when a resolver and root are available. `--no-includes` turns expansion off; `--include-root PATH` supplies the root. On `render`, `ast` and `diagnostics`, `--report-includes PATH` records the files read. `--report-losses PATH` writes render or import losses, and `--strict` makes reported findings fail a `render` or `lint` run.

Status 0 means the command succeeded, 1 means a document failed a check or reported a required finding, and 2 means usage or input prevented the command from proceeding. A `lint` hint alone leaves status 0; `lint --strict` makes hints fail too. `fmt --check` returns 1 when output would change. For automation, check the status and use the JSON report rather than matching message text.

**Specification (external):** [Tooling and command flags](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#command-flags) and [HTML render options](https://github.com/markup-carve/carve/blob/main/spec/0.2/html.md#options).
