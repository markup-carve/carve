# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

Releases before 0.1.6 are archived in
[CHANGELOG-0.1.md](./CHANGELOG-0.1.md).

## [Unreleased]

## [0.2.4] - 2026-12-31

Carve 0.2.4 closes quotes behind a colon, caps includes at 1,000 per document, writes line breaks in table cells, and adds an optional chart extension.

### Breaking

- One expansion tests at most 1,000 includes, refused ones counted too. Past the cap an include stays unexpanded and is reported with `include-budget`. A host may lower the cap and may not raise it, so split a document that needs more (#8821).

### Fixes

- A straight quote behind a colon or an equals sign closes when a space, the end of the content or closing punctuation follows it. `"Note:"` used to end in an opening quote; the upgrade guide lists the changed forms (#8734).
- A standalone `+` ends a code fence or comment block that opens left of its item's content column. Cases cover which lines, comments, captions and list entries belong to a `+` region (#8472, #8488, #8489, #8497, #8498, #8506, #8520, #8533, #8567, #8589).
- The spec states how percent signs behind an image opener are read: as alt text where an image forms, and otherwise as a comment. Cases cover images and notes over several lines and behind unclosed openers (#8558, #8593, #8596, #8601, #8610, #8622, #8626, #8651, #8662, #8676, #8688, #8703, #8720, #8725, #8733).
- A reference's language wins over the language of its link definition. A line that looks like a caption needs a space or a tab in its gap, and the comment rule names its joining characters (#8507, #8583, #8756).
- An extension written as its fallback keeps its attributes, language and direction on a wrapping `<div>` or `<span>`, also where the renderer drops an attribute. A wiki link with empty text falls back to one empty text (#8495, #8628, #8633, #8673).
- The panel of a tab carries the authored id, classes and other attributes of its tab (#8752, #8880).
- A claimed node that its transform keeps stays core, and 32 claims of built nodes in a row count as a failed transform. An extension node without a required slot is refused (#8685, #8869).
- A line break in a pipe table cell is written as a continuation row, and HTML import keeps a `<br>` in such a cell as a hard break. A row whose breaks would add more than 10,000 empty cells gets spaces, with a report (#8738, #8825).
- An empty list item, description or term is written as its marker and an empty comment, a blank line in a code span as spaces, and a table cell of soft breaks alone as an empty cell. Each is reported (#8804, #8820, #8845, #8899).
- A supplied `colspan` without span marks is written as at most 1,000 columns, and the rest is reported (#8946).
- Where a text needs a repair, one plain fallback escapes its punctuation. Engines may place different backslashes there, but the tree, a second format run and the losses have to agree (#8747, #8761, #8762, #8767, #8779).
- A line comment has no spelling in a line block, so the writer leaves it out with a report. The spec also states how it writes a break at the end of a title or snippet value and a `div` with hard breaks and a name (#8657, #8665, #8686, #8689).
- Each footnote of an expanded document takes a label of its own in the Markdown, plain-text and ANSI exports. Markdown export replaces a label that GFM does not read with `note_1`, `note_2` and so on (#8823, #8900).
- `carve fix` leaves out a fix that would break a reference and rewrites every `+` bullet of a list with uneven markers. A diff marks an unresolved reference as a whole, and `formatWithDiagnostics` lists parse findings in source order (#8603, #8834, #8987).
- `--output` may name an input. A run that has no result for that file leaves it as it was (#8913).
- Writer cases cover needless escapes and the backslashes that notes, carets, arrows, pipes and braces in front of other markup need (#8479, #8480, #8482, #8492, #8493, #8494, #8500, #8501, #8503, #8508, #8526, #8534, #8538, #8543, #8545, #8549, #8562, #8571, #8576, #8577, #8588, #8611, #8646, #8677, #8678, #8699, #8704, #8706, #8719, #8726, #8735, #8758).
- Writer cases pin the report of each lost node, field and text at its own place, also beside another loss, behind a line comment and in joined table cells (#8513, #8528, #8555, #8561, #8590, #8638, #8640, #8654, #8901, #8914, #8943, #8948, #8950, #8955, #8956, #8965, #8968, #8972, #8973, #8976, #8984).
- Extension cases cover the place of an inline source, its fallback, and copies of snippets, links, captions and index entries in extension slots (#8469, #8529, #8530, #8540, #8597, #8613, #8627, #8639, #8643, #8664, #8680, #8708, #8717, #8729).
- Lint cases cover comments in reference labels, joined table cells and extra words on a table fence (#8509, #8522, #8531, #8539, #8541, #8546, #8551, #8552, #8553, #8574, #8575, #8584).
- Bundled cases cover imports, exports, includes, fixes, diffs and list tables: repeated headings, Djot and Markdown losses, captions under a restricted profile and the notes of a refused link (#8765, #8771, #8778, #8796, #8803, #8829, #8842, #8846, #8853, #8865, #8866, #8867, #8876, #8882).
- Import cases cover a code span before an HTML tag, references around tags, trailing form feeds and a carriage return in a snippet line (#8512, #8623, #8625).
- The data row of `deprecated-separator-row` no longer reports a row below a head, a colon between hyphens or a no-break space, and it no longer takes exponential time on a wide row of hyphens with one other cell (#8881, #8975).
- The version and tag lint rules use Carve separators, and the writer escape sample no longer expects a superseded spelling (#8462).
- A report path that leads to an input, to `--output` or to the other report is refused with status 2, also through a link. Before, the report replaced that file (#9001, #9002).

### Improvements

- The optional extension `carve.tableChart` draws a bar, line or pie chart from a pipe table with the attribute `chart` and keeps the table as the accessible data (#8921).
- The new lint rule `markdown-table-separator-row`, on by default, reports the separator row of a pasted Markdown table when every cell has three or more hyphens. `deprecated-separator-row` stays a migration notice for the shorter runs, and the two never report the same row (#8881, #8975).
- Word and Google Docs paste reads CSS page breaks as page breaks. The spec states how the clipboard cleanup treats CSS comments and writes the declarations it keeps (#8636, #8660, #8701, #8745).
- The spec describes the inline SVG option of `img` fences and the fix for a snippet in a heading id. The CLI catalog lists the PHP flags `--option` and `--superscript` (#8470, #8877).
- The author, CLI, migration and upgrade guides match Carve 0.2 and the engines: lazy stanza lines, multiline link definitions, caption ownership, nested continuation markers, and which lint rules are opt-in. The site serves `llms.txt`, a short summary for language models (#8395, #8870, #8871, #8875, #8890).
- The playground keeps your draft when you open a share link, draws chart fences, plays YouTube embeds after a click, keeps empty table rows, and opens the Lint tab without a delay on many findings (#8670, #8891, #8892, #8893, #8898, #8902, #8939, #8951).
- Writer cases specify the escape for a literal mark that a default lint rule reports, the highlight pair behind a comparison sign, and the authored fallback for captions, inline titles, labels, lines and snippets (#8376, #8465, #8402).
- Round-trip and readiness cases cover divs, visible quote children, writer boundaries, diagnostic locations, caption marks and writer readback (#8414, #8419).
- Import cases cover literal colon runs in GFM list items (#8345). HTML import cases pin the diagnostic reported when a blank line or a competing line break splits inline code (#8374).
- Lint repair cases keep stacked fence attributes and a list continuation that starts with a lone dot (#8346). Formatting cases cover the blank line that ends an unclosed item fence before metadata, adjacent delimiters and escaped snippet lines (#8353).
- Shared writer rules and examples specify how to preserve trailing backslashes in nested small caps, table cell escapes and links when writing a document back to Carve (#8354, #8357, #8371).
- Snippet examples show how code include captions expand, where to report a refused expansion once and how deeply nested copies render in full (#8358, #8362, #8360).
- Implementers find the clause cases in one file per lead clause (#8585).

## [0.2.3] - 2026-12-18

Carve 0.2.3 makes style warnings opt-in, defines how code fences carry attributes, and preserves metadata through HTML round trips.

### Fixes

- The comment hint now requires matching delimiters and literal stars inside emphasis (#8298, #8305).
- A hard break counts as content after a text caret. The spec also clarifies which escapes work in image descriptions and when a blank line triggers a diagnostic (#8288, #8318).
- Shared cases check the exact source ranges for unsafe destinations and fence warnings, including files with a byte order mark or a null character (#8277, #8278, #8280, #8281).
- Writer cases cover image losses, adjacent images, strong text, tag and dash boundaries, escaped brackets, and the paths reported when formatting or shortcut links disappear around code (#8267, #8279, #8300, #8320, #8322).
- List cases check how a change of bullet interacts with the nesting limit (#8283).
- Import and writer cases pin the losses and reports for final carriage returns in descriptions, headings and tasks, list markers, typed paragraph boundaries, code across stanza lines, stanza continuations in quotes and items, and multiline stanza math (#8335, #8336, #8339, #8340, #8342).
- The import manifest lists `alignmentClasses` only for HTML. Import examples cover literal pipes in indented GFM text, Djot task continuations, and empty quoted table records (#8252, #8256, #7930, #8284, #8300).

### Improvements

- Style lint rules now require explicit opt-in. Six warnings use narrower criteria to avoid flagging ambiguous text (#8308, #8312).
- Code fence openers accept attributes. The spec defines where the title appears in HTML and how formatters space fences and table cells (#8304, #8310, #8311, #8314, #8259).
- HTML round trips preserve frontmatter and later metadata blocks, including their attributes, in inert templates. The spec explains where carriage returns can be lost (#8285, #8289, #8297).
- Editor examples check that multiline image descriptions and display math survive saving and reloading, and accept either supported figure image representation (#8306, #8309, #8313, #8315, #8317).
- The playground uses the 0.2.2 packages, including the Rust WebAssembly engine, and grammar package 0.2.6 (#8254, #8270).
- The guides explain how to enable the JavaScript Git drivers and identify 0.2.2 as the first release where `carve lint --fix` converts fence line options to attributes (#8303, #8255).

## [0.2.2] - 2026-12-14

Carve 0.2.2 clarifies paste and import behavior, strengthens tree and merge contracts, and adds shared cases for writer losses.

### Fixes

- Djot parser 0.1.37 import cases and BBCode mismatched-closer recovery cases are pinned for the engines (#8174, #8178).
- `carve merge --keep-layout` keeps the layout of ours; its Unresolved fallback and duplicate-sibling conflict have shared cases (C2-T-065, CC-8121, #8180, #8184, #8194).
- Import reports dropped fence info metadata as `import-attribute-dropped`, and fixtures preserve definition language and repeated carrier keys (#8181, #8183).
- Djot unresolved-reference diagnostics are cataloged as `structure-unspellable` (#8200).

- Lint reports `include-no-resolver` for an include when no resolver is configured, as the corrected conformance case now requires (#8122).
- A Djot import readiness case pins a raw-only inline code span inside a list item, with held engine results recorded until their imports preserve it (#8155).

- Imported image alt text keeps escaped fence lines (#8196, #8189).
- HTML table import reads horizontal and vertical alignment from CSS declarations and retires the corresponding engine holds (#8207, #8236, #8195).
- Writer cases now cover empty attributed code, longer empty runs, captions with breaks, text-separated code, and leading empty text, including their reported loss paths (#8213, #8214, #8226, #8229, #8235, #8239).
- Formatter and importer fuzz cases pin their corrected outputs (#8211, #8202, #8203, #8204).
- GFM table note labels with spaces or accents are pinned in the import corpus (#8247).

### Improvements

- Per-rule lint trigger and near-miss pairs are published as spec data (#8182).
- C2-T-082 tree builders and their shared cases cover tree construction (#8185).
- Resolved import fixture expected failures are retired (#8192).

- Every command and flag in `data/cli.json` has a one-line `help` text, with `help_for` where a flag means something else on one command. The engines print it in `carve COMMAND --help` (#8147, #8149).
- `carve import --output` help explains that it writes a file or, with `--directory`, a directory (#8171).
- The U-256 upgrade sample uses the canonical brace escape for a heading attribute (#8172); U-450 explains arrow and comparison runs changed from 0.1 (#8206).
- Code fence line options have a defined lint repair, and opt-in HTML alignment classes have a specified import mapping (#8220, #6948, #8224, #7609).
- Word and Google Docs paste mappings cover nested lists, headings, effective styles, ambiguous emphasis and inherited styles (#8221, #8222, #8225, #8227, #8232, #8234, #6273).
- Bridge media bundles and section ownership are documented, and the editor JSON host corpus records round trips for each bridge (#8240, #6808, #8187, #8044).
- The Playground uses the released 0.2.1 packages, including the Rust WASM engine; site examples and comparison images were repaired (#8153, #8164, #8165, #8223).
- The docs site has page-specific social metadata and a PNG social card; the cheatsheet highlights the 0.2 `+` samples and the Playground preview keeps table borders.

## [0.2.1] - 2026-12-12

Carve 0.2.1 fixes the contracts the engines freeze: node identity, the extension host, typed errors, source ranges and arrows. The upgrade guide covers each break.

### Breaking

- Node identity is a core `id` field in AST 3.0; readers refuse older tree majors and `carve.identity` declarations, while `migrate-ast` converts stored trees (#7785).
- A lone `+` at column 0 directly under a list item or quote attaches the next block, and `- +` starts an item on the next line; descriptions and footnotes are no hosts (C2-B-240 to C2-B-253, #7680). Source that used such a line as text changes shape: escape it as `\+`.
- The writer follows the ordered Stage B escape procedure, so `carve fmt` writes different escapes for some inputs; the tree is unchanged (#7613, #7635, #7644, #7655, #7659, #7684, #7714). Pin the engine version where CI runs `carve fmt --check`.
- The inline spoiler holds its bracket content in `children`, which its renderer writes, with a copy in its fallback (C2-X-064, CC-3542 to CC-3546, #8016). Trees stored from 0.2.0 carry empty `children`; the upgrade guide (Part 8) shows both shapes.
- Source ranges are `startOffset`/`endOffset` everywhere: layout sidecar entries and source patch edits drop `startByte`/`endByte`. Resolver error causes and include cause names are kebab-case (`not-found`, `outside-root`, `unreadable`, `non-text`), and `continuationStyle` `marker_line` becomes `marker-line` (C2-L-009, C2-L-012, C2-T-068, C2-N-007, C2-L-025, #8045). No alias; see Part 9 of the upgrade guide.
- `carve import` writes the nearest source and exits 0 on a `field-unspellable` or `structure-unspellable` loss, reporting it on standard error. It fails only under `--strict-losses` or on a `writer-refused` block group (C2-T-034, C2-W-133, #7845). Pipelines that relied on exit 1 pass `--strict-losses` (Part 5).
- Extension renderers return structured output (`element`, `text`, `fragment`, `content`, `raw`) that the host checks and serializes; output that fails the check is a failed renderer. The extension host contract is frozen as of 0.2.1 (C2-X-034, C2-X-083 to C2-X-085, #7848; Part 6).
- `ImportLimitError` names the `option` (`maxNodes` or `maxDepth`) and the caller's numeric budget as `limit`; HTML import keeps caller-set `maxDepth` (C2-M-114, C2-T-080, #8004; Part 7).
- An `--include-root` that is empty or names no directory is refused with `usage` before any document is read (C2-T-018, CC-3433 to CC-3437, #7878).
- `write` and `writeWithDiagnostics` refuse a layout sidecar that the schema, C2-L-008 or C2-L-058 rejects with `CarveLayoutError` and write nothing (C2-W-001, C2-L-058, #7867).
- `labels` refuses a key that is neither a core label key nor a qualified extension name, and the block spoiler reads its own `carve.spoilerBlock` label (C2-H-125, #8076, #8049).
- `<=>` is text and no longer renders ⇔; write `<==>` for ⇔. The arrows are exactly `-->`, `<--`, `<-->`, `==>`, `<==` and `<==>`, plus the long arrows `--->`, `<---`, `<--->`, `===>`, `<===` and `<===>`, which render ⟶ ⟵ ⟷ ⟹ ⟸ ⟺. `->`, `<-`, `=>`, `<->` and runs of four or more `-` or `=` stay text, and `carve fmt` writes every arrow as typed (C2-I-115, C2-W-078, #8096, #8099, #8105, #8110).
- Six new smart punctuation kinds, `long_rightwards_arrow` to `long_left_right_double_arrow`, hold the long arrows; code that matches every kind needs the new cases. Trees stored from 0.2.0 that hold `<=>` as `left_right_double_arrow` fail the reader's source check, since that kind's source is now `<==>` (C2-A-098, #8105, #8110).

### Fixes

- The comparison signs need their exact run: `!==`, `>>=`, `<<=` and `f >=> g` stay text instead of rendering `≠=` or `>≥` (C2-I-117, #8098, #8105).
- `deprecated-bare-highlight` lint and `carve fmt` no longer pair an `=` that touches `<`, `>`, `=` or `!`, so `<=>`, `>=>`, `<=<` and `=>=` keep their source unescaped (C2-W-147, CC-8110 to CC-8115, #8109, #8113).
- Writer cases pin the blank line in front of a first paragraph that would read as frontmatter and the escaped backticks of imported links (CC-8102, CC-8103, #8090, #8091, #8100), and shared HTML import fixtures pin diagnostic ranges around tables and `head` (C2-M-081, #8106).
- The writer's Stage B repair (C2-W-088) runs a kind rescue before it reports a loss, repeats the requested repairs after it, reaches every C2-W-125 placement, and escapes a whole chain of braced closers in one text node, so sources that reported a loss in 0.2.0 now write and read back (#7877, #7880, #7886, #7896, #7907, #7912, #7920, #7926, #8018, #8024, #8033).
- Writer cases: a braced comment opener before a line break takes no space (C2-W-022, #7905), a continuation fragment ending in a hard break stays on its row (C2-W-067, #7911), multiline braced comments in quotes and list items format to themselves (#8062, #8071), a ruled code span line break (#8093), and a term-only typed opener (#8094).
- Clause cases pin brace lines below escaped fences and after the column-0 plus (#7811, #7916, #7924, #7925, #7939, #7940, #7948, #7949, #8032), notes and closers at the depth cap (#7928, #7934, #7944, #7946, #7997), and writer escape rows around reported kinds, early-closed pairs, line blocks and braced openers (#7932, #7967, #7977, #7992, #7996, #8006, #8015, #8026, #8073).
- Clause cases pin snippet and reference shapes: a bracket in a snippet definition, a footnote reference in a used snippet, references in a claimed div, and attribute snippet text loss (#7908, #7917, #8017, #8048).
- A cross-reference that a profile degrades draws on the derived-text budget and falls back to its key past it (C2-H-201, CC-3524, #7994).
- A parser-inserted HTML element reports its diagnostic range at the source token that caused it (C2-M-081, CC-3573, #8081).
- Lint bracket pairing skips brackets inside formed attribute values, and an empty span attribute run is pinned (C2-W-107, #8085, #8086).
- Extension output attribute names may start with `_`, so an authored `_` key no longer turns a claimed node into its fallback (C2-X-084, CC-3571, #8076).
- Layout and import results name their tree field `tree`, not `document` (C2-T-005, C2-T-076, #7805).
- The GFM table-shaped paragraph import fixture expects the 0.2.0 output (#7998).
- C2-X-074 names the hex forms `carve.colorSwatch` accepts: 3, 4, 6 or 8 digits in either case, with alpha in the 4- and 8-digit forms; CC-3558 pins them (#8030).
- Djot image references to a heading use its native id in shared import fixtures (#7758).
- A CRLF Djot attribute line reports no removed soft break in the shared import fixtures (#7759).
- Table cases pin head marks and cell columns after a row span crosses an empty row (#7760).
- CRLF rejected-comment import cases agree with their LF counterparts (#7762).
- Leaf-block writer cases cover backtick-kind rounds in headings and cells, and a caption reference (#7763).
- Lint data emits one warning per unmatched attribute candidate and warns for empty blocks outside span runs (#7765).
- A code-span link paragraph falls back to reported openers in its clause case (#7766).
- Clause cases pin bracket-led lines below an escaped colon fence inside a container (#7767).
- Shared import fixtures preserve an authored placeholder-like comment (#7774).
- Tree merge reports a concurrent sequence edit when a move separates the anchors of another side's insertion (#7778).
- Leaf-block cases limit heading and header-cell escapes to the reported backtick kind (#7784).
- Render-loss cases pin source paths around snippet copies and following authored nodes (#7792).
- Beginner docs correct Carve examples, AST version claims, and broken links (#7793).
- HTML import under `strictLosses` refuses with `render-loss` instead of returning a result, and text broken by a line break inside an inline element of a table cell is joined (#7726, #7727).
- Definition attributes merged into a reference survive the HTML round trip in `data-carve-ref-attrs`, and the rebuilt definition subtracts only what it keeps (C2-H-224, C2-H-225, #7716, #7719).
- Clause cases correct the render-view origin of a block snippet use and a paragraph position (CC-3019, CC-3021, #7620, #7627), pin a lazy list marker line below a quoted list in a description or footnote (#7640), and the final-brace lint range of an unmatched quoted attribute (#7691, #7697).
- Caption cross-reference titles use later number marks, header hard breaks format stably, and a task item without text gets an accessible name (#7647, #7677).
- HTML import refuses an `allowLosses` value that is no render-loss code and a `maxLosses` that is no count, as the render does (C2-H-204, C2-H-205, #7735).
- Clause cases pin the span counts of a supplied table, where marks derive counts and an imported count stays on a cell no mark joins (CC-3291 to CC-3294, #7746), and three Stage B writer repairs around emphasis, strong and glued backticks in captions (CC-3295 to CC-3297, #7748).

### Improvements

- `data/errors.json` lists the fields and `reason` codes of the 13 typed errors, and new clause C2-T-080 binds engines to them; refusal cases may pin `reason`, `option`, `limit` and more (#7850).
- `--version` writes `<engine> <version>`, `-h` and `-V` work on every command, and engine-only flags are listed as `engine_flags` in `data/cli.json` (C2-T-081, C2-T-008, C2-T-003, #7852).
- Lint entries come in source-position order (C2-W-164, #7903), and a plain-text lint line from an included file ends with `(included from FILE:LINE:COLUMN)` (C2-T-019, #7931).
- `renderDiff` alignment has a 4,000,000 pair budget, a whole inserted or deleted item holding blocks is marked block by block, and new DR cases cover endnotes, cross-references, code, table cells, degraded lists and blocks that render nothing (C2-H-220, C2-H-221, #7971, #7987, #7951, #7957, #7958, #7963, #7968, #7980, #7993).
- `data/node-slots.json` gives every slot a kind (`inlines`, `blocks`, `node`, `nodes`, `extension`, `metadata`) for writer and importer walks (C2-A-026, #7845).
- Extension matchers receive the claimed core node and its source record (C2-X-007, C2-X-009, C2-X-011, C2-X-080, CC-3537, #8005).
- Shared import fixtures harvest the engines' BBCode tests and add Djot, GFM and BBCode cases for list ownership and columns, comment runs, note-call attributes, escaped braces, whitespace-only code lines, fence lines, block tags in table cells and nested marks (#7814, #7818, #7834, #7819, #7824, #7829, #7831, #7901, #7904, #7906, #7914, #7918, #7972, #8072).
- Upgrade guide PHP examples use carve-php's final public namespaces and typed options (#8028, #8038).
- The upgrade guide points the 0.1 tabs factory to `tabs()` in `@markup-carve/carve/extensions` (#8104).
- Shared import fixtures drop document-level import provenance from fifteen ticket rows, which the fixture contract leaves out (#8007).
- `data/cli.json` lists the engine-only commands `call` and `region` in a new `engine_commands` list (#7889, #8000).
- The GFM linked image reference import fixture is covered by the shared ratchet (#7750).
- A staged tree-summary case covers a move between reordered parents (#7757).
- Shared import fixtures retire Rust reference-link holds (#7768).
- Shared import fixtures retire a Rust Djot reference hold (#7769).
- Shared import fixtures retire Rust holds fixed by dialect switches (#7770).
- Shared import fixtures retire Rust GFM abbreviation and heading-id holds (#7771).
- Shared import fixtures retire Rust Djot holds fixed by writer repairs (#7773).
- A tree typography case covers metadata slots within a text run (#7775).
- Shared import fixtures retire a Rust hold fixed by the attributes switch (#7776).
- The upgrade path reports and rewrites 0.1 `:name[...]` semantic names (#7783).
- Shared import fixtures retire Rust Djot holds fixed by the batch (#7786).
- Shared import fixtures retire the remaining Rust Djot image-alt holds (#7787).
- Rendering adds opt-in `idPrefix` for every generated id, cross-reference display forms, semantic `q` spans with cite precedence, and readable tree diff output (#7641, #7656, #7657, #7634, #7628, #7629).
- Tooling adds render views with snippet origins, append-only streaming sessions, prepared lint handles, compact lint summaries, and tree typography for editor text (#7614, #7631, #7645, #7646, #7652, #7660, #7653).
- 0.1 features return as 0.2.x contracts: three-way tree merge and version 2 source patches, reversible tree patches, the table preservation report and BBCode import (#7687, #7689, #7692).
- The AST adds declared host node identity, typed annotation range data and a classification of additive constructs (#7633, #7650).
- Lint adds a rule for a heading id that changes with a snippet and two inline syntax hints, and publishes a shared operator matrix (#7622, #7649, #7639).
- Shared import fixtures for HTML, BBCode, Djot, GFM and CommonMark, with more Djot and BBCode import cases (#7690, #7710, #7711, #7577, #7632, #7671, #7642, #7739).
- Upgrade guide: row U-448 for a comment in front of a block image, and why 0.2 has no version stamp (#7664, #7672, #7617).

## [0.2.0] - 2026-12-04

Carve 0.2 replaces 0.1 as the current language. The specification is written fresh in ten documents under `spec/0.2/`, every example in it is a conformance case the engines test against, and the docs site describes 0.2. Documents written for 0.1 need `carve upgrade`; the 0.1 text stays on branch `0.1` for 0.1.x patch releases (#6872, #6087).

### Breaking

- 0.2 syntax and processing rules replace 0.1, and some 0.1 documents render differently. A list or quote directly under a paragraph line needs a blank line, `~~~` fences, `+` continuation lines and GFM separator rows are gone, and only `/` and `*` pair as bare emphasis delimiters. Run `carve upgrade` on each 0.1 file; [Upgrading from 0.1](docs/upgrade-0-2.md) lists every change with old and new source (#6040, #6041, #6583, #6586, #6893).
- Trees move to AST 2.0: lists and tables use `children`, and source spelling and positions move to the layout sidecar (`parseWithLayout`). A 2.0 reader refuses another major version; convert stored trees with `carve migrate-ast` (#6042).
- Explicit raw HTML is off by default: set `rawHtml: true` or pass `carve render --raw-html`. Bare HTML tags in the source render as text (#6043).
- The 0.1 `headingLevelShift()` extension is replaced by the core render option `headingShift`, and the 0.1 change format and three-way merge by JSON Patch (`diffTree`, `applyPatch`) (#6325, #6326, #6114).
- The README, docs and specification name the reference program `carve` (was `carve2`) and the carve-js package root as the 0.2 entry point (was `v2/src/index.ts`). C2-T-002 no longer allows a second program name beside 0.1.
- Docs highlight `carve` and `crv` fences with the carve-grammars `carve` grammar; the `carve2` grammar alias is gone (#6072).
- The 0.1 oracle is gone from this line: `resources/` (grammar, clauses, schemas, conformance pack, drift ledgers), the `scripts/spec` model, the 0.1 corpus and fixtures under `tests/`, their scripts and npm scripts, and their CI jobs. The docs no longer publish the 0.1 rule index or the 0.1 JSON schemas. The 0.1 oracle stays on branch `0.1` for 0.1.x patch releases.

### Fixes

- A body header list kept in attrs makes no body keys beside it (C2-W-136, #6874, #6875).
- `decodeTree` lifts envelope-only declarations onto the root (C2-A-013, #6889).
- An image whose alt text is unknown has neither `alt` nor a decorative mark (#6804, #6810).
- The docs reload once when a deploy removed the page's hashed assets, touch hover no longer sticks in the playground, and the playground preview draws no divider under `h2` (#6739, #6365, #6504).
- Lint: `block-opener-without-blank-line` no longer reports the second of two stacked attribute lines above a paragraph, and it exempts only the attribute block itself (#6895, #6899).
- Lint: `deprecated-cell-alignment` reports an alignment run before an empty cell (#6912), and `table-row-cell-count` reports a continuation row that adds a cell past the last column (#7131).
- Lint: a footnote key defined twice and never used is reported once, and a footnote reference inside a snippet definition counts as resolved (#7118, #6926).
- Lint: the overindented-opener messages use the 0.1 owner wording again, a footnote body is measured from the marker column plus two, and a footnote starts on its marker line, not on the attribute line above it (#7128, #7139).
- Tooling positions count line 1 after a leading byte-order mark (C2-T-041, #6938).
- A one-cell row of a list table gives a tight cell list (C2-M-112, #6902).
- A frontmatter id is a lookup key and no anchor (C2-A-039, #6981), and `tabsGroup` is among the label keys only extensions write (C2-H-125, #6984).
- `headingIds: 'ascii'` keeps the case and the characters its table cannot map; the clause no longer promises the 0.1 ids byte for byte (C2-H-022, #7173).
- The upgrade map corrects eight rows and adds U-445 for attributed bracket spans at the 0.1 depth cap (#6909, #6951).

- Import and rendering limits bound deeply nested inline content and line-block work (#7449).
- HTML line-block import keeps authored line feeds, hard breaks, spaces, and accurate loss ranges (#7387, #7410, #7419, #7430, #7434, #7450, #7452, #7489).
- GFM, Markdown, and related import cases pin references, footnotes, task boxes, escaped titles, and list or table boundaries (#7421, #7432, #7455, #7456, #7467, #7481, #7485, #7490, #7500, #7504, #7505, #7511, #7514, #7532, #7536, #7537, #7540, #7543, #7553, #7559, #7560, #7565, #7574, #7575, #7594, #7597).
- Djot import cases pin attributes, references, headings, lists, and div labels (#7401, #7403, #7427, #7437, #7482, #7497, #7526, #7552, #7567, #7580, #7588, #7595).
- HTML import cases pin images, captions, references, attributes, and document language handling (#7391, #7447, #7518, #7525, #7529, #7530, #7538, #7555, #7586, #7593).
- Extensions keep their claims, captions, titles, references, and document scope (#7393, #7406, #7557, #7564, #7568, #7585, #7591).
- The writer and upgrade guidance keep literal content and escapes in captions, cells, references, and definition labels (#7400, #7417, #7451, #7462, #7480, #7499, #7501, #7512, #7520, #7531).
- Conformance cases and clauses clarify source positions, lint options, and remaining block or inline boundaries (#7407, #7413, #7415, #7428, #7457, #7487, #7498, #7551, #7569, #7578).
- Djot import readiness keeps caret paragraph text outside tables; the conformance output no longer drops it (#7601).

### Improvements

- Inline extensions: the name does not end with `-` or `_` (C2-I-094), the form does not start directly behind a colon, so `std::vec[0]` stays text (C2-I-129), and an empty `{}` behind the bracket adds nothing, as on a span (C2-I-040, #7271).
- A leaf extension line, `::name[label]{attrs}` alone on its line, is a one-line block for embeds and placeholders: a `leaf_extension` node that renders as `<div class="ext-NAME">` without a handler, and that a block leaf matcher can claim (C2-B-238, C2-B-239, C2-A-222, C2-X-080, C2-H-218, #7274). Brackets inside a code span in the label do not count, as in an inline extension.
- A div name may be glued to the colon run: `:::note` opens the same admonition as `::: note`; the writer keeps the spaced form (C2-B-119, #7271).
- The 0.2 AST schema makes snippet-use references follow their slot mode, carries annotation data and envelope declarations, and keeps body header lists in attributes without adding body keys (#7375, #7372, #6886, #6889, #6875).
- HTML import spells empty collapsed and shortcut references as full references, preserves empty links and their destinations, collapses or repairs nested figure groups, and keeps an authored admonition `aria-label` (#7374, #7356, #7328, #7312, #7296).
- The HTML round-trip loss table covers passed-through raw HTML blocks and the blocks a `footnotes` directive places (C2-H-195, #7329).
- Leaf labels ignore brackets inside code spans, diagram renderers preserve quoted fence titles, and repeated table-of-contents placements share an output budget (#7303, #7294, #7283).
- Snippets: a `{$name}: value` definition and `{{ $name }}` uses, across included files, with lint for unknown, unused and duplicate names (#6395, #6830, #6865, #6866, #6868).
- `=` headings beside `#`; headings, terms and captions continue on indented lines; link titles, abbreviation expansions and reference labels may wrap (#6881, #6882, #6883, #6589).
- Shortcut references link when a definition exists, full references reach headings, and references in included files resolve against the including file. Ordered lists take task boxes, and letter and roman markers need one space (#6048, #6882).
- Same-kind emphasis nests; inserts, deletions and editorial comments take `author` and `datetime` (#6798, #6478).
- Typed metadata blocks (`---yaml`, `---toml`, `---json`) may start later in a document (#6324, #6366).
- Render options `softBreak`, `allowLosses`, `maxLosses` and `codeBlockRenderer`, and the library call `positionOf` (#6091). Citations render numbered or author-date (`carve.cite` mode, #6756).
- One command line and library surface across engines (`tooling.md`): `import --from html` with editor adapters, `flatten`, `diagnostics`, `fix`, `migrate-ast`, and a flag for every render option (#6126, #6527).
- HTML import: list tables come back through the `listTable` option, page breaks import as `{.page-break}` on `***`, and the table and import rulings are written in (#6771, #6780, #6799, #6816, #6814, #6836).
- Lint adds 27 rules on by default and 16 migration notices for text 0.1 read differently (`carve lint --upgrade`) (#6211, #6821).
- Annotation ranges may carry data (C2-A-214, #6886); profile reports cover definitions, comments and frontmatter outside an allow-list profile (#6876, #6877, #6878, #6879).
- The docs add a What's new in 0.2 page and a full 0.2 home page, and the playground gains a Clear action, upgrade, lint-fix, import and export tabs and the spoiler forms (#6881, #6887, #6890, #6373, #6330, #6476).
- A block snippet use takes no attribute line (C2-B-096, #6897).
- HTML import: a bare `<picture>` around one `<img>` gives an image paragraph (C2-M-013, #6986); an empty `<li>` or `<dd>` holds an empty line comment, so `carve import` no longer refuses it (C2-M-116, #7161); a multi-line display formula gets no `math` role (C2-M-023, #7187); the caller's `maxNodes` budget and a 1,000-cell `colspan` clamp are specified (C2-M-114, C2-M-115, #7093).
- Extensions: `carve.colorSwatch` claims every `:color[value]` and writes the fallback for a value that is no color (EXT-124, #6985), and an SVG child in a foreign default namespace loses its subtree (C2-X-059, #7019).
- The apostrophe is its own smart punctuation kind, so a locale no longer turns it into a closing single quote (C2-I-105, #7160).
- A resolved reference takes `tooltip` from its definition, `colon-fence-length-mismatch` leaves a nested anonymous div with its own closer alone, and an imported `<img>` without `src` is an image the writer reports as `image-src-unknown` (#6978).
- The diagnostic catalog adds `migration-loss` and states the boundary of the directory migration report (#6936). The Rust engine drops its `render --to carve` value: use `carve fmt`, or `carve flatten` to expand includes (#6949, #6952).
- Shared cases: AST limits, URL probes, `s`, `u` and `strike` import and the standard extensions (#7012); the 34 lint authoring documents of 0.1 as clause cases, with a parity job across the three engines (#7014); writer cases for 19 migrated trees (#7181); whitespace-only tails after a bare fence opener (#6916).
- Upgrade guide: PHP and Rust API sections and the PHP `--xhtml` flag (#6906, #6954), rows for the 0.1 import modes `safe` and `semantic` (#6947), the carve-js output changes the 0.1.17 tests found (#7171), and a note that `carve fmt` output may change within 0.2.x (#7025).
- Docs: the upgrade guide has one page per area (#6967), broken site links, navigation entries and in-site anchors are repaired (#6904, #6925), and the docs, the README and the upgrade guide describe 0.2.0 as released, with registry install lines and `carve upgrade` from the npm package (#7190).
- The upgrade guide covers additional 0.1 forms, mention destination and code-span masks, Djot word attributes, and compatibility decisions (#7364, #7242, #7211, #7201, #7207, #7206, #7200, #6893, #6892).

### Known issues

- `carve fmt` output, including where escapes go, can differ between engines and may change in any 0.2.x release; pin the exact version where CI runs `carve fmt --check` (#6579).
- A task item without text gets an unnamed checkbox (#6928).
- HTML import of deeply nested lists takes superlinear time before the depth limit refuses them (markup-carve/carve#7563).

## [0.1.14] - 2026-11-12

The spec settles one attach rule for `+`, a four-step block layout, a braced table alignment spelling and a canonical `***` thematic break. The executable spec model now follows the layout clauses across lists, descriptions, quotes, notes and comments, and the corpus pins the readings the engines owe.

### Breaking

- Importers no longer read `data-djot-*` carriers, including `data-djot-src`; only `data-carve-*` is read. Writer output does not change (CARVE-P10-020 retired, #5735, #5738).
- The `a11y/heading-jump` lint alias is gone; only `heading-level-skip` names the rule in config and suppression directives (#5735).

### Changes

- Table cell alignment is written as a braced attribute (`|={>} Price |`). The 0.1.13 prefixes (`|=>`, `|<`) stay readable through 0.1.x, `deprecated-cell-alignment` reports them and `fmt --migrate` rewrites them (#5092, #5093, #5094, #5100, #5102).
- The canonical writer writes every thematic break as `***` and native `|=` table headers; `thematic-break-spelling` hints at other spellings (#4982, #4984, #3870, #5064, #5097, #5089).
- A lone `---` on the first line opens frontmatter that runs to the end of the document, and a frontmatter opener's rest is a format token or nothing (#5085, #5096, #4402, #3700).
- A definition term is one line; a letter or roman marker with a dot needs two spaces; `(c)` and `(r)` stay text; single-hyphen arrows are gone and an arrow needs its exact hyphen run; a mention or tag name holds at least one ASCII letter (#4894, #4828, #4824, #4831, #4851, #4705, #4826).
- One attach rule covers every `+` host. A refused `+` reads as a plain letter, is escaped by the writer when the block below would attach, and skips invisible lines before testing the next one (#4427, #4433, #4877, #4483, #4576, #5073, #5074, #4413, #4467).
- Block layout is stated as four steps and one container table, and one-line invisible content is erased before layout (#3887, #4990, #5078, #3895, #3908).
- Plain text writes nothing for a cell a span covers, so `| Summe netto | < |` becomes `Summe netto` instead of `Summe netto |` (CARVE-P11-082, #5546).
- PART 0 and PART 9 are organized around eight principles, and the block layout core is consolidated under them (#5703, #5737, #5741, #5734).
- One ordered rule decides what an open fence takes (#5498).
- `+` attachment ownership is specified across every block host, with the ruled boundary and tail cases (#5658, #5704, #5716).
- The 2026-11-09 rulings, the R3, list-region and source-region rulings, and the bracket-region rulings are written into the text and the model (#5587, #5579, #5560, #5600, #5576, #5618, #5608, #5674, #5683, #5623, #5625, #5634).
- A refused brace run claims no lines and a multi-line run inside a container takes no lazy lines (#5830); a marker-line brace run is measured from its written brace and the container body column (#5748, #5805, #5799, #5816, #5845).
- Leading tabs in nested payloads are measured per frame (#5755, #5782).
- An own-line `+` fence keeps its payload columns after a blank in every host (#5855, #5861).
- Lint hints on a refused own-line continuation offer (#5736, #5739).
- An invalid language tag renders through inline parsing (#5680).

### Fixes

- Continuation `+`: first-block attachment, attached fences, refused markers and quote, item, description and note hosts read the same way in the model and corpus (#3740, #3795, #3802, #3937, #3942, #3984, #3994, #4009, #4070, #4082, #4091, #4123, #4210, #4221, #4224, #4225, #4242, #4251, #4256, #4261, #4262, #4267, #4272, #4290, #4319, #4341, #4344, #4353, #4394, #4401, #4403, #4420, #4422, #4423, #4425, #4436, #4444, #4518, #4520, #4599, #4603, #4612, #4649, #4650, #4657, #4702, #4703, #4704, #4731, #4782, #4832, #5019, #5041, #5042, #5050, #5058, #5060, #5128, #5343, #5253, #5302, #5310, #5338, #5347, #5350, #5375, #5385, #5386, #5388, #5390, #5397, #5402, #5403, #5406, #5412, #5424, #5431, #5435, #5438, #5440, #5454).
- Lazy lines fold into the deepest open paragraph and move with the frame they missed, through notes, fences and quotes (#3702, #3853, #3878, #3911, #3926, #3979, #4268, #4276, #4286, #4302, #4419, #4484, #4505, #4695, #4753, #5239, #5248, #5264, #5276, #5286, #5328, #5333, #5344, #5409).
- List items measure content against their own content column; markers between an item's columns, task boxes, tabs after a marker, blank and invisible lines and looseness follow the clauses (#3704, #3707, #3708, #3711, #3736, #3788, #3836, #3846, #3848, #3883, #3998, #4027, #4056, #4090, #4110, #4124, #4125, #4206, #4244, #4249, #4360, #4373, #4492, #4493, #4535, #4540, #4542, #4605, #4635, #4636, #4655, #4747, #4754, #4756, #4761, #4766, #4777, #4780, #4787, #4788, #4789, #4792, #4819, #4844, #4879, #4897, #4899, #4900, #4904, #4913, #5008, #5043, #5047, #5052, #5070, #5072, #5079, #5133, #5165, #5277, #5283, #5316, #5342, #5353, #5366, #5371, #5380, #5382, #5389, #5394, #5395). An attribute line between two sub-lists loosens the item.
- Description lists and definitions: separators measure from the term, abbreviation definitions define in every container, comments and one-line definitions close no container, and a comment between a term and its description is the description's first child (#3703, #3758, #4049, #4102, #4197, #4331, #4361, #4432, #4434, #4507, #4743, #4751, #4820, #4874, #4884, #4902, #5002, #5169, #5175, #5180, #5301, #5306, #5354, #5361, #5377, #5448, #5460).
- Quotes: ownership after a blank, quoted colon lines, caption after a quote and comment-only quotes (#3732, #3785, #4035, #4330, #4424, #4428, #4601, #4744, #4823, #5036, #5351, #5444).
- Code and comment fences open without a closer lookahead, keep blank lines and payload when nested, close only at their own column, and keep their language with invalid metadata (#3716, #3760, #3783, #3900, #3969, #4006, #4012, #4032, #4046, #4443, #4653, #4656, #4825, #4955, #5076, #5287, #5423, #5428).
- Comments: `%%` is removed before the delimiter stack runs, braced comments count as nothing for flank tests, a comment-only paragraph is invisible at any length, and comment spans in line blocks, notes and descriptions close where written (#3993, #4052, #4063, #4202, #4311, #4321, #4523, #4536, #4595, #4609, #4662, #4746, #4817, #4821, #4843, #4853, #4869, #4872, #4882, #4885, #4896, #4954, #4975, #4991, #5000, #5025, #5033, #5183, #5196, #5202, #5204, #5208, #5219, #5224, #5313, #5355).
- Tables: continuation rows and cells, span markers, escaped pipes, widths, overlapping header ranges and dropped authored rowspan or colspan (#3739, #3868, #3872, #4188, #4211, #4281, #4519, #4528, #4530, #4598, #4600, #4611, #4637, #4659, #4779, #4783).
- Inline: the inline pairing procedure is normative; braced openers, combined tokens, the delimiter stack, arrows, attribute runs, heading ids, abbreviations, cloned headings, reference labels and quote direction follow it (#3672, #3682, #3683, #3684, #3686, #3689, #3720, #3721, #3722, #3755, #3776, #3781, #3790, #3834, #3880, #3888, #3893, #3906, #3914, #3924, #3932, #3946, #3953, #3962, #3982, #3983, #4001, #4026, #4040, #4053, #4096, #4107, #4114, #4139, #4144, #4169, #4187, #4198, #4201, #4204, #4215, #4241, #4265, #4273, #4301, #4336, #4337, #4350, #4388, #4429, #4430, #4485, #4487, #4508, #4527, #4529, #4531, #4534, #4561, #4578, #4597, #4602, #4604, #4664, #4706, #4709, #4733, #4764, #4778, #4781, #4836, #4839, #4840, #4842, #4845, #4847, #4854, #5054, #5086, #5087, #5255, #5270).
- Block structure: Carve whitespace only, lead tabs, div closers, block image promotion, captions, TOC placement, line-block stanzas and hard-break divs (#3712, #3731, #3744, #3831, #3833, #4119, #4172, #4186, #4196, #4248, #4285, #4414, #4417, #4517, #4594, #4596, #4607, #4646, #4665, #4797, #4871, #4887, #4893, #4978, #5088, #5295, #5392, #5439, #5442, #5449).
- Includes: CSV and TSV selection, invalid line ranges, captions after code includes, empty delimited includes and per-file render losses (#3763, #3765, #3787, #3804, #3858, #3958, #4707, #5425).
- AST: line block breaks, cloned heading inline nodes, colspan or rowspan of 1 validates, link reference definition spans and `pos` across erased comments (#3705, #3726, #4652, #4969, #5146, #5232).
- Footnotes and `+`: losing duplicate definitions, passed and interleaved note bodies, note-attached lists and fences, lazy frames after a missed note, quoted gaps and siblings around a winning note (#5474, #5492, #5466, #5482, #5511, #5504, #5502, #5519, #5522, #5489, #5528, #5499, #5531, #5512, #5538, #5534, #5550, #5547, #5520, #5559, #5581, #5616, #5560, #5601, #5620, #5627, #5640, #4085, #5747, #5932, #5933, #5477, #5503, #5514, #5518, #5523, #5529, #5530, #5535, #5537, #5543, #5563, #5628, #5630, #5642, #5654, #5707, #5749); an attribute line in a passed note's body stays in the note, a passed note's lines are measured per frame, and lint reports a losing duplicate note's `+` (#5962, #5966, #5965).
- Brace and comment runs: refused-run followers in every host, valid runs through brace- and block-shaped continuations, written brace columns after quotes, task boxes and glued attributes, comment-only braced paragraphs and lazy comment openers (#5496, #5561, #5594, #5740, #5752, #5756, #5762, #5772, #5773, #5787, #5788, #5800, #5804, #5811, #5818, #5792, #5826, #5820, #5844, #5837, #5841, #5850, #5851, #5853, #5854, #5863, #5874, #5796, #5822, #5827, #5829, #5835, #5629, #5564, #5743, #5761, #5791, #5793, #5807, #5815, #5817, #5819, #5824, #5832, #5843).
- Tabs: a tab-led one-line opener, a tab-led quoted run's follower and verse leads are measured per frame (#5719, #5828, #5881, #5878, #5885, #5905).
- Glued-brace and line-block columns count code points, so an astral character is one column (#5984, #5989).
- Lists, descriptions and fences: unclosed backtick and fence followers in refused paragraphs, quoted attribute runs, unpaired fences, off-base and exact colon runs and lazy description text; a term on an item's marker line opens its description (#5549, #5600, #5622, #5606, #5710, #5717, #5763, #5573, #5624, #5631, #5713, #5974).
- Inline: DEL in heading slugs, caption code spans, attributes and escaped table closers in open code spans, dollar sequences in code attributes, forced spans around cross-reference atoms, heading references and nested links with inline notes, unresolved notes in task labels (#5462, #5641, #5638, #5667, #5668, #5669, #5659, #5665, #5664, #5666, #5821, #5872, #5643, #5825).
- Security: CSS escapes are decoded before the style security probes run, and the denied-destination rule binds every importer (#5660, #6011).

### Improvements

- The conformance pack, rule mutation gate, structural round-trip exceptions and block ownership traces give engine authors per-case checks; edge-case files, drift ledgers, rule-index pages and include vectors are regenerated and organized for review; a conformance page publishes per-engine badges (#4983, #3954, #3971, #3981, #3995, #4132, #4506, #4543, #4546, #4562).
- The spec model refuses shallow lazy attribute runs at their source column (#5216).
- HTML and Markdown import: GitHub alerts become admonitions, Markdown HTML comments become comments, attributes are written once, unresolved references and plain `<hr>` follow the spec (#3692, #3886, #4533, #4981).
- Markdown export: link-label brackets, spaced thematic breaks, Markdown habit lints and kept footnote attributes (#3757, #4852).
- Formatter: writer cases for `!` before links, formatter diagnostics, one layout per shape where writers differed, italic braces around word-flanked slashes, duplicate abbreviation carriers (#3738, #3791, #3812, #4857, #4970, #5158).
- Lint: authoring lint and suppression are specified, fragile constructs warn, HTML comments and glob shapes are reported, `fence-delimiter-indentation`, `raw-block-syntax` and `ordered-list-split-by-indent` retire (#3800, #3806, #3839, #4005, #4833, #4848, #4856, #5005).
- CLI and API: error statuses and categories and the HTML API fragment terminator are specified (#3756, #3794).
- The reference engine pins move to current carve-js main and the conformance ledgers follow; the corpus pins model readings the engines owe (#3675, #3687, #3691, #3693, #3694, #3753, #3754, #3801, #3864, #4446, #4539, #4541, #4838, #4875, #4908, #4977, #4985, #4989, #5020, #5090, #5173, #5186, #5228, #5990).
- Spec text: provenance and rationale move out of normative clauses, stale references are repaired, and the review rounds' findings are applied (#3661, #3668, #3669, #3670, #3673, #3674, #3717, #4173, #4192, #4452, #4477, #4480, #4486, #4491, #4521, #4522, #4547, #4558, #4575, #4593, #4624, #4625, #4626, #4638, #4679, #4696, #4701, #4730, #4818, #4822, #4841, #5117, #5118, #5143, #5147, #5148, #5149, #5150, #5154, #5155, #5244, #5681).

## [0.1.13] - 2026-10-25

The spec adds progress and blocked task states, settles import and escaping rules, and improves marker colors in the playground.

### Fixes

- Heading IDs are reserved before admonition IDs, and lazy attribute text stays in its nested description paragraph (#3630, #3611).
- One space after `%%` is the comment separator and is consumed. Only spaces can pad an empty link destination; a tab cannot. Escaped Markdown destination parentheses follow the specified rule (#3627, #3626, #3606).
- Fence metadata placement, no-language fence title loss, and canonical backslash and caret escaping are specified precisely (#3625, #3644, #3624).
- Governing clauses and reviewed examples use the settled wording (#3643, #3642).
- Display math with trailing attributes still takes a following caption (#3650).
- The executable spec model ends a list item at a marker-column line after a blank that follows a closed nested body, as the layout rules require (#3656).

### Improvements

- Task lists recognize progress `[/]` and blocked `[!]`; `[_]` is now an open alias. Corpus fixtures cover parsing, HTML import and round trips (#3645).
- The playground distinguishes table roles and colors list, checkbox and continuation markers consistently (#3614, #3616).
- The reference engine pin moves to JS 0.1.15, with covered-column and AST conformance fixes and cleared parser drift (#3596, #3602, #3612, #3649, #3657).
- The reference JS pin now reproduces the new task-state fixtures, so the temporary parser, HTML import and round-trip drift declarations are removed (#3653).

## [0.1.12] - 2026-10-24

The spec now settles several container, table, and writer edge cases. The playground also gains native formatting and an updated demo.

### Fixes

- Refused `+` markers stay in the paragraph or list item that owns them, and writers use the nearest column that preserves their text (#3549, #3563, #3570, #3572, #3575).
- Quoted continuation markers attach at the correct quote depth, and a wrapped attribute in a definition body or a quote no longer keeps the next line inside that container (#3578, #3592, #3593).
- Definition separators to the left of an item's column remain in its body, definition marker lines follow the list marker comment rule, and item-relative tabs and quoted lazy lines retain their intended owners (#3543, #3545, #3548, #3551, #3559, #3569).
- A quote after a trailing slash closes before punctuation or whitespace (#3555).
- A table cell holding only `<` or `^` reads as a span marker however it is padded, and spans, alignment defaults, and header scope follow physical table columns across renderers (#3576, #3586, #3587, #3589, #3590).

### Improvements

- Markdown export reports structural losses for content its target cannot represent (#3553, #3574).
- The playground offers a Format action and updated examples, with the current native formatter and span diagnostics (#3557, #3558, #3565, #3566, #3573).
- CSV and TSV fences follow carve-grammars 0.1.19 scoping, and the documented scroll recipe follows carve-css 0.1.8 (#3560, #3580).

## [0.1.11] - 2026-10-23

### Fixes

- A `+` continues only at column 0 or as the first element after a block
  opener, task checkboxes and nested containers included, with columns read
  relative to the host. A refused `+` now renders as text where it stands and
  gets a lint report (#3409, #3433, #3435, #3436, #3445, #3456).
- A quote-prefixed `+` needs one space after each `>`: `>+`, `>>+` and
  `>> +` now read as text. A spaced `> +` under an inner quote attaches the
  following quote at that depth (#3421, #3521).
- A `> +` attaches a following quote in a quoted description or note, in a
  quote opened on its own line in a list item, and under a stacked quote on
  an item's or description's first line (#3525, #3526, #3528).
- A first-block `+` in a footnote or description no longer pulls a column-0
  list in: the list stays at document scope. A separate `+` after
  description content still attaches a following list (#3482, #3507, #3513).
- A first-block `+` takes a follower only at column 0, its opener line's
  column or its quote's column, and a quote's first-block `+` refuses a list
  follower in every host. Otherwise the `+` reads as a letter (#3529, #3532,
  #3534, #3535).
- A `:` or `::` separator below its definition list's column no longer
  continues that list: it ends the item and reads as paragraph text
  (#3458, #3492).
- Fence runs and nested markers keep their source list owner, so folded
  fence lines, lazy closers and blanks below a marker-line fence can change
  list tightness, code content and where later blocks land. Caption gaps
  follow the same boundaries (#3325, #3368, #3376, #3381, #3386, #3387,
  #3395, #3402, #3404, #3411, #3416, #3417, #3497, #3498).
- Description, definition, footnote and list boundaries follow the reached
  source column, and a tab-indented nested list starts at its marker
  (#3377, #3397, #3459, #3483, #3485).
- A block attribute wrapped over several lines, at column 0 or opened in a
  nested item, closes the item like a one-line attribute line, and the block
  below takes the attributes (#3531, #3537).
- A lazy colon-shaped line in a quote paragraph keeps no indentation, and a
  fence after a comment line stays in a description's list item (#3493,
  #3506, #3518, #3522).
- The canonical writer aligns escaped table cells and closes a nested fence
  a dedent ended (#3329, #3494).
- Markdown migration resolves heading fragments by exact and case-only
  matches, and destinations keep brackets, non-ASCII and literal Carve
  characters (#3331, #3338, #3374, #3380, #3383, #3398, #3414, #3419,
  #3422, #3460).
- BBCode quote attribution has one importer reading (#3357).

### Improvements

- Includes can select a whole file or a region as a code block, with
  explicit errors for a BOM before a line-one marker, a repeated option and
  an out-of-range selection. Lint expands included content (#3326, #3337,
  #3343, #3345, #3346, #3347, #3360, #3361, #3365, #3366, #3367, #3371).
- `continuation-marker-refused` reports a refused first-block `+` and what
  it leaves behind, including `> +` and a `+` with no eligible block below
  (#3517, #3519, #3524, #3527, #3530, #3533).
- New lint: `description-separator-below-content-column`, a list marker
  below the content column after a blank line, and the ordered-list column
  traps of explicit numbers (#3441, #3442, #3443, #3477).
- `bbcode-quote-field-dropped` reports each BBCode quote attribution field
  the target cannot carry (#3327).
- Block structure is one ordered normative procedure; the duplicate outline
  and the optional writer escape strategy leave the spec text (#3313, #3317,
  #3318).

## [0.1.10] - 2026-10-17

### Breaking

- An empty destination is explicit: `[t]()` and `![t]()` are a link and an
  image with `href=""` / `src=""`, and a bare `[label]:` is a definition with
  an empty destination instead of paragraph text. The AST schema drops
  `minLength` on a definition's `href`; a reference to an empty definition
  resolves to `""` and carries `resolved: true` (AST contract 1.2)
  (CARVE-P3-024, CARVE-P12-029) (#2878, #3199, #3263).
- An emphasis delimiter counts only when it is a whole grapheme. A delimiter
  followed by a combining or spacing mark (Mn, Me, Mc), a variation selector
  or U+200D is text, and every braced opener takes the same guard, editorial
  frames and `{%` comments included (CARVE-P3-025) (#3209, #3210, #3216,
  #3225).
- Autolinks, cross-references and comments are atomic: no delimiter, closer,
  substitution arrow or bracket outside one reads inside it. The bracket scan
  of CARVE-P3-001 now skips `</#id>` and `{% %}` too (#3244).
- Ill-formed input is replaced, never rejected: each invalid UTF-8 sequence
  takes one U+FFFD per maximal subpart and each lone surrogate one U+FFFD,
  before the first line is read (CARVE-P0-023). An included file that is not
  well-formed UTF-8 is refused instead (#3212, #3215, #3221).
- New render-loss codes for tables: `table-span-flattened` (Markdown, plain,
  ANSI) and `table-header-row-demoted`, `table-header-row-hoisted` and
  `table-header-cell-demoted` (Markdown). All four join the closed
  `--allow-loss` list, so tools matching a closed code list have to accept
  them (#3202, #3203, #3229, #3230).

### Fixes

- The combined bold-italic token `/*...*/` follows the guards of its own
  production: it does not open after a letter, digit, `_` or `/`, does not
  close before a letter or digit, and does not open inside an open bare
  italic or bold (#3217, #3223, #3226, #3228, #3234, #3235).
- PART 9 E2a lists cross-references among the constructs a bare delimiter
  cannot pair across, as PART 8 already ranked them; corpus 595 and 596 pin
  that an autolink or cross-reference is atomic to brackets and braces
  (#3197, #3198).
- Insertion, deletion and substitution close outside a cross-reference, an
  autolink and a link label, and the bracket scan skips an autolink; corpus
  598 and 599 pin the cases (#3204).
- Inside an unclosed code fence only the innermost container's closer is
  structural, and an unclosed fence under an open paragraph in a container
  opens nothing; the clause now says it does not reach that paragraph case
  (corpus 597, 604) (#3201, #3246, #3251).
- Markdown import keeps a resolved shortcut reference `[ref]` as the
  collapsed reference `[ref][]` with its definition (#3241, #3245).
- The executable spec's bracket scan skips autolinks and cross-references
  in a fence label and an image alt, as CARVE-P3-001 states (#3252, #3254).
- In the executable spec, an escaped cross-reference `\</#id>` is literal
  text (corpus 609) (#3259).
- In the executable spec, a line that leaves no paragraph open also closes
  the paragraph above an unclosed fence in a container: a quoted comment or
  attribute line, a table row, and a definition, table row, heading or
  attribute line at a list item's content column (CARVE-P0-010,
  CARVE-P0-011; corpus 607, 611, 612) (#3260, #3269, #3275).
- In the executable spec, a footnote definition in a nested container takes
  no lazy line, so an unmarked line after it does not fold into the quote or
  item (CARVE-P0-012; corpus 613) (#3278).
- In the executable spec, a quoted item comment or attribute line ends the
  quote before an unclosed fence, so the fence opens in the container that
  survives (corpus 614) (#3268, #3272).
- The block-family rulings are settled in the executable spec: a line past a
  description or footnote body's column is read in the body and a quote
  does not rebase; a marked quote line keeps its continuation claim through
  a lazy fold and a matched comment fence and stops at a quoted note; a
  block that leaves no open paragraph releases the next line to the
  container that survives (CARVE-P0-004, CARVE-P0-008, CARVE-P0-010,
  CARVE-P0-011, CARVE-P0-015, CARVE-P0-020, CARVE-P9-053; corpus 615, 616)
  (#3279, #3280, #3283, #3284, #3285, #3288, #3289, #3303).
- Below a description body's column an opener folds into the body's open
  paragraph or the quote it holds, as it does in a list item, and a caption
  line folds as paragraph text; a refused continuation marker keeps the
  authored base of the line after it (CARVE-P0-021, CARVE-P2-017,
  CARVE-P9-031; corpus 426, 616) (#3294, #3295, #3298, #3299).
- A comment-retained list item or nested description reads an unclosed
  fence as a code block and leaves no paragraph behind, and a quote in a
  description marker-line note takes no lazy line (CARVE-P0-013; corpus 616)
  (#3292, #3300, #3307).

### Improvements

- A `{table}` attribute turns a fenced `csv` or `tsv` body into a table of
  literal fields. Quoted fields can contain newlines; malformed quoting leaves
  the fence as code, and the canonical writer keeps the delimited form
  (#3239).
- Plain text and ANSI write every continuation block in a list item at the
  item's content column. Markdown output keeps its existing layout
  (CARVE-P11-035) (#3309, #3311).
- An include can select a named source region with `@region:name`, marked by
  `#region name` / `#endregion [name]` lines behind an optional comment
  marker. A missing, unclosed or duplicate region, or combining `@region`
  with `#section` or `@lines`, is the `include-region-invalid` warning, and
  selected content keeps its source positions (CARVE-P6-001 I1b) (#3291,
  #3293, #3297).
- The AST contract is 1.2, additively: a link or image reference whose
  definition has an empty destination carries `resolved: true`; a bare
  tree's root may carry `astVersion`, which `carve --json` writes and
  readers accept or do without (CARVE-P12-024); and `comment` gains `form`
  (`"block"`, `"line"` or `"braced"`) beside `block` and `delimited`, with
  readers refusing a disagreement (#3263).
- CARVE-P9-071 names `text/x-carve; charset=utf-8` as the media type on every
  transport, not only the clipboard, where the flavor stays the bare
  `text/x-carve`, and `.crv` as the file extension (#3213, #3218).
- Optional aligned table formatting is defined, with Unicode 18 grapheme and
  East Asian Width rules and shared byte fixtures; canonical formatting is
  unchanged (#3184, #3200).
- The Markdown target keeps a Carve autolink in angle brackets only when its
  body is a representable URL or email with the same destination and no
  title, and writes an explicit link otherwise (#3196).
- Shared fixtures pin source ranges for a loose list and inline code, a
  terminal hard break through the canonical writer, and a strong around a
  single italic before a letter on the Markdown target (#3219, #3247).

## [0.1.9] - 2026-10-14

### Breaking

- Image alt text resolves backslash escapes before ASCII punctuation; markup
  stays literal, so a table image can spell a pipe as `\|` and a literal
  backslash before punctuation has to be doubled (#2782).
- The include rename warning's rule id is `include-id-rename`, renamed from
  `include-heading-id-rename` to match its 0.1.8 message (#2772).
- Roundtrip export is the one option that turns on carriers for both the HTML
  and the Markdown target. HTML carriers are named `data-carve-*`, importers
  still accept `data-djot-*` as a deprecated alias, and the Markdown-only
  carrier options are gone (PART 10 §13) (#2898, #2906, #2937).
- Markdown import reads an `*[TERM]: expansion` line as an abbreviation
  definition and folds the matching `<abbr>`, where it used to keep the line as
  text (CARVE-P11-033 T1) (#3120, #3128).
- HTML import reads a line block only from its `data-carve-line-block` carrier,
  never from `class="line-block"` alone, so the admonition `::: line-block`
  stays an admonition (CARVE-P10-015) (#3121).
- New loss codes: the render-loss report adds `carrier-attribute-dropped`,
  `list-style-dropped` and `list-delimiter-changed`, and the migration report
  adds `carrier-marker-dropped` and `carrier-markers-damaged`. Tools matching a
  closed code list have to accept them (#2841, #2906, #2940, #3055, #3065,
  #3074, #3075, #3102).
- A conforming parse omits `delim` for an authored `.` and `bulletChar` for an
  authored `-`, and the AST schema states it (#2834).
- A block attribute or comment run that spans lines needs indented continuation
  lines, comment-only runs included; inline runs may still continue unindented
  (CARVE-P4-008) (#2917, #2923).
- A row of blank cells between explicit pipes is a table row, replacing the
  rule that rejected all-blank rows (CARVE-P9-082) (#3109).

### Fixes

- Include syntax: an option needs no whitespace before its `@` in either
  position, an unquoted option value ends at the next `@`, and a quoted path
  takes the escape set of a quoted attribute value (#2773, #2778, #2784).
- The Markdown target writes an editorial comment as a `critic-comment` span;
  plain text and ANSI still flatten it and report `editorial-comment-flattened`
  as a render loss (#2793).
- The Markdown target escapes a literal `[` inside a link label or image
  description, so the label stays one label (#2797).
- Where a safe policy escapes a raw block instead of omitting it, the HTML
  target writes a fenced code block in the recorded format with no render loss;
  omitting it still reports `raw-format-dropped` (#2801).
- Markdown import treats a leading bare `---` block as front matter only when
  its content is a mapping; a typed opener such as `---yaml` always is, and
  every conversion to front matter is reported (#2803).
- Markdown import reports per-construct fidelity against a published contract,
  `resources/importer-fidelity-schema.json` plus the migration report schema;
  Djot and BBCode keep their fail-closed checks (#2800).
- An ordered list carries its authored delimiter into HTML as `data-delim`, and
  HTML import reads it back (#2809, #2826).
- Markdown fallbacks preserve inline code whitespace and hard breaks at
  paragraph ends, wrapper boundaries and inside headings (#2855).
- Markdown import omits an empty, unaligned table header instead of emitting a
  paragraph of pipes, and the migration report names the omitted row (#2840,
  #2844).
- Smart quote direction looks past the previous character: a line break counts
  as whitespace, a braced comment contributes nothing, and a single quote at the
  start of content opens, so `'tis` takes a left quote (CARVE-P3-023) (#2827,
  #2831, #2876).
- A link destination is opaque to the bracket scan, so a `]` inside it no longer
  ends the link label (CARVE-P3-001) (#2862, #2874).
- A percent run longer than two still opens a comment, and the escaper corpus
  expects the escaped spelling (#2867).
- A caption no longer counts a structural-only line such as a bare `>` as a
  blank, so an empty quote does not become a captioned figure (#2914).
- `raw_block.content` keeps the authored final line feed, and the exact code
  fallback adds none (#2916).
- An attribute block after a braced comment stays literal, glued or spaced
  (CARVE-P9-021) (#2932).
- The Markdown target carries attributes on underline, highlight, subscript and
  superscript, and writes a deletion as `<del>` with a class so a bare `<del>`
  still reads back as a strike (CARVE-P11-045) (#2842, #2846).
- Carrier values are untrusted: a value failing the construct's grammar drops
  with a diagnostic, and contradictory footnote carriers are both ignored
  (CARVE-P10-017) (#2921, #2924, #2940).
- A line below a closed nested block (fence, heading, table, line block) joins
  no surviving paragraph, and a closed fence below an open sublist opens in the
  outer item (CARVE-P0-009, CARVE-P0-014) (#2890, #2922, #2957, #2965, #3090,
  #3139).
- A marker-line footnote body keeps a fence, quote or term written at or past
  its body column, also after an absorbed marker line or a comment
  (CARVE-P2-017) (#3020, #3036, #3050, #3056, #3080).
- An opener, link definition or attribute line past a colon container's column
  inside a list item opens on its authored base, and a quoted item releases
  ownership after a hosted colon fence (CARVE-P0-004) (#2933, #2974, #2987,
  #3006, #3095).
- Fences inside containers: a closer below the authored base is payload, a
  line-block payload line opens no fence, and invalid fence metadata never
  interrupts a paragraph (CARVE-P0-004, CARVE-P2-006) (#3038, #3061, #3073,
  #3126, #3142).
- A column-0 table row ends a description body, and a lone `+` after a term
  folds into the term as text (#3154).
- A table span never covers another cell, and a continuation row after a `^`
  row joins the spanning cell (CARVE-P9-002) (#3051, #3101).
- A blocked `^` or `<` span marker keeps the `+` text joined to it: the cell
  keeps `span` and renders that text, and only a marker with no joined text
  renders empty (CARVE-P12-048) (#3152, #3165).
- Tab and line-final rulings for the inline, attribute, include and resolution
  parts, and a closed flank class for smart typography (CARVE-P7-001,
  CARVE-P7-003) (#2982, #3000, #3011, #3012, #3146).
- Plain text blanks a denied destination in an unused link reference
  definition, as `CARVE-P9-054` binds that line (#3149).
- PART 10 states that an authored `line-block` class on a line block is not
  recovered, and the import diagnostics list `raw-code-fallback` (#3153).
- Corpus rows pin existing rulings: an authored footnote reference id replaces
  the generated one, the last explicit head-row marker sets a column's
  alignment, U+202F and U+3000 are word characters for the quote flank test,
  and a backslash before a tab in a line block (#3155).
- Corpus rows where the layout oracle disagreed with the clause text are
  re-pinned to the clause (#3009, #3024, #3065).

### Improvements

- Smart typography can turn quote substitution off while keeping dashes,
  ellipses and symbols (#2888, #2896).
- Task lists get styling hooks: `class="task-list"` on a list whose items are
  all tasks and `data-task-state="x"` on a checked item, read back by HTML
  import (#2897).
- Same-kind braced emphasis nests, and the Markdown import inventory records it
  as preserved (#2904, #2913).
- A block quote and a footnote body take the `+` first-block form, as list
  items and descriptions do (#3106).
- AST contract 1.1: `table.separatorWidths` records the authored separator
  row, and a strict reader refuses a newer contract version (#2919).
- The AST keeps table continuation lines as `cell_wrap` markers, and as
  `cellWraps` offsets inside code spans, raw inlines and math (CARVE-P12-069)
  (#3096, #3130, #3140, #3169).
- HTML roundtrip carriers for code block labels, attribute lines, definition
  lists, captions, generated heading ids, tight lists, cross-references and
  caption numbers, under one carrier table with shared acceptance fixtures
  (CARVE-P10-015) (#2938, #2941, #2951, #2953, #2964, #3005, #3016, #3041).
- Markdown roundtrip markers carry element-less containers, composite figure
  captions, inline attributes, spans, cross-references and alphabetic or roman
  list styles, also inside line-prefixing hosts (CARVE-P11-063, CARVE-P11-067,
  CARVE-P11-068) (#2841, #2856, #2872, #2908, #2948, #3019, #3074, #3075, #3084,
  #3088).
- Roundtrip Markdown export keeps reference links in full or collapsed form
  with their definition line, and the raw-block drop is a stated limit
  (CARVE-P11-028) (#3120).
- New default-on lint rule `table-span-marker-blocked` reports a `^` or `<`
  span marker the span walk cannot resolve; all three engines emit it (#3183,
  #3186).
- The playground has a CodeMirror source editor with highlighting,
  diagnostics, completion, hover, list editing and table formatting, and its
  preview follows the cursor (#3064, #3070, #3071, #3091, #3099, #3104, #3107,
  #3168).
- PART 0 states container ownership as one procedure, and PART 10, PART 12 and
  the layout and block parts are restated with clause-id citations; rendered
  output is unchanged (#2976, #2983, #2994, #2995, #3003, #3010, #3055, #3068).
- Quotes on the documentation site keep their paragraph spacing and align the
  attribution with the quote body (#2783).

## [0.1.8] - 2026-10-06

### Compatibility and migration

With the new engine, lint existing documents before deploying their output.
`fmt --migrate` repairs unambiguous case-only reference misses. Review changes
to collapsed link text and image alt text; include selectors, glossary
references and external fragment links need manual review. See the
[migration guide](https://github.com/markup-carve/carve/blob/main/docs/validation.md#automatic-repair).

### Breaking

- Heading cross-references, numbered caption and equation references,
  and collapsed references that fall back to heading text now compare case
  exactly. Link-definition labels and footnote labels already did; the include
  selector rule now agrees with the exact lookup the engines already shipped.
  A case-only mismatch is unresolved; `{#Tip}` and `{#tip}` identify separate
  targets. Default heading slug derivation, whitespace normalization and NFC are unchanged (#2732).
- An include renames a colliding explicit id on any element, not only a heading
  id or a footnote label. Explicit ids share one namespace, the first
  occurrence in expanded order keeps the name, each later copy from another
  inclusion takes its own least free `-N` and emits a warning, and a reference
  written in the same inclusion follows the rename (#2729, #2732).
- A glossary reference compares its bracket text with each term's text exactly,
  under the same rule as every other name lookup: trimmed, whitespace
  collapsed, NFC, no case folding. A glossary id keeps its case, so two terms
  differing only in case take two ids. The index keeps its own lowercased slug,
  which the contract now calls grouping rather than a name lookup, and an
  admonition type stays a keyword (#2739).
- A render that blanks a denied URL destination now owes one row on the
  render-loss report, in both safe modes: one per blanked link destination,
  autolink destination or image source, in document order, under the code
  `destination-denied` and with no `format`. The report's `code` enum holds
  three codes rather than two (#2679).
- That row's message is named rather than left to the engine. A link or
  autolink takes `Blanked a denied destination scheme` and an image source
  takes `Blanked a denied image source`, emitted verbatim with nothing
  appended. Where no clause names a message it stays the engine's own wording
  and is not compared (#2686).

### Fixes

- The release reference-pin check accepts a spec-submodule-only update when the JavaScript build is unchanged. Other pin differences still fail the check (#2762).

- The upgrade guide distinguishes newly exact lookups from labels that already
  matched case exactly, and explains migration limits. Tests keep case-distinct
  numbered captions and equations separate (#2759).

- The `broken-fragment-link` rule reads the caller's own render, carrying the
  extensions passed to the linter, so a link absent from that render is not
  checked. A link inside an unreferenced footnote definition is left to
  `unused-footnote-definition`, held by corpus row 545 (#2730, #2731).
- A reference image with no matching definition is reported under
  `unresolved-reference-link`, the rule that already covered reference links.
  `![alt][label]` and `![alt][]` take the same case-only hint under no new rule
  id, and the link trigger stays the only default trigger (#2740).
- An info string decides nothing for a flush-left fence line below a closed
  nested fence in a description body. With no closer ahead the line is the
  body's content whether or not it carries a language, and a terminated fence
  at that column ends the body for a bare run and a tagged one alike. Corpus
  row 547 pins all three readings (#2741).
- A description body whose own block is a fence takes no line below the
  body's column: the fence opened on the body line holds nothing, and the
  flush-left lines beneath it are a paragraph outside the list rather than
  that fence's content. Corpus row 548 pins the reading (#2747, #2752).
- A fenced blockquote is reachable from the document grammar. `quote_block` sat
  in no rule's right-hand side, so a parser generated from the grammar alone
  could not build one. Every remaining production is now either reachable or
  declared unreachable with its reason, checked in both directions, and a URL
  autolink reuses the URL production instead of respelling it (#2670).
- A forced span or an editorial insertion, deletion or substitution opened
  inside a bracket run cannot match a closer past that run's closing `]`, so
  `[{+a]+}` is text; a container label keeps a construct that closes before a
  trailing comment cut (#2618, #2645).
- A list-indentation lint finding reports once per block rather than once per
  block-shaped line, and a quoted attribute value and a link title share one
  punctuation escape set, keeping a backslash that precedes anything else
  (#2587, #2643).
- An empty raw block written for the HTML target has one defined slot in a list
  item, replacing a two-against-two split between the engines (#2567).
- An over-indented quote marker stays literal after a fence opened on a list
  item's marker line, and closing a later fence restores the authored
  indentation base (#2627).
- A named `:::` container whose opener metadata is invalid keeps the container
  and its children. A malformed quoted title, a bare unquoted title or a tab
  before the title now builds the named container, drops the opener metadata
  and reports `fence-title-syntax`, where the opener and its closer previously
  reached the page as paragraph text. An unrecognized fence or type prefix is
  still prose (#2693, #2695).

### Improvements

- The canonical writer may take the refuse arm past the nesting cap:
  over-cap flattening owes it no spellable tree, so a typed refusal is a
  legitimate outcome of the cap and not a defect, while emitting source
  that reads back as a different document stays forbidden. `CARVE-P9-078`
  carries the measurement and the overturn condition (#2743, #2753).
- An include fragment names any block carrying that explicit id, not only a
  heading. A matching heading still selects its section first; otherwise the
  first such block in document order, at any depth, is selected alone with its
  own attributes. An id on an inline span, list item, table row or cell selects
  nothing (#2727).
- A pipe table keeps multiple bodies, intermediate header rows, empty body
  boundaries and per-body row-header columns in canonical source, through the
  positional `body-rows`, `body-header-rows` and `body-header-cols` attributes.
  Invalid body metadata leaves every row-group attribute ordinary (#2708).
- Canonical Carve source preserves authored destinations, including the schemes
  the render denylist refuses, because the formatter's round-trip invariant
  comes first. It applies no denylist and owes no `destination-denied` row. The
  HTML, Markdown and ANSI targets still blank those destinations and report the
  loss, and a consumer that renders serialized source or AST data applies the
  denylist at its own URL sinks (#2685).
- An opener under a quote holding an open paragraph folds into that paragraph
  at every column but the host's content column, and the shared
  `paragraph-interruption.json` resource states that boundary rather than
  describing a wider rule than the clause (#2615).
- The documentation site reads comments in headings and captions correctly: a
  code span keeps its percent runs, and a trailing comment keeps its scope and
  its color in both themes, including inside a quoted heading or caption
  (#2682).
- Active grammar and spec comments state the current rule without the engine history that reached it. No production, clause meaning, corpus row or oracle answer moves (#2766).

## [0.1.7] - 2026-09-29

### Breaking

- Markdown bytes change: rich text is respelled, a numeric character reference's
  hash is escaped under `plain`, `markdown` and `djot`, and a loose list keeps
  its tightness (#2171, #2174, #2177, #2180, #2281,
  #2294).
- Markdown output reads correctly in a GFM reader, changing block-cell images,
  row-head counts, a whitespace code line, a narrow header, autolinks, a cell's
  soft break, a list table and a bare email (#2371, #2374, #2381,
  #2391, #2392, #2398, #2402, #2403, #2408,
  #2409, #2413, #2418, #2421, #2443, #2456).
- A footnote definition and reference spell the target as `label` and refuse
  `id`, and a citation item carries its own mode while the group keeps the
  authored shorthand (#2184, #2193, #2203, #2213,
  #2218).
- Every empty block container renders one blank HTML body line, replacing the
  compact forms (#2184).
- A named `:::` container is a callout, a directive or a div; an admonition
  refuses the generated-content kinds, and a kind whose element cannot hold a
  paragraph keeps its title and label outside it (#2195, #2225,
  #2264, #2265, #2269, #2276).
- `::: footnotes`, `::: references` and `::: bibliography` place only at
  document top level and render the plain `<div>` floor anywhere else, while
  `::: toc`, `::: glossary` and `::: index` stay unrestricted (#2274,
  #2286, #2303, #2305).
- An importer writes different Carve for edge whitespace around a link or span,
  a linear `<math>` with no TeX, a formula beside a fallback image, a
  denied-scheme destination, and an empty `<ul>` or `<ol>`, now dropped with an
  `element-dropped` warning (#2254, #2255, #2361, #2365,
  #2367, #2375).
- Import answers also change what an importer writes for adjacent definition
  lists, a figure's attribute line, a multi-line comment in a cell, an empty
  heading, a pipe or line break in an attribute value, a term-less description,
  a heading comment, and a Markdown task label that doubles as a reference
  definition (#2273, #2291, #2369, #2370, #2372,
  #2383, #2384, #2385, #2386, #2396, #2399,
  #2419, #2441, #2455).
- A generated space is its own AST node, so U+E000 is literal content in every
  string field. A tree stored under the old marker emits that character raw into
  HTML; only reparsing the source fixes it (#1242, #2337).
- AST validation tightens: `directive.children` is required, `admonition.kind`
  may not be empty, and the render-loss `code` enum closes at two codes, a
  dropped table section attribute now reporting `field-unspellable` on the
  conversion-diagnostics channel (#2335, #2344, #2346).
- A column is counted in codepoints, which moves every position reported on a
  line holding astral or combining characters (#2400).
- An unquoted attribute value cannot hold characters that would restructure the
  block, a key-value class folds into the class slot, no pad follows an opener a
  line break follows, and a summary flattens into the title (#2434,
  #2442, #2447).
- A definition term has no content column at any depth, and a comment or a
  definition under a term folds at every depth (#2411, #2426,
  #2458).
- `code_block.content` is literal payload text: a nonempty code block keeps its
  final line break, an unclosed fence at the end of the document keeps the
  absence of one, and an empty fence carries no payload newline (#2560,
  #2579, #2603).
- A comment no longer lets a retained list marker below an item's content column
  open a child list; the marker stays paragraph text, and two spaces still open
  a sublist (#2619).

### Fixes

- A `%%` line's text is a content line, separated by exactly one space or tab; a
  `%%%` block keeps its payload bytes and the whitespace beyond its container's
  prefix; a comment inside a forced span or the combined token ends at that
  closer; and a trailing `%%` is recognized after a tab and in any inline text
  (#2167, #2170, #2314, #2535, #2552, #2562,
  #2599).
- A delimiter after `_` or `/` opens only when that one pairs, a name run gives
  up the underline closer it cannot keep, and the combined bold-italic token
  takes any character as content, including an asterisk run (#2129,
  #2130, #2131, #2132, #2133, #2134, #2135,
  #2137, #2156, #2159, #2160, #2162).
- A quote is decided by the glyph before its run and an escaped quote keeps its
  place in that chain; a code span pairs any run length and refuses one past the
  last tier; a form feed or no-break space is content wherever whitespace is
  tested (#2144, #2146, #2157, #2158, #2161,
  #2163, #2164, #2166).
- A reference definition reads both title quotes, rejects an invalid trailing
  block and reads its destination the same way in both places, and an identifier
  and a word boundary take the ASCII alphabet in both cases (#2122,
  #2123, #2124, #2125, #2126, #2127, #2128).
- A caption's placeholder is any `#` that does not begin a tag (#2165,
  #2169).
- A closer below the container's content column does not count and does not
  rescue a marker-line colon opener whose body folded in, and an item's fence is
  read by one answer rather than two (#2141, #2145, #2147,
  #2149, #2154).
- A definition body's open code fence ends at a line below its column, a bare
  colon opener there is an opener as well as a closer and interrupts a paragraph
  either way, and an empty term marker carries no term text (#2143,
  #2148, #2151, #2152, #2153, #2155).
- An inline element, a footnote reference and an inline note take a glued run of
  attribute blocks merged into one list; the list-marker slot, table rows and
  cells, a citation definition line, an editorial substitution and a comment do
  not (#2136, #2138, #2139, #2140).
- An unresolved reference's source, label and attribute value are HTML-escaped
  like any other text; a lone `[` or `]` among text brackets always escapes in
  the minimal form, as does a `(` after a bare `]`; a quoted attribute value
  reads the whole escape set; extension content and empty-code runs are exempt
  (#2168, #2173, #2358, #2359, #2366, #2378,
  #2581, #2589, #2602, #2610).
- The AST schema refuses three shapes it described and admitted, a bare citation
  is no longer an inline, the profile vocabulary and the schema name the same
  types now that `caption` has left, and eight committed duplicates of the
  published schemas are gone (#2189, #2192, #2197, #2207,
  #2216, #2227, #2228, #2229, #2278).
- A rowspan crossing a row-group boundary keeps its extent and its rows render
  in one body group; a cell contributes no header, label, raw block, definition
  or terminating newline; table-cell text alignment is required in every HTML
  import mode (#2224, #2394, #2422, #2429, #2433).
- A refused placement puts the section where it would go without that marker
  rather than at the document end (#2298, #2299).
- What opens an inline run is defined for every host, not five named ones; a
  dropped fence info token is ruled; the include security obligations get
  clauses of their own; three sentences are restated unchanged (#2142,
  #2150, #2351, #2564, #2594, #2604).
- An unattached continuation payload is placed by its own column inside
  whichever container survives, a `+` at a column no marker column names is
  ordinary text, and an attribute line under an attributed sub-item stays in
  that item (#2334, #2343, #2380, #2406).
- Where the author wrote no class, a mandatory base class leads and a class
  derived from the block's own marker or directive name trails every authored
  attribute (#2336).
- An unsupported HTML element gives way to its children, so `<x>C</x>` imports
  as `C` alone does, plus one `element-unwrapped` row per wrapper, and a block
  child stays a block (#2342).
- Text beside an expanded tab keeps its exact source span; only a synthesized
  column or text merged without an exact source slice omits its position
  (#2356).
- On the Markdown target a link with an unknown fragment and frontmatter both
  survive, a hard break in a pipe-table cell is written as `<br>`, adjacent text
  nodes are written as one run, a raw block of another format is dropped rather
  than written as text, and a raw payload of one blank line stays apart from one
  of no lines (#2362, #2363, #2395, #2502, #2556,
  #2557, #2569, #2574).
- A verbatim line's residue past its fence opener is pinned in both containers,
  and unmarked lines after a code or raw fence indented past a quoted host's
  content column leave the quote (#2420, #2464, #2554).
- A comment span pairs with its own delimiters in every host and is owned by the
  column its opener is written at, a comment and a marker-line quote in a list
  item keep their own extents, an over-indented quote marker cannot reach into a
  code or raw fence's payload, and ownership after a block comment or a fence
  closer below an item's base column follows the item (#2503, #2507,
  #2509, #2525, #2526, #2540, #2624, #2626).
- Lazy continuation ends after a quoted fence and after a nested block that
  leaves no paragraph, and the list, description and `+` attachment boundaries
  follow it at every depth (#2510, #2514, #2515, #2538,
  #2551).
- A list item's tightness is read at every column its paragraph text reaches,
  and a heading's inline spans are read before an outside comment is stripped,
  so a `%%` inside a code span in a heading stays content (#2545,
  #2547, #2548, #2558).
- A footnote body whose blocks all render nothing is an empty body and takes the
  compact spelling (#2570, #2597).
- A container's `[label]` closes on its own bracket and is an inline run, so a
  label holding a link, emphasis, strong or a code span renders instead of
  turning the container into prose (#2572, #2573, #2576,
  #2600).
- A link resolves before an emphasis marker beside its bracket, a link title
  reads the characters it is given, a link inside a span's label keeps its
  destination while only a link inside another link unwraps, and edge whitespace
  around a link or span is ruled (#2376, #2404, #2427,
  #2432, #2565, #2566, #2577, #2578, #2586).
- Each binding's real HTML and Markdown importers are named, BBCode is listed
  among the optional ones, and the converter ledger declares no BBCode drift now
  that all three engines write an empty quote as `>` (#2310, #2311).

### Improvements

- A stored tree may be wrapped in a versioned envelope, with `astVersion`
  versioning the interchange contract rather than the language, and a block
  extension gets a declared home and a required core fallback (#2199,
  #2200, #2222, #2223).
- A table cell may carry block content and a spanning cell publishes its
  resolved extent beside the authored markers, and a line block may publish its
  lines as ranges between two boundaries (#2190, #2191, #2202,
  #2204, #2205, #2226, #2235, #2246).
- Sectioning, small caps and ruby are interchange types, a display equation may
  carry a label and a number, and the node-role table is published once at its
  own address (#2201, #2207, #2209, #2210, #2212,
  #2214, #2220, #2221).
- A node carries an identity that survives an edit, an annotation range need not
  nest, and included, imported and generated content carries a provenance
  sidecar (#2232, #2233, #2242, #2260, #2262).
- A boolean attribute's AST semantics are stated, an annotation range projects
  its offsets by codepoint in a fixed traversal order independent of JSON key
  order, and a source position reads coordinates from the input it names
  (#2206, #2337).
- A table's row groups may carry `headAttrs` and `footAttrs`, filtered and
  bounded like any other attributes, and an explicitly empty set survives
  interchange (#2340).
- A shape no source spells reaches a bounded conversion-diagnostics channel, a
  raw-kept element reports its refused attributes including a refused style
  declaration, and a preserved-attribute row is derived from what the importer
  refused (#2245, #2252, #2263, #2267, #2279,
  #2280, #2287, #2306).
- An importer reporting `fidelity-unverified` still reports each known
  construct-level loss, an ordered task item's lost-checkbox message is pinned
  to one string, a render-time refusal is a lint finding in neither
  machine-readable report, and diagnostic message text is engine-specific
  (#2288, #2292, #2293, #2301, #2309, #2470).
- A titled directive names the region it places, the marker's own attributes
  reach the placed element, and a generated region's own tags follow the
  marker's column while the lines between them stay byte-identical (#2258,
  #2266, #2289, #2296).
- Authored blocks in a placed `::: footnotes` marker render before the endnotes
  section, a nested placement marker in a TOC body renders its div fallback
  before the navigation, and a directive kind's class leads authored attributes
  on a core div and trails them on an extension-owned element (#2346,
  #2348).
- A title or label filling the container body slot is pinned, as is a references
  marker written inside a quote (#2272, #2275, #2303).
- A table span count arriving with no continuation markers is ruled, and what a
  section and a block table cell render to is pinned (#2240, #2248,
  #2249, #2253).
- A citation group whose mode summary contradicts its items is refused
  (#2257).
- A rich image description gets three landing places rather than a fourth field,
  beside the five Pandoc readings where the two models differ in kind
  (#2194, #2196, #2198, #2211).
- HTML import recognizes an explicit code-language hint on a code block and on a
  Sphinx, GitHub or MediaWiki wrapper, with validated tokens and a deterministic
  fallback (#2387, #2393).
- Every lint rule's default trigger is published as a shared resource, and two
  spec modules are split in two (#2397, #2416, #2430,
  #2431).
- Empty and whitespace-only BBCode quotes survive as canonical `>` blocks, and a
  converter case can opt into a byte-exact `expected.crv` check (#2174).
- The Markdown importer rulings markup-carve/carve-js#1922 to
  markup-carve/carve-js#1948 are pinned, the converter corpus reads Markdown
  through cmark-gfm 0.29.0.gfm.13, the four Markdown goldens are re-cut, and the
  list-table import and four HTML import rulings are pinned (#2186,
  #2187, #2188, #2388, #2405, #2424, #2446).
- Newly pinned: a literal vertical tab after a `%%` marker, an ideographic space
  after text, raised-colon paragraph folding at a list column boundary, unpadded
  hyphen-only line-block formatting, nested colon-div spellings of a quoted
  fence, and code and raw fences after a blank-separated quote in a footnote
  body (#2332, #2494, #2496, #2524, #2598).
- The contextual-escape boundary is stated in the Carve-target rules
  (#2511).
- Exactly one column opens a block under a quote in a nested host; elsewhere in
  the band the opener's lines fold into the quote's paragraph, for a heading,
  thematic break and table row as well as a fence (#2607, #2612).

## [0.1.6] - 2026-09-18

### Changed (breaking for AST consumers)

- **A `substitution` node carries its halves as `old` and `new` arrays of
  inline nodes**, replacing the `oldText` and `newText` strings (carve#2094).
  An empty half is `[]`, and both keys are required.

### Added

- **File inclusion and transclusion, PART 9 §19** (carve#291). The reserved
  `{{ }}` directive, with a resolver contract, a cycle guard, a containment
  root, work bounds and dependency reporting (I11).
- **A host-resolver contract for mentions and tags** (carve#2047), keeping
  labels, attributes, the inert fallback and URL-scheme checks.
- **An include-security conformance suite** (carve#1990, carve#1994,
  carve#2003, carve#2021, carve#2022, carve#2060).
- **A version 2 importer-fidelity schema and fixture manifest** across HTML,
  Markdown, Djot, BBCode, Pandoc JSON and PDF extraction JSON (carve#1985).
- **A Carve document on the clipboard is `text/x-carve`** (carve#2050),
  `CARVE-P9-071`.

### Changed

#### Inline parsing

- **A bare delimiter never pairs across an opaque construct** (carve#2027,
  carve#2031). E2a adds link destinations and autolinks.
- **E3 applies to forced openers** (carve#2078). A `{X` of a kind already open
  is content, and a bare same-kind delimiter inside a forced span is content.
- **A braced inline starts its own scope for E3 and E2** (carve#2091), so a
  same-kind span nests inside a braced span of another kind.
- **A lone delimiter of a forced span's own kind is content** (carve#2096), so
  `{==h==}` opens.
- **An unclosed code run ends at an enclosing forced or editorial closer**
  (carve#2051), **its closer is searched for in the rest of the block**
  (carve#2079), and **a trailing line break goes with the strip except in a
  line block** (carve#2089).
- **Substitution content is inline, and only a top-level `~>` splits it**
  (carve#2083). A pair with no top-level arrow is a forced strikethrough.
- **A link destination takes any character except `(`, `)` and whitespace**
  (carve#2069); `[x]()` is not a link.
- **A backtick an earlier construct used up does not stop a later link**
  (carve#2074).

#### Writing (PART 11)

- **A hard break in a single-line slot is flattened to one space** (carve#2067),
  §1b.
- **The §1c ceiling covers a same-kind inline wrapper at any depth**
  (carve#2066), unless a braced span of another kind sits between the two
  levels (carve#2105).
- **The round-trip comparison normalizes a closed list** (carve#2042), §10k,
  `CARVE-P11-043`. N3 adds an empty delimited comment, which separates two
  adjacent code spans; where an escape works, the escape is written
  (carve#2086, carve#2068).
- **The `_` escape condition reads the block's inline content** (carve#2042,
  carve#2046), M1b.
- **`#` is escaped by position, with a heading line's trailing hash run**
  (carve#2048, carve#2052), M1f, `CARVE-P11-044`.
- **A text-final extension name before a bracket node is escaped as `\:`**
  (carve#2068).
- **A block that opens a tight item is written on the marker line**
  (carve#2034).

#### Includes and security

- **A merged include run spans its host pieces** (carve#2044), PART 12 §1a.
- **An unresolved include target's id names where the file would be**
  (carve#2054, carve#2060). A path escaping the root, a target the resolver
  refuses and a URI request keep the directive's spelling.
- **The directive's closer is the first `}}` outside a quoted run**
  (carve#2000).
- **The resolver-call bound and the five include obligations are normative**
  (carve#1995, carve#2019).
- **A containment root that is not absolute is refused** (carve#2004), and a
  refusal does not reveal that an out-of-root target exists (carve#1999).

#### Layout and importers

- **A trailing line after a consumed definition is placed by column-reach**
  (carve#1946).
- **A nested note's floor is its own marker** (carve#1971).
- **A column-0 line after a description-hosted note is a top-level sibling**
  (carve#1974).
- **Markdown raw HTML is imported rather than dropped** (carve#2002).

### Fixed

- **The executable grammar now agrees with the text** on a math or literal
  run inside a forced span (carve#2077), on an attribute block that
  attaches to nothing (carve#2084), and on a caption's `#` number placeholder,
  which is literal inside inline markup and needs no label word before it
  (carve#2112).
- **The table-cell hard-break fixture pins a break at the edge of a span
  inside the cell** (carve#2113), the §1b case the engines diverged on while
  the fixture reported them conformant.

[0.1.12]: https://github.com/markup-carve/carve/compare/0.1.11...0.1.12
[0.1.11]: https://github.com/markup-carve/carve/compare/0.1.10...0.1.11
[0.1.10]: https://github.com/markup-carve/carve/compare/0.1.9...0.1.10
[0.1.9]: https://github.com/markup-carve/carve/compare/0.1.8...0.1.9
[0.1.8]: https://github.com/markup-carve/carve/compare/0.1.7...0.1.8
[0.1.7]: https://github.com/markup-carve/carve/compare/0.1.6...0.1.7
[0.1.6]: https://github.com/markup-carve/carve/compare/0.1.5...0.1.6
