---
description: The Carve 0.2 commands, output flags, input rules and exit statuses.
---

# Command line

The most common job is turning a Carve file into HTML:

```sh
carve render page.crv > page.html
```

`carve page.crv` without a command does the same, because `render` is the default command. For commands that read a stream, omit the file or pass `-` to read standard input. The `merge` command needs three file paths. For command-specific help, run `carve COMMAND --help`. `carve COMMAND --version` prints the installed engine version. A switch such as `--sections` can be turned off with `--no-sections`; flags that take values accept either `--name value` or `--name=value`.

## Choose a command

| Command | Result |
|---|---|
| `render` | HTML, the default when you give no command |
| `ast` | The parsed document tree as JSON, in tree format 3.0 (Carve 0.2.0 writes 2.0); `--positions` includes source ranges (on by default), `--no-positions` omits them and `--envelope` adds storage metadata to the parsed tree |
| `fmt` | The source rewritten in Carve's standard layout; `--check` compares without writing and `--write` replaces files |
| `lint` | Authoring and migration findings; `--json` writes a report and `--fix` applies available fixes |
| `diagnostics` | Parse findings without the lint rules |
| `import` | Carve source from HTML, BBCode, Markdown, GFM or Djot. Supply the format with `--from`. |
| `flatten` | Carve source with file includes expanded |
| `fix` | The same lint fixes as `lint --fix` |
| `merge` | Two edited copies of a document merged with their common base: `carve merge BASE OURS THEIRS`; a conflict exits with status 1, and `--keep-layout` keeps the spelling of `ours` outside the changed blocks ([Three-way tree merge](./tree-merge#command-line)) |
| `migrate-ast` | A stored tree in the older format 1.x or 2.x rewritten as format 3.0 (Carve 0.2.0 rewrites 1.x as 2.0) |

The JavaScript reference engine also supplies `upgrade` for 0.1 source and `diff`, which compares two parsed documents. The Rust engine adds `region`, which reports the lines of an [include region](./includes), and `call`, which answers one JSON API request. See [Upgrading from 0.1](./upgrade-0-2#tool) for the rewrite workflow, [HTML import](./html-import) for importer options, and [Validation](./validation) for lint rules and diagnostics.

## Inspect or reuse a tree

Use `carve ast --view parsed` (the default) for the authored tree. Use `carve ast --view render` to see the resolved tree after include and snippet expansion, before extension transforms and HTML rendering. A copied snippet records its origin in this view. The render view is for inspection only. Combining it with `--envelope` is a usage error.

To read a stored tree instead of source, use `carve render --from-ast` or `carve fmt --from-ast`. Neither expands includes. For source files, `fmt --normalize` chooses a standard spelling where the formatter would preserve a layout choice. It cannot be combined with `--from-ast`. Use `--align-tables` to pad columns and `--diff` to preview changes. Choose at most one of `--diff`, `--check` and `--write`.

## Import another format

`import` needs `--from` to know what it reads. The specification covers `html` and `bbcode`. All three engines also read `markdown`, `gfm` and `djot`. For PHP, install `league/commonmark` for Markdown and GFM or `php-collective/djot` for Djot.

For example, convert an HTML page or a GFM README with these commands.

```sh
carve import --from html page.html > page.crv
carve import --from gfm README.md > README.crv
```

Without `--from`, the command stops with a usage error and status 2. HTML import accepts `--adapter` (default `generic`), `--list-table` and `--raw-html` (both off by default). BBCode refuses these flags.

All three engines offer `--math` for Markdown and GFM. To convert a folder, use `carve import --from gfm --directory SOURCE --output TARGET`. JavaScript and PHP also offer `--highlight` and `--superscript`. PHP adds `--abbreviations`. See [Format conversion](./format-bridges) for library options.

## Turn on features and profiles

Optional features such as diagrams or tabs are [extensions](./extensions). They are off until you name them. Curly quotes and dashes are on by default; the `carve.smartQuotes` extension only picks the quote marks of a language. `--extensions` takes a JSON list of extension names, and `--extension-options` takes a JSON object of their settings, keyed by name:

```sh
carve render --extensions '["carve.fencedRender.mermaid"]' page.crv > page.html
carve render --extensions '["carve.tabs"]' --extension-options '{"carve.tabs":{"mode":"aria"}}' page.crv
```

`render`, `fmt`, `lint`, `fix` and `ast` accept both flags. The quotes around the JSON keep your shell from splitting it.

`--profile` limits what a render may contain, for example for user comments: `full` (the default), `article`, `comment` or `minimal`. See [Content profiles](./profiles).

```sh
carve render --profile comment comment.crv
```

`--mode static` writes output that works without JavaScript in the browser, for PDF, email or feeds. A diagram without a build step then stays a code block. See [Output without JavaScript](./graceful-degradation).

`-o PATH` (or `--output PATH`) writes the result to a file instead of the terminal. It works on `render`, `fmt`, `import` and `flatten`:

```sh
carve render -o page.html page.crv
```

The file may be one of the inputs. If the run has no result for that input, because it stopped earlier or refused the file, the input stays as it was. Versions up to 0.2.3 overwrite it, so name a separate file there.

## Rendering controls

Use these flags to control HTML output and heading ids.

| Flag | Default | Effect |
|---|---|---|
| `--sections` / `--no-sections` | on | Wrap top-level headings and their following blocks in nested `<section>` elements. |
| `--smart-typography` / `--no-smart-typography` | on | Render smart punctuation as glyphs or keep its source spelling. |
| `--source-lines` / `--no-source-lines` | off | Add `data-source-line` to eligible block elements. |
| `--heading-ids MODE` | `keep-case` | Choose how to generate heading ids. Use the same mode for `lint` to check fragment links. |
| `--id-prefix TEXT` | empty | Prefix HTML ids and references to them when combining documents on one page. |
| `--roundtrip` | off | Add [HTML carriers](./html-import-contract) for reimport. The round-trip guarantee requires an empty id prefix. |
| `--heading-shift N` | 0 | Move heading levels down by 0 to 5 for a page with its own title. |
| `--soft-break newline`, `space` or `br` | `newline` | Render a soft line break as a line feed, a space or `<br>`. |
| `--raw-html` / `--no-raw-html` | off | Let explicit raw HTML through or keep it escaped. |

Use JSON objects for `--labels` (generated text), `--symbols` (symbol replacements), `--social` (mention and tag links) and `--url-policy` (allowed or denied URL schemes). By default the renderer uses English labels, no custom symbols or social links, and the [standard URL policy](./security). PHP also offers `--xhtml` and `--strip-authored-style`. Its `--option NAME=JSON` syntax lets you set a named option, for example `carve render --option sections=false page.crv`. The PHP `import` and `merge` commands reject `--option`.

For example, `carve render --no-sections --source-lines page.crv` writes source lines on paragraphs and headings without section wrappers. The [static rendering recipes](./static-rendering-recipes) explain heading shifts and soft breaks; [Security](./security) explains raw HTML and URL policy.

To set the quote style for a language, turn on the `carve.smartQuotes` extension and give it a locale:

```sh
carve render --extensions '["carve.smartQuotes"]' --extension-options '{"carve.smartQuotes":{"locale":"de"}}' page.crv
```

The Rust engine also keeps a shortcut for this, `render --quote-locale LOCALE`. It is an extra of that engine, not part of the shared 0.2 command line.

## Other output formats

`carve render --to markdown`, `--to plain` and `--to ansi` write Markdown, plain text or colored terminal text instead of HTML. Each engine chooses the exact output. The shared rules cover [table preservation](./table-preservation) and heading shifts. Markdown accepts `--heading-shift` and caps the result at level 6. Plain text and ANSI refuse this flag. For ANSI output, `carve render --to ansi --no-color` leaves out terminal styling. The JavaScript `toAnsi` library call takes `{ useColors: false }` for the same result.

## Files, reports and status

`render`, `ast`, `lint` and `diagnostics` expand includes when a resolver and root are available. `--no-includes` turns expansion off; `--include-root PATH` supplies the root. The root must name an existing directory: an empty value, a file or a missing path is refused with status 2 (`usage`) before any document is read, even when the document has no include. Before 0.2.1 the JavaScript and PHP engines accepted some of these values; a script that passed one now fails up front. On `render`, `ast` and `diagnostics`, `--report-includes PATH` records the files read.

For rendering and importing, `--report-losses PATH` writes a loss report. Repeat `--allow-loss CODE` to exclude accepted losses. Each file retains up to `--max-render-losses N` entries (default 100) and counts the rest. Use `--strict-losses` to fail on an unallowed loss and withhold that file's output. With `render --strict`, a reported entry sets status 1 and the command still writes the HTML.

A report needs a file of its own. If the path of `--report-losses` or `--report-includes` leads to an input, to the `--output` file or to the other report, also through a link, the run ends with status 2 (`usage`) and changes no file. Devices and pipes are refused only when both paths are the same. The same goes for a report or `--output` path that names an open stream such as `/dev/fd/3`, whatever file is behind it. Versions up to 0.2.3 write the report over an input.

From the first release after 0.2.5 on, the same holds for a file that an include reads. That is known once the includes of an input are resolved, so the run stops at that input, before its output and before any report. The output of earlier inputs stays written.

For [lint](./validation), use `--llms` for a summary by rule or `--json` for a full report. Select rules with `--rules`, enable migration notices with `--upgrade`, choose platform checks with `--platforms` and omit findings for a file with `--ignore FILE`.

Status 0 means the command succeeded, 1 means a document failed a check or reported a required finding, and 2 means usage or input prevented the command from proceeding. A `lint` hint alone leaves status 0; `lint --strict` makes hints fail too. `fmt --check` returns 1 when output would change. For automation, check the status and use the JSON report rather than matching message text.

## Semantic Git diffs and merges {#semantic-git-diffs-and-merges-with-carve-js}

All three engines ship the Git drivers. With the `carve` executable on your PATH, run `carve git --help` to check availability. Add this line to the repository's `.gitattributes` (or to `.git/info/attributes` for a private setup).

```gitattributes
*.crv diff=carve merge=carve
```

Run these commands once in each clone. Installing Carve or committing attributes alone does not configure Git to run a program.

```sh
git config --local diff.carve.command 'carve git diff'
git config --local merge.carve.driver 'carve git merge --markers %O %A %B %P'
```

Try `git diff -- "chapter one.crv"`. Git supplies the path and two file, object ID and mode triples. The driver treats a missing side as empty and prints ordered tree changes with short previews. Rewrapping prose or changing indentation without changing the tree produces no output. Hard breaks, link targets and code whitespace still count. Both equal and changed comparisons return 0. Git still tracks bytes for status, exit codes and storage. Hosting sites keep their own diffs. Use `git diff --no-ext-diff` for a text patch.

Git passes the base, ours, theirs and display path as `%O %A %B %P`. Independent edits merge automatically. The driver preserves our bytes if the result already matches, otherwise it checks that canonical source reparses to the merged tree before replacing `%A`. Only core syntax participates.

A conflict returns 1 and reports the reason and tree path. With `--markers`, the file contains both complete versions between Git markers. Omit that option to leave our file intact. Inspect the base, ours and theirs with `git show ":1:chapter one.crv"`, `git show ":2:chapter one.crv"` and `git show ":3:chapter one.crv"`. Resolve the content, remove any markers, then run `git add -- "chapter one.crv"` and `git merge --continue`. Driver errors return 2 and leave our file intact.

**Specification (external):** [Tooling and command flags](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#command-flags) and [HTML render options](https://github.com/markup-carve/carve/blob/main/spec/0.2/html.md#options).
