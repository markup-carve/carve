# Carve 0.2: tooling

Status: part of Carve 0.2.0; see `STATUS.md`.

This document defines what every engine offers a caller: the library calls and the command line program built on them, with its flags, streams, exit codes and reports. The options are the rows of `data/options.json` (C2-H-137); this document only says how each command reads them. The commands, flags, categories, calls and entry fields are also in `data/cli.json`.

## Scope

**C2-T-001** Every engine offers the calls of the section "Library", except the staged `createStreamingSession` of C2-T-060 and `smartTypographyTree` of C2-T-061, and the program of the section "Commands". A port spells a call, a result field and an error by the convention of its language, as it spells an option (C2-H-137).

**C2-T-002** The program is `carve`.

**C2-T-003** Outside this specification are the Markdown, GFM and Djot importers of the reference engine (`--from markdown`, `gfm` and `djot`; the loss of C2-T-085 is shared), its `upgrade` command, which is part of the JavaScript engine only and is described in `UPGRADING.md` ("Running the rewrite tool"), its `diff` command, which the calls of C2-T-043 to C2-T-046 serve on the command line, the directory import of its `import` command (C2-M-100), and its scanner and event helpers. BBCode import is shared under C2-T-076 to C2-T-079. Every engine also offers Markdown, plain-text and ANSI export renderers through its library API and `carve render --to markdown`, `--to plain` and `--to ansi`. Their output, options and export-only loss codes are engine behavior outside this specification, except the option `headingShift`, which the Markdown export reads and the plain-text and ANSI exports refuse (C2-H-209), the labels of their notes (C2-N-098), the abbreviation definitions and the metadata blocks of the Markdown export (C2-T-084, C2-T-086), and the narrow table preservation assessment of C2-T-074 to C2-T-075; those codes are outside `data/lint-rules.json` (C2-W-106). An engine may offer further commands, flag values and calls; none of them takes a name of `data/cli.json` with another meaning. The further flags an engine offers on the commands of this specification are the rows of `engine_flags` in `data/cli.json` that name it, listed under "Engine flags" below; an engine offers no other flag there. The Rust engine keeps its 0.1 flag `--quote-locale LOCALE` on `render`, which registers `carve.smartQuotes` with that `locale` (C2-X-075).

**C2-T-084** The Markdown export writes no abbreviation definition: Markdown has none, so its line would show as text. A definition is used when at least one `<abbr>` that the export writes for a use of its key (C2-A-117) carries its expansion. Leaving out a used definition is no loss. A definition that is not used is left out too, and the export adds one entry for it to its record, with the export-only code `markdown-abbreviation-dropped`, the severity `warning`, the channel `render-loss` and the range of the definition, so `strictLosses` fails on it. That holds for a definition no text uses, for a repeated definition whose expansion another one replaces, and for one whose uses all stand past the budget of C2-I-098. The blocks around a definition are written as if it were not there. The plain-text and ANSI exports are engine behavior here (C2-T-003).

**C2-T-086** The Markdown export writes one metadata block: a leading frontmatter, the first child of the document (C2-A-049), which becomes the frontmatter of the file. Any other metadata block has no place in the file. It describes a part of the document, so the export leaves it out and never moves it to the top, also where the document has no leading frontmatter. That holds for every metadata block of an expanded include too, since none of them is metadata of the top-level document (C2-N-021). For each block it leaves out, the export adds one entry to its record, with the export-only code `markdown-metadata-dropped`, the severity `warning`, the channel `render-loss` and the range of the block, which starts at its attribute lines where it has any (C2-A-148), so `strictLosses` fails on it. The attributes of the block add no entry of their own. The blocks around it are written as if it were not there. The plain-text and ANSI exports are engine behavior here (C2-T-003).

**C2-T-004** `data/cli.json` holds the commands, flags, failure categories, calls and entry fields of this document. A row is normative together with the clauses it cites; where a row and its clause disagree, the clause wins. The texts `help` and `help_for` of a row are informative: they are the words that `--help` prints.

## Library

**C2-T-005** An engine offers the calls of this table. The staged status of `createStreamingSession` in C2-T-060 and `smartTypographyTree` in C2-T-061 is the exception. Each reads the options of `data/options.json` whose `read_by` names a stage the call runs and refuses the others (C2-H-137). `decodeTree` and `validateTree` read `extensions` as the registered standard extensions for their tree reader checks (C2-X-038). `decodeTree` and `validateTree` also take an optional annotation-range sidecar. When given, they check the sidecar against the tree under C2-A-203, C2-A-207 and C2-A-214; when absent, they run the tree-only checks. `smartTypographyTree` accepts no annotation-range sidecar. The `parseWithLayout` result is `{tree, layout}` with its diagnostics record; the tree is the result of `parse` on the same input and options. The options `direction`, `maxDiagnostics` and `strictPreservation` of C2-T-071 to C2-T-075 belong to those calls, not to the render-stage catalog in `data/options.json`.

| Call | Takes | Returns | Clauses |
|---|---|---|---|
| `parse` | Carve source as text or bytes, the parse and resolution options, `positions` (default on) | the resolved tree | C2-A-106, C2-B-218 |
| `parseWithDiagnostics` | as `parse` | the tree, the diagnostics record and `suppressedDiagnostics` | C2-A-172, C2-T-024 |
| `parseWithLayout` | as `parse` | the tree, the layout sidecar and the record | C2-A-003 |
| `render` | Carve source or a tree, the parse, resolution and render options | HTML | C2-H-137 |
| `renderDiff` | two trees and the render options | HTML showing the change | C2-T-055, C2-H-219 to C2-H-222 |
| `renderView` | Carve source or a tree, the parse, resolution and render options | the resolved render view before document transforms | C2-T-054, C2-A-223 |
| `renderWithDiagnostics` | as `render` | HTML, the record and `suppressedDiagnostics` | C2-A-172, C2-H-130 |
| `format` | Carve source, `alignTables`, `normalize`, `extensions` | Carve source | C2-W-001, C2-W-134 |
| `formatWithDiagnostics` | as `format` | Carve source and the record | C2-W-134 |
| `write` | a tree, optionally its sidecar, `alignTables`, `extensions` | Carve source | C2-W-001, C2-W-102 |
| `writeWithDiagnostics` | as `write` | Carve source and the record | C2-W-134 |
| `lint` | Carve source and lint options, or a handle from `prepareLint` | the record | C2-W-103, C2-W-109, C2-W-156, C2-N-085, C2-T-042 |
| `prepareLint` | Carve source, `rules`, `platforms`, `upgrade`, `includes`, `extensions`, `headingIds` | a handle with the resolved root tree and retained lint parse facts | C2-T-005, C2-W-103 |
| `importDocument` | HTML or BBCode text or bytes, `from: "html"` or `"bbcode"`, `strictLosses`, `allowLosses`, `maxLosses`; HTML also reads `rawHtml`, `labels`, `adapter`, `listTable`, `maxNodes`, `maxDepth` | the tree, its Carve source and the record | C2-M-001, C2-M-066, C2-M-082, C2-M-100, C2-M-102, C2-M-112, C2-M-114, C2-T-076 to C2-T-079 |
| `includeDependencies` | a tree | its dependencies | C2-N-083 |
| `encodeTree` | a tree | its JSON text | C2-A-012, C2-A-217, C2-A-219 |
| `encodeEnvelope` | a tree | the JSON text of its envelope | C2-A-012 |
| `createStreamingSession` | parse and render options, `positions` (default on) | an append-only session | C2-T-056 to C2-T-060 |
| `decodeTree` | the JSON text of a 3.0 tree or envelope, `extensions`, optionally the annotation-range sidecar | the tree | C2-A-188 |
| `validateTree` | a tree, `extensions`, optionally the annotation-range sidecar | nothing, or the refusal | C2-A-188 |
| `smartTypographyTree` | a valid document tree and `{ locale, extensions }` | a fresh document tree with literal Unicode punctuation in prose text | C2-T-061 |
| `migrateTree` | the JSON value of a 1.x, draft or 2.x tree, bare or in an envelope | the 3.0 tree, its envelope where the input was one, and the record | C2-A-178, C2-A-180, C2-A-229, C2-A-230 |
| `positionOf` | Carve source as text or bytes, an offset in its UTF-8 bytes | `line` and `column` | C2-T-019, C2-T-041 |
| `diffTree` | two trees | a JSON Patch | C2-T-043 |
| `applyPatch` | a tree, a JSON Patch, optionally `fingerprint`, `extensions` | a tree | C2-T-044, C2-T-045 |
| `createReversibleTreePatch` | before and after as valid 3.0 trees, optionally `extensions` | a version 2 reversible tree patch | C2-T-070, C2-T-071 |
| `applyReversibleTreePatch` | a tree, a version 2 reversible tree patch, `direction`, optionally `extensions` | a tree | C2-T-071, C2-T-072 |
| `summarizeTreeChanges` | before and after as valid 3.0 trees, optionally `extensions` | ordered typed change records | C2-T-073 |
| `assessTablePreservation` | a valid 3.0 tree, `target`, the target renderer options, optionally `maxDiagnostics`, `strictPreservation`, `extensions` | a bounded table preservation report | C2-T-074, C2-T-075 |
| `renderWithTablePreservation` | Carve source or a tree, `target`, that target's render options and assessment options | output, render diagnostics and table preservation report | C2-T-075 |
| `mergeTree` | base, ours and theirs as valid 3.0 trees, optionally `extensions` | `Merged` or `Conflicted` | C2-T-063, C2-T-064 |
| `createSourcePatch` | a `SourceSnapshot`, a target tree, optionally `extensions` | `Ready` or `Unresolved` | C2-T-066, C2-T-067 |
| `applySourcePatch` | source text or bytes and a version 2 source patch | source in the same medium | C2-T-068 |
| `formatSourcePatch` | source text or bytes, `alignTables`, `normalize`, `extensions` | `Ready` or `Unresolved` | C2-T-069 |
| `sourceFingerprint` | Carve source as text or bytes | a fingerprint | C2-T-046 |
| `treeFingerprint` | a tree | a fingerprint | C2-T-046 |

A caller reads the `document` of a `prepareLint` handle as the root tree resolved with its parse options. The `includes` option does not expand this document: included files are linted when the handle is passed to `lint`. Passing the handle to `lint` gives the same record as `lint` of its source and options, using the retained root parse facts. The caller supplies options when preparing the handle and does not change its document before linting. A handle belongs to the source from which it was prepared; a source edit needs a new handle.

**C2-T-006** The public typed errors are `CarveInputError`, `CarveLayoutError`, `CarveMergeError`, `CarveOptionError`, `CarvePatchError`, `CarvePreservationError`, `CarveRenderError`, `CarveReversiblePatchError`, `CarveSourcePatchError`, `CarveTreeError`, `CarveWriteError`, `ImportInputError` and `ImportLimitError`. A call refuses with the typed error of its row in the table of C2-T-040, and with no other error; the command line turns that error into the category of the row. `CarveMergeError` reports an internally inconsistent `mergeTree` state, not a structural conflict result. `CarveSourcePatchError` reports an invalid or stale version 2 source patch. `CarveReversiblePatchError` reports a malformed, stale or failed reversible tree patch (C2-T-070 to C2-T-072); `CarvePreservationError` reports strict table degradation (C2-T-074). BBCode input refusals use `ImportInputError` or `ImportLimitError` (C2-T-078).

**C2-T-080** `data/errors.json` holds the fields of each error of C2-T-006 and the reason codes of each error that has a `reason`. An error carries the fields of its row beside its message, spelled as C2-T-001 spells a result field; an engine may add members, but none with the name of a field of the row. The message is engine text. A `reason` is one code of its row: an engine adds no code of its own and keeps its prose in the message, and a port may spell the codes as an enumeration whose string values are the codes. A `path` is an RFC 6901 pointer, empty where it names the whole value. `option` holds the name that `data/options.json` or this document gives the option or argument, whatever spelling the caller used. `limit` is a nonnegative integer. `diagnostics` holds the diagnostic entries (C2-A-173) that caused the refusal, in the order of the record. Where one input fails several checks, the `reason` and the `path` name the same failure. A later contract version may add a code to a row, so a host that meets a code it does not know handles the error by its type.

**C2-T-043** `diffTree` takes two trees and returns a JSON Patch (RFC 6902): a list of operations that, applied in order by `applyPatch` to the first tree, give a tree whose JSON value is that of the second. Every `path` and `from` is an RFC 6901 pointer into the JSON value of `encodeTree` of the tree the operation applies to, the form of the `path` of a diagnostic (C2-A-173). Two trees whose JSON values are equal give the empty list. The operations an engine chooses and their order are not fixed, so two engines may give two patches for one pair of trees; a host compares the trees a patch gives, not patches.

**C2-T-044** `applyPatch` applies the operations of RFC 6902 (`add`, `remove`, `replace`, `move`, `copy`, `test`) in order to the JSON value of `encodeTree` of the tree and decodes the result as `decodeTree` does (C2-A-188), with the standard extensions of `extensions` registered. It returns the decoded tree and leaves the given tree unchanged. An ordinary JSON Patch returned by `diffTree` has no inverse in its payload; `createReversibleTreePatch` (C2-T-070) supplies a separate inverse list and endpoint fingerprints. JSON Patch has no three-way merge form in this contract. `mergeTree` (C2-T-063) is the three-way operation over trees and does not merge patch operation lists.

**C2-T-045** `applyPatch` refuses with one `CarvePatchError` that carries `path` and `reason`, and applies nothing, in three cases. When `fingerprint` is given and is not the `treeFingerprint` of the tree, `path` is the empty pointer. When an operation is no operation of RFC 6902, its `path` or `from` names no member, or a `test` fails, `path` points into the patch, at the field of that operation (`/0/op`, `/0/path`, `/0/value`). When the result is no tree of contract 3.0, `path` points into the result, at the place where `decodeTree` refuses it.

**C2-T-046** A fingerprint is `sha256:` followed by the 64 lower-case hex digits of the SHA-256 of bytes: for `sourceFingerprint` the UTF-8 bytes of the source as given, text encoded and bytes hashed as they are, with no normalization, so the text and the bytes of one source give one fingerprint; for `treeFingerprint` the UTF-8 bytes of `encodeTree` of the tree (C2-A-217).

**C2-T-063** `mergeTree(base, ours, theirs, {extensions}?)` validates all three trees under C2-A-188, including extension declarations and duplicate node ids (C2-A-224 to C2-A-228). It leaves its inputs unchanged and returns either `{status:"merged", tree, conflicts:[]}` or `{status:"conflicted", tree:null, conflicts}`. A successful `tree` is a valid 3.0 tree with every `pos` and `segments` removed, `srcByteLength` absent, and no source-layout or annotation-range sidecar. A conflict result has at least one conflict and no partial tree. Tree values use C2-A-161 equality; JSON member order is immaterial, but soft breaks and all other semantic fields remain changes. Spelling present only in source has no effect. Resolution fields listed in `data/ast-results.json` are recomputed from the merged semantic tree or omitted when optional; stale results from either revision do not survive. Every conflict is `{path, reason, baseNodeId?, oursPath?, theirsPath?}`: `path` is an RFC 6901 pointer into the base tree, an insertion uses its base sibling gap (the base list length at the end), and the optional paths locate surviving nodes in the revisions. Conflicts are ordered by base structural walk, schema field order, then insertion gap. Valid input failures use `CarveTreeError`; an internally inconsistent merge state uses `CarveMergeError`.

**C2-T-064** A shared node `id` is the strongest node match when unique in each tree and compatible in type and parent; it may follow a move. A removed id on an otherwise unique match is a field edit, and concurrent different id edits conflict. The merge allocates no ids. It never uses authored `attrs.id`, generated heading ids, text, paths or positions alone as identity. Without host identity, unique exact subtrees and unambiguous monotone sibling anchors may match; ambiguous duplicate siblings conflict rather than receiving a guessed pairing. One-sided changes, equal concurrent changes, independent field changes, and compatible insertions and moves combine. An insertion is anchored to the base siblings around its gap that both revisions keep, or to the list start or end; a move by the other side that leaves those anchors no longer adjacent, or takes an edge anchor off its edge, is incompatible with the insertion and gives `concurrent-sequence-edit` at the insertion's base gap. Equal insertions in one gap deduplicate only when their complete trees including identity are equal; distinct insertions in one gap order ours before theirs. A deletion against an unchanged node deletes; deletion against an edited or moved node is `delete-edit`. Distinct values for one field are `both-changed`; incompatible moves, ambiguous pairing or interleavings are `concurrent-sequence-edit`; reused identity with an incompatible type or parent is `identity-collision`. The merged candidate is checked under C2-A-188; independent changes that together make an invalid tree give `result-invalid` at the reader's first failing path. An ambiguous large list may conflict without unbounded quadratic matching. No conflict resolver, automatic winner or source conflict markers are part of this call.

**C2-T-065** `carve merge [--json | --keep-layout] BASE OURS THEIRS` takes exactly three readable files, not standard-input shorthand, parses each under the same 0.2 parse contract, then calls `mergeTree`. In plain mode a successful merge writes `write(tree)` as canonical 0.2 source and exits 0; a structural conflict writes no stdout, starts stderr with `carve[merge-conflict]:` and exits 1. `--json` writes the complete `Merged` or `Conflicted` object, with the tree encoded as C2-A-217 JSON, followed by one line feed; a conflict still emits the category on stderr and exits 1. A merge whose tree the writer refuses emits no plain stdout, starts stderr with `carve[writer-refused]:` and exits 1; `--json` can still return that valid tree. Unreadable or invalid input and bad flags take the status 2 categories of C2-T-040. The command buffers output until merge and writer checks finish and accepts no `--write` flag. Source preservation is outside this command except under `--keep-layout`; a Git merge driver is outside it. With `--keep-layout`, the command also parses OURS with `parseWithLayout` under the same parse context as the merge and uses that result as the `SourceSnapshot` of C2-T-066. After a successful merge it calls `createSourcePatch(snapshot, tree)`: on `Ready` it writes `applySourcePatch` of OURS and that patch and exits 0, so the bytes of OURS outside the planner's islands are kept (C2-T-067). On `Unresolved` it writes the plain `write(tree)` output, exits 0 and writes exactly one line on standard error that names the canonical fallback, so the whole-file rewrite is never silent; a writer refusal of that tree takes the `writer-refused` path above. Conflicts and status 2 failures are the same as without the switch. `--keep-layout` together with `--json` is a refused combination (`usage`), since the JSON result carries a tree, not source. The switch adds no library call and no `mergeTree` option: the library route is `mergeTree` followed by the calls of C2-T-066 to C2-T-068. Exact output bytes of a changed document are not compared across engines (C2-T-067).

**C2-T-066** A `SourceSnapshot` is `{source, tree, layout}` from one `parseWithLayout` call, with its parse and extension context fixed. A host may add host supplied node ids under C2-A-224 to that parsed tree before making the snapshot; it changes no other tree field or layout fact. The layout must describe exactly that source and parsed tree, disregarding only those id additions. `createSourcePatch(snapshot, targetTree, {extensions}?)` validates both trees and the snapshot before planning. It returns `Ready({version:2, sourceFingerprint, sourceBytes, targetTreeFingerprint, edits})` only when applying the edits to the exact source and reparsing under that context gives a tree equal to the requested target under C2-A-161 and C2-A-162, with node ids carried from the snapshot by C2-A-227. The two fingerprints use C2-T-046: `sourceFingerprint` binds the original bytes, while `targetTreeFingerprint` identifies the requested target tree exactly as supplied, including any host identity and source geometry; `sourceBytes` counts the original UTF-8 bytes. The target fingerprint is not a fingerprint of a reparse: C2-A-162 skips `pos`, `segments` and `srcByteLength`, while C2-T-046 hashes their exact encoded bytes when present. A caller with the snapshot verifies source readback by the same reparse, identity carry and C2-A-162 equality, not by comparing fingerprints. `Unresolved({diagnostics})` has no applicable patch. Diagnostics are ordered objects `{code, path, startOffset?, endOffset?, message}`; a suggestion may be included in a diagnostic but is never an edit. Invalid arguments use `CarveTreeError`, `CarveLayoutError` or `CarveOptionError`.

**C2-T-067** The patch planner matches unchanged nodes by shared host identity first, then unambiguous structure. It locates the smallest safe independently replaceable source islands using `pos` and C2-L-009 ranges; a disjoint C2-L-013 range is not trusted as one leaf span. A move may need deletion and insertion or a parent island. Bytes outside the islands are copied unchanged, including BOM, line endings, comments and noncanonical spelling; unchanged descendants inside an island retain their authored slices where safe. Context-sensitive ownership or escaping may expand an island, and adjacent changes may coalesce. This is safe minimality, not a globally shortest edit script or one cross-engine partition. The complete candidate is parsed and compared, with C2-W-088 escape repair and C2-W-134 refusal applied in final document context. If no bounded safe plan reads back to the target, return `Unresolved`; never silently rewrite the whole document, return partial applicable edits, or raise C2-W-133 limits. Planning work is linear in source length plus changed tree size, or it may refuse ambiguous mapping.

**C2-T-068** A version 2 source patch has ordered, nonoverlapping edits `{startOffset, endOffset, replacement}` against half-open UTF-8 byte ranges of the original source; `replacement` is text encoded as UTF-8 bytes. `applySourcePatch(source, patch)` checks the version, `sourceBytes`, SHA-256 source fingerprint, edit shape, range order, bounds, and UTF-8 boundaries before producing output. Two insertions at one offset are ambiguous and refused. An edit does not bisect a valid code point or a decoded replacement unit (C2-B-218). It copies all unmentioned bytes exactly, ill-formed bytes included, and returns text for text input or bytes for byte input. It neither parses nor normalizes the result; `targetTreeFingerprint` identifies the requested tree for transport; postcondition verification uses the snapshot and C2-A-162 equality of C2-T-066, not fingerprint equality with a plain reparse. A stale source, malformed patch, invalid boundary or unsupported version throws `CarveSourcePatchError` with an RFC 6901 `path` into the patch, empty for stale source, and a stable reason. No partial source is returned. Text with an unpaired surrogate follows C2-L-056; use bytes to preserve original units.

**C2-T-069** `formatSourcePatch(source, {alignTables, normalize, extensions}?)` calls `formatWithDiagnostics` and returns `Ready` with a version 2 patch whose application gives `format` output byte for byte, or `Unresolved` with the formatter's losses and no applicable patch. It uses line anchors and UTF-8 boundary narrowing to keep independently safe changes separate. The formatter's layout, normalization and writer rules are unchanged; `normalize` withholds layout facts, and C2-W-134 loss refuses atomically. An unchanged output gives zero edits. A version 1 FNV patch is not accepted as version 2 and must be rebuilt from its current source.

**C2-T-070** `createReversibleTreePatch(before, after, {extensions}?)` validates both 3.0 trees under C2-A-188 and returns `{version:2, forward, inverse, beforeFingerprint, afterFingerprint}`. `forward` is `diffTree(before, after)` and `inverse` is `diffTree(after, before)`, ordinary RFC 6902 lists. Fingerprints are `treeFingerprint` values of the complete encoded endpoints (C2-T-046), including positions and host identity. Creation verifies both replays under C2-T-044; a failed verification uses `CarveReversiblePatchError` under C2-T-072. Equal encoded trees have empty lists and equal fingerprints. Operation partition is engine chosen (C2-T-043). The inverse is serialized for offline undo. A version 1 AST or FNV patch is unsupported. This call does not edit source or a source-layout sidecar.

**C2-T-071** `applyReversibleTreePatch(tree, patch, direction, {extensions}?)` requires `direction` to be `forward` or `inverse`, with no default. It checks version 2, both fingerprint shapes and operation-list shapes. Forward requires `beforeFingerprint`, applies `forward` through C2-T-044, then requires `afterFingerprint`; inverse swaps endpoints and applies `inverse`. The output is a fresh complete tree exactly equal under `encodeTree` to the stored endpoint. Input is never mutated. Invalid tree and extension arguments use `CarveTreeError`; invalid direction or options use `CarveOptionError`.

**C2-T-072** A malformed reversible patch or failed precondition or postcondition refuses atomically with `CarveReversiblePatchError {path, reason}`. Reasons are `unsupported-version`, `invalid-patch`, `stale-input`, `replay-refused` and `result-fingerprint-mismatch`. A stale input uses the empty pointer. A bad operation uses the C2-T-045 path prefixed by `/forward` or `/inverse`; an invalid replay result uses its tree path under `/result`. A wrong final digest names `/afterFingerprint` or `/beforeFingerprint` according to direction. A malformed field names that field. No partial result is returned. Existing tree and patch work limits remain.

**C2-T-073** `summarizeTreeChanges(before, after, {extensions}?)` returns records `{kind, path, nodeType?, beforePath?, afterPath?, field?}`. `kind` is `added`, `removed`, `moved` or `changed`; paths are RFC 6901 pointers into an encoded tree. A `changed` record names the changed schema field; a container is not redundantly changed for a changed child. Positions alone yield no entry, though they affect fingerprints. A shared unique node `id` may identify a move (C2-A-224 to C2-A-228). Without identity, a move needs a unique unambiguous structural match; ambiguous duplicate siblings yield removal and addition instead of a guessed move. Records follow later-tree document order, with removals at their earlier location. Invalid trees or missing extension declarations use `CarveTreeError`. Kind, field and path are normative; English wording and JSON Patch operation grouping are not.

**C2-T-074** `assessTablePreservation(tree, target, {maxDiagnostics, strictPreservation, extensions, ...targetOptions}?)` validates the tree and walks every table in schema slots, including containers, footnotes, captions and extension fallbacks. `target` is `html`, `markdown`, `plain` or `ansi`. The report is `{assessment:"table-structure-v2", target, complete:false, checked, unchecked, diagnostics, totalDiagnostics, truncated, maxDiagnostics}`. `checked` is the ordered list of field ids in the matrix below; `unchecked` is `["non-table-semantics", "assets", "renderer-extensions", "host-processing"]`. Each finding is `{code:"table-field-degraded", path, field, reason}` with a typed `field` from the matrix and `reason` of `omitted`, `flattened` or `conditional`. Its path is an RFC 6901 pointer into the supplied tree, including group nodes. Present features that the target cannot preserve produce one finding each, in document walk then matrix order. `maxDiagnostics` defaults to 100 and is a safe nonnegative integer. It bounds stored details; `totalDiagnostics` counts all findings and `truncated` says whether details were omitted. A tree with no tables has no findings. A bad target or cap uses `CarveOptionError`, a bad tree `CarveTreeError`; `strictPreservation` with a positive total refuses with `CarvePreservationError` carrying the bounded report, even when the cap is zero. `complete` remains false even when all checked table features survive.

| Field id | HTML | Markdown | Plain and ANSI |
|---|---|---|---|
| `caption-association` | preserved (C2-H-061) | conditional: report detachment | flattened: no table association |
| `caption-short` | omitted (C2-H-068) | omitted | omitted |
| `group-partition` | nonempty groups preserved (C2-H-055); empty groups omitted | flattened | flattened |
| `row-order` | preserved | conditional: report reorder | conditional: report reorder |
| `header-role` | preserved (C2-H-056) | conditional: a first full header row may survive | flattened |
| `cell-span` | `rowspan` and `colspan` preserved (C2-H-058) | flattened above one | flattened above one |
| `attributes` | preserved where C2-H-009 and C2-H-058 write them | conditional: report each omitted value | omitted |
| `column-width` | preserved (C2-H-152) | conditional: report each value not carried | omitted |
| `cell-alignment` | preserved (C2-H-057) | conditional: report each value not carried | omitted |
| `cell-blocks` | block boundaries preserved | conditional: report flattening | flattened |
| `header-association` | `scope` and `headerIds` preserved (C2-H-056) | omitted | omitted |

This matrix specifies assessment only, not every byte or export loss code (C2-T-003). A conditional cell is assessed against the actual target renderer on the same tree and options; it is never assumed preserved merely because no detail was stored. `caption.short` is an HTML finding even when the full caption renders. Other fields remain unchecked rather than an implicit fidelity promise.

**C2-T-075** `renderWithTablePreservation(sourceOrTree, target, options)` parses or validates one tree, calls `assessTablePreservation` and the target's existing renderer on that same tree and options, and returns `{output, diagnostics, preservation}`. For HTML, `output` and `diagnostics` equal `renderWithDiagnostics`; for the export targets they equal their existing export renderer's result. The assessment does not hide render losses. Target renderer options go to both operations; assessment-only `maxDiagnostics` and `strictPreservation` do not go to the renderer. A strict preservation or renderer refusal returns no output. It does not change any export option, spelling or rendering rule. A source input is parsed once; a supplied tree is not mutated.

**C2-T-076** Every engine accepts `from: "bbcode"` in `importDocument` and `--from bbcode` in `carve import`. The common result is `{tree, source, diagnostics, suppressedDiagnostics?}` as for HTML import; `tree` is a valid 3.0 tree and `source` comes from the 0.2 writer. No separate source-only `bbcode_to_carve` call is required, including in Rust. `rawHtml`, `adapter` and `listTable` are HTML-only options and are refused for BBCode. The mapping in `data/bbcode-import.json` is shared. Markdown, GFM and Djot import remain outside the specification. CLI loss handling is C2-T-034.

**C2-T-077** The BBCode reader recognizes case-insensitive ASCII tag names and the forms in `data/bbcode-import.json`. Most tags require matching closers; `hr` is void and `[*]` delimits list items. `b`, `i`, `u`, `s`, `sup` and `sub` make core inline counterparts; `url` and `email` make links, and `img` makes an image whose alt remains unknown when none was supplied. `code`, `c`, `icode` and `noparse` protect their contents from nested tag parsing. `quote`, `list`, `*`, `table`, `tr`, `th`, `td` and `hr` make corresponding core nodes. `spoiler` makes a div with class `spoiler`; `youtube` makes a link to the encoded video URL; `center`, `left` and `right` make aligned divs; `strike` makes a deletion. `color`, `size` and `font` retain visible children and report discarded style. An unknown tag retains visible text and reports `import-element-mapped`; it is never silently treated as Carve syntax. A block tag (`code`, `quote`, `list`, `table`, `hr`, `center`, `left`, `right` or `spoiler`) inside an inline tag (`b`, `i`, `u`, `s`, `strike`, `sup`, `sub`, `url`, `email`, `color`, `size` or `font`) is flattened: its visible text, with the tags inside it read as usual, joins the inline content without a separator, so `[b][list][*]a[*]b[/list][/b]` gives `*ab*`. The importer reports one `import-element-mapped` for it, ranged over its opening tag, and `strictLosses` refuses the input unless `allowLosses` names the code; a block tag inside a flattened one reports nothing more. A block tag inside a list item or a table cell is no such case. A stray closer or unclosed known opener other than the void `hr` or list-item `[*]` stays literal visible text, including brackets, without consuming later siblings. Unsupported quote fields are reported. The writer produces canonical 0.2 escaping and native table headers.

**C2-T-078** BBCode input is bounded to 262,144 UTF-8 bytes before parsing, with 262,145 refused as `ImportInputError`, no partial tree or source, and no raised limit. CR and CRLF become LF; U+0000 becomes U+FFFD under foreign-input normalization. Existing tree-depth and writer work limits apply. Malformed byte input uses `ImportInputError`. The importer reports changed or dropped facts in the common record; `strictLosses`, `allowLosses` and `maxLosses` apply before source is returned. Protected tag contents remain literal BBCode marks. Link and image destinations follow existing import and render URL policies; BBCode grants no special trust.

**C2-T-079** For a loss-free BBCode result whose writer reports no loss, parsing `source` under the same context gives `tree` under the writer readback equality of C2-W-002. A reported writer loss may change readback: an image with unknown alt is written with empty alt and `image-alt-unknown` (C2-W-011), and C2-T-034 allows that source when strict losses are off. Such loss is reported, not silently repaired or refused solely for unequal readback. A C2-W-134 writer refusal yields no source-only success. With `strictLosses`, an unallowed import or writer loss fails before source is returned. The original BBCode source and 0.1 AST are not returned as a 3.0 tree.

**C2-T-055** `renderDiff(before, after, options)` returns the HTML fragment of C2-H-219 to C2-H-222. Both arguments are valid 3.0 trees; the call leaves them unchanged. It accepts the options of `render` on supplied trees, including `profile`, `rawHtml` and `urlPolicy` (C2-H-137). It does not call `diffTree` or interpret its patch: the patch's operations and their grouping are not fixed (C2-T-043). This is a library call, not a new command-line flag or a new form of `render`.

**C2-T-056** `createStreamingSession` creates an empty append-only document with fixed parse, resolution and render options. The session has `append(chunk)`, `snapshot()` and `finish()`. `chunk` is text or bytes as `parse` takes them (C2-B-218); text is encoded as UTF-8 before append. Bytes may end inside an encoded character, and the next append continues from that byte. `append` returns a snapshot after the chunk; an empty chunk also returns one. `snapshot` returns the current snapshot without changing the source. `finish` returns a snapshot, releases retained parse state and refuses a later `append` with `CarveOptionError` naming `session`; repeated `snapshot` and `finish` return the final snapshot. A session is independent of every other session and neither `parse` nor `render` changes behavior.

**C2-T-057** A snapshot is `{tree, html, changed}`. Its `tree` is the full resolved tree returned by `parse` on all bytes appended so far, with the session's parse options. Its `html` is `render` of all those bytes with the session's options. This equality holds after each append, at an incomplete UTF-8 sequence and at an unfinished block included, and after `finish`. The snapshot owns its tree and text: a later append never mutates an earlier snapshot. `changed` is the ascending list of zero-based indexes of top-level blocks whose JSON tree value or rendered HTML differs from the preceding snapshot, including an index removed from the previous tree; the initial comparison is with the empty document. A later definition, footnote, heading id or other resolution result may therefore mark a block in the retained prefix as changed even when its source bytes did not change. It is not a JSON Patch (C2-T-043). A `snapshot` or repeated `finish` with no append has an empty `changed` list.

**C2-T-058** The session may retain a syntactic prefix only through a top-level block that the block scanner can prove no further input can change. A boundary is safe when all lines through it have been consumed, no container or leaf opened before it remains open, and none of the five scanner facts of C2-B-001 can attach a later line to a block through it. In particular, a blank line closes a paragraph only when no open container, pending attribute, possible caption, table continuation or definition tail can make an appended line change that block. A closed fence inside an open list or quote is not a safe top-level boundary. A complete line at the end of one chunk is still subject to a later line; an incomplete line and an incomplete UTF-8 sequence stay in the tail. The implementation may retain less than the maximal safe prefix but never more.

**C2-T-059** Append parsing work is O(k + t), where k is bytes newly appended and t is the open syntactic tail since the last safe boundary. This bound excludes full-tree resolution and HTML rendering, which the snapshot still performs. An implementation preserves source positions in the original document (C2-A-141) when it parses the tail, and runs all resolution stages that `parse` runs over the resulting tree (C2-A-135). Re-resolving a retained block must not reuse stale result fields. The performance conformance target is a 128 KiB source streamed in 64-byte chunks at least ten times faster than independently parsing each growing prefix, measured for the parse phase with equivalent resolution and render work excluded from both sides.

**C2-T-060** A streaming session is an optional staged API until an engine declares support for it in the streaming conformance manifest. The ordinary calls and their outputs are unchanged. The exhaustive shared streaming test replays every clause-case source whose full parse and render return a tree and HTML at each byte split into two chunks and at seeded random multi-chunk splits, comparing every returned snapshot to a full parse and render of that prefix. An engine declaring support passes that exhaustive test, including byte splits within UTF-8 characters, before declaring support. Ordinary CI runs every split for sources at most 4096 bytes and a fixed boundary and seeded random sample for longer stress sources; it still covers every such clause-case source. Unsupported engines are not reported as failing the staged test.

**C2-T-061** `smartTypographyTree(document, { locale, extensions }?)` is an opt-in library call over a valid document tree. `locale` is a string, `en` by default, matched as C2-X-075 matches locales. The call checks its input as `validateTree` does, with `extensions` registering the same extension definitions when needed, and returns a fresh tree. It never changes the caller's tree, including its text, attributes, positions and metadata. It replaces the ASCII straight quotes, hyphen runs of at least two characters and three-dot runs in eligible prose text nodes with literal Unicode glyphs. Quotes use the neighboring-character rule of C2-I-104 and the apostrophe rule of C2-I-105; hyphen runs use C2-I-111; dots use C2-I-114. The quote glyphs come from `data/typography-locales.json`; the apostrophe is always `’`. Text inside an inline code or raw node, a code or raw block, math, an autolink, a URL or link destination, and every attribute is unchanged. A URL token beginning `http://`, `https://` or `www.` inside prose text is unchanged through the next whitespace, straight quote or angle bracket. A three-dot run at the end of such a token is sentence punctuation and becomes an ellipsis, except when the URL has a query or fragment marker. The call walks prose slots in headings, captions, notes, tables, lists and other containers by the same rule as paragraphs. It returns literal text nodes, not `smart_punctuation` nodes, and does not change existing `smart_punctuation` nodes. Reapplying it gives an equal tree. Writing or exporting the returned tree reads those literal glyphs even with the render option `smartTypography` off. Unit spacing is unchanged: `45 kW` stays as typed. The result is independent of the render-view transforms of C2-X-053. An annotation-range sidecar belongs to its input tree and must be recalculated by the caller for the returned tree when text offsets change; the call neither accepts nor returns one.

**C2-T-082** An engine offers the tree builders of this table, named in its own casing as C2-X-033 names the render host members. A builder returns the engine's typed node, the node that `decodeTree` gives for the JSON value the table describes: no `pos`, no node `id`, no `attrs` and none of the resolution fields of `data/ast-results.json`. It checks the types of its arguments only; a tree built from it is checked where it is passed to a call that checks trees (C2-A-188). Inline children are a list of inline nodes and strings, or one string; a string stands for a `text` node holding it. The block children of `listItem` are a list of block nodes and strings, or one string; a string stands for a `paragraph` holding one `text` node. `spacing` is `tight` or `loose`, `tight` by default.

| Builder | Takes | Returns |
|---|---|---|
| `text` | a string | a `text` node with that `value` |
| `emphasis` | inline children | an `emphasis` node |
| `strong` | inline children | a `strong` node |
| `code` | a string | a `code` node with that `value` |
| `link` | a URL and inline children | a `link` node with that `href` |
| `paragraph` | inline children | a `paragraph` node |
| `heading` | a level from 1 to 6 and inline children | a `heading` node of that `level` |
| `listItem` | block children | a `list_item` node |
| `bulletList` | list items, optionally `{ spacing }` | a `list` with the marker `{kind: "bullet", char: "-"}` |
| `orderedList` | list items, optionally `{ start, spacing }` | a `list` with the marker `{kind: "ordered", style: "1", delimiter: "."}`, with `start` where it is given and not 1 |
| `table` | rows, each a list of cells holding inline children, optionally `{ header }` | a `table` with one `table_column` per cell of its longest row; with `header: true` the first row is the one row of a `table_head` and its cells have `header: true`, every other row is in a `table_body`, and each cell holds its inline children in one `cell_paragraph` |
| `codeBlock` | the code text, optionally a language | a `code_block` with that `value`, a line feed appended where the text is not empty and does not end in one, and the language as `syntax` |

**C2-T-083** `conformance/builders.json` holds the shared builder cases. Each case gives the builder calls of the children of a document. An engine builds them into a document of version 3.0 and checks three things: the `children` of the JSON value of `encodeTree` of that document equal the case's `expected.children`, `write` gives `expected.carve` byte for byte with no loss (C2-W-011), and `parse` of `expected.carve` gives the document under the equality of C2-A-161.

## Commands

**C2-T-007** A command line is `carve [COMMAND] [FLAG...] [FILE...]`, and its commands are the rows of this table. With no command it is `render`.

| Command | Reads | Writes on standard output | Clauses |
|---|---|---|---|
| `render` | Carve source, or a tree in JSON with `--from-ast` | HTML and a line feed for each file | C2-H-137 |
| `ast` | Carve source | the tree, or the render view with `--view render`, in JSON and a line feed | C2-A-012, C2-T-054 |
| `fmt` | Carve source, or a tree in JSON with `--from-ast` | the canonical source | C2-W-100 |
| `lint` | Carve source | the entries of the call `lint` | C2-W-103 |
| `diagnostics` | Carve source | the entries of the parse channel | C2-A-172 |
| `import` | HTML | the Carve source of the imported tree | C2-M-001 |
| `migrate-ast` | a 1.x, draft or 2.x tree in JSON | the 3.0 tree in JSON and a line feed | C2-A-180 |
| `merge` | three Carve source files | canonical merged source, OURS with its layout kept outside the changed blocks with `--keep-layout`, or a JSON merge result with `--json` | C2-T-065 |
| `flatten` | Carve source | the expanded tree as canonical Carve source | C2-T-047 |
| `fix` | Carve source | what `lint --fix` writes | C2-T-049 |
| `upgrade` | 0.1 source | outside this specification (C2-T-003) | |

**C2-T-008** A flag is `--name value` or `--name=value`. A switch is `--name` and takes no value; `--no-name` turns it off. `--` ends the flags, and every argument after it is a file. A flag that the table of its command does not list is refused with the category `usage`, unless the engine offers it as a further flag (C2-T-003). `-h` is `--help` and `-V` is `--version`, on every command.

**C2-T-081** `--version` writes one line: the name of the engine, a space and the version of the engine, then a line feed, so `carve-rs 0.2.1`. The names are `carve-js`, `carve-php` and `carve-rs`, the names of the engines' packages, whichever name the program is installed under; the version is the version of that package. A script that only needs the version takes the text after the first space.

**C2-T-009** A flag given twice takes its last value, except `--allow-loss`, which collects every value. `--ignore` collects every value too.

**C2-T-010** A flag that sets an option is named by the option in lower case with hyphens, so `urlPolicy` is `--url-policy`: a `boolean` option is a switch, an `enum` option takes one of its values, a `count` option takes a decimal integer, so `--heading-shift=1`, a `string` option takes literal text, and a `list`, `map` or `structure` option takes JSON text. The one option set otherwise is `includes`, which `--includes` and `--include-root` set (C2-T-018). `allowLosses` and `maxLosses` keep the 0.1 flags: `--allow-loss` gives one code per instance (C2-T-027) and `--max-render-losses` the count (C2-T-029). `extensions` and `renderers` take host code, which JSON text cannot name, so a host extension or renderer is an option of the library calls only (C2-T-005). The standard extensions of `data/extensions.json` have names: on `render`, `fmt`, `lint` and `ast`, `--extensions` takes a JSON list of them and registers each, with its standard renderer on `render`, and `--extension-options` takes a JSON object of their renderer options keyed by extension name, so `--extension-options '{"carve.tabs":{"mode":"aria"}}'`. A name that is no standard extension is refused with the category `usage`. `codeBlockRenderer` takes host code as well and has no flag either. A value the option refuses is refused with the category `usage`. An option that the table of a command lists no flag for, or whose flag is not given, has its default; for `includes` C2-T-018 says what holds.

**C2-T-054** `renderView` returns a copy of the resolved render view after include expansion, snippet expansion and ordinary resolution, before any document transform or HTML rendering (C2-N-091, C2-X-053). It does not run document transforms or HTML rendering. It accepts the inputs and options of `render`, except options read only by HTML rendering have no effect on the returned view. For source input it retains the positions of snippet uses to record their `origin.use`, even when ordinary rendering would build no positions; for a supplied tree whose use has no `pos`, `origin.use` is `null` (C2-A-223). It leaves a supplied tree unchanged. `carve ast --view render` calls it and writes that view as a bare JSON tree, including view-only `origin` fields (C2-A-223); `--view parsed`, the default, keeps the existing `parse` result. `--view` takes only `parsed` or `render` and any other value is `usage`. `--envelope` is accepted only with `--view parsed`; using it with `--view render` is `usage`, since a render view is not an interchange tree (C2-A-012). The ordinary `ast` include flags apply to both views (C2-T-018).

## Input and output

**C2-T-011** A file is a path, or `-` for standard input. A command with no file reads standard input. The files are read in order, and the outputs of the files follow each other on standard output.

**C2-T-012** Carve source is read as bytes and is never refused for its encoding (C2-B-218). A tree in JSON is read as strict UTF-8, and a file that is not is refused with the category `input-unreadable`. HTML is read as UTF-8.

**C2-T-013** A line or a report names a file by its path as given and standard input as `<stdin>` (C2-W-100).

**C2-T-014** Standard output carries the product of the command and nothing else. The product of `lint` and `diagnostics` is their entries, as lines or as a report, and that of `fmt --check` and `fmt --diff` the report of C2-W-100; every other line of a diagnostic, a note or a failure goes to standard error.

**C2-T-015** A report flag takes a path, or `-` for standard error. The report is one JSON document for the whole run, followed by a line feed. After repeated instances of one flag have been reduced by C2-T-009, the collision and order rules of this clause apply. Two report flags of one run whose paths resolve to the same absolute path, against the working directory and with `.` and `..` segments removed, are refused with the category `usage` before any input is read. A report path and the path of an input are refused in the same way. So is a report path that leads to the file of an input, of `--output` or of the other report flag, every symbolic link resolved, however the paths are spelled. A hard link is the same file, and a link whose target does not exist is resolved to that target. Only regular files and paths that lead to no file are compared by file, not devices or pipes. A report path that leads to a file that an include of an input read is refused with the category `usage` too, the files compared in the same way. That is tested once the includes of the input are resolved: the run stops at that input before its product (C2-T-017), and it writes no report. A report path or an `--output` path that names an open stream, such as `/dev/stdout`, `/dev/stderr` or `/dev/fd/3`, is compared as an absolute path only. An input path such as `/dev/stdin` is compared by the file it leads to. `-` as an input or a report path is a standard stream and is not compared; `--output -` names a file. Two report flags with `-` are not refused: both reports go to standard error at the end of the run, in the order of the flags on the command line.

**C2-T-016** `--write` replaces each file whose output differs from it and leaves the others untouched. With standard input among the files it is refused with the category `usage`.

**C2-T-053** `--output` (`-o`) on `render`, `fmt`, `import` and `flatten` takes a path and writes the product of the run to that file instead of standard output, the products of the files before a failure of status 2 included (C2-T-017). The path may be that of an input, which is read before it is written. It is where both lead to the same file, every symbolic link resolved, however they are spelled. Where one leads to no file, the two are compared by their absolute paths, against the working directory and with `.` and `..` segments removed. A run leaves it as it was where it has no result for that input, because a failure of status 2 stopped the run at it or before it or because the file has no product of its own. `fmt` refuses it with `--write`, `--check` or `--diff`, and a run whose output path resolves to the path of a report flag, as C2-T-015 compares two report paths, is refused, both with the category `usage` before any input is read. C2-T-015 also compares the two by file, and refuses a report path that leads to an input. An output path that leads to a file that an include of an input read is refused with the category `usage`, the files compared as an input is, unless that file is also an input of the run. That is tested once the includes of an input are resolved (C2-T-015). The run stops at that input and writes neither a report nor any product, also not those of the inputs before it. A file it cannot write ends the run with the category `output-unwritable`.

**C2-T-017** A failure of status 2 stops the run at its file; what earlier files wrote stays written. Otherwise the status of a run is the highest status of its files.

**C2-T-018** `render`, `ast`, `lint` and `diagnostics` expand includes as C2-N-004 and C2-N-085 state, through the resolver of C2-N-012. `--no-includes` turns expansion off and `--include-root` names the root. A value of `--include-root` that is empty or names no existing directory is refused with the category `usage` before any document is read, whether or not the document has an include. `fmt`, `import` and `migrate-ast` expand nothing (C2-N-005), and neither does a command that reads a tree with `--from-ast`.

## Diagnostics and reports

**C2-T-019** A diagnostic line is `FILE:LINE:COLUMN: SEVERITY CODE MESSAGE`, and an entry with no range is written `FILE: SEVERITY CODE MESSAGE`. FILE is the `file` of the entry where it has one (C2-N-063) and the input otherwise. LINE counts line feeds from 1, and COLUMN counts the code points of that line from 1, both at the start of the range. On line 1, a leading byte-order mark is no code point of that line (C2-B-165), so it adds no column. An entry with `includedBy` (C2-T-020) ends its line with ` (included from SITES)` after MESSAGE. SITES names each include node of the chain, from the top-level document inward, as `FILE:LINE:COLUMN` at the start of its range, where FILE is the `file` of the site and the input for the top-level document; the sites are joined by ` > `. A finding in `parts/c.crv`, read by an include on line 3 of `parts/b.crv`, which an include on line 3 of `main.crv` reads, thus ends its line ` (included from main.crv:3:1 > parts/b.crv:3:1)`.

**C2-T-020** An entry of the record (C2-A-173) is a JSON object with the fields of this table. The library gives every field but `line` and `column`; the command line adds those two where the entry has a range, and to each object of `includedBy`. `includedBy` is the 0.1 field of that name, and every entry with `file` carries it; where one position is reached more than once, it is the chain of the first reach, the one that supplies the path (C2-N-087). The `message` is the text of the engine, for which the catalog row gives the reference wording (C2-W-106); a comparison of two reports does not compare it. A conformance case that states `messageWhen` compares the selected catalog condition separately, as C2-W-106 defines it.

| Field | Value | Present | Clauses |
|---|---|---|---|
| `code` | a code of `data/lint-rules.json`, an engine code in the `import-assessment` channel, or an export-only code in the `render-loss` channel of a Markdown, plain-text or ANSI export | always | C2-T-003, C2-T-084, C2-T-086, C2-W-106 |
| `severity` | `hint`, `warning`, `error` or `info` | always | C2-W-105 |
| `channel` | `parse`, `render-loss`, `lint` or `import-assessment` | always | C2-W-104 |
| `message` | text | always | C2-A-173 |
| `path` | an RFC 6901 pointer into the tree | where the entry is about a node | C2-A-173, C2-W-157 |
| `range` | an object of `startOffset` and `endOffset`, in UTF-8 bytes | where the entry has a position in source | C2-A-173 |
| `file` | the id of the included file the range is counted in | where that is not the top-level document | C2-N-063 |
| `foreignType` | the name of the HTML node, `tableRow` for the row of a GFM table, or the construct of an `import-assessment` entry | on an entry of an importer that has one | C2-M-081, C2-T-085, C2-W-104 |
| `includedBy` | the include chain: a list of objects of `file`, absent for the top-level document, and `range`, one per include node from the top-level document inward to the one that read `file` | on an entry that has `file` | C2-N-063, C2-N-087 |
| `line` | the LINE of C2-T-019 | on the command line, with `range` | C2-T-019 |
| `column` | the COLUMN of C2-T-019 | on the command line, with `range` | C2-T-019 |

**C2-T-021** A diagnostics report is `{"files": [...]}` with one object per file in order: `file`, the name of C2-T-013; `diagnostics`, the retained entries in the order of the record; and `suppressed`, the number of entries of that file a cap held back (C2-T-024, C2-T-029). `diagnostics --json`, `lint --json` and `--report-losses` write it.

**C2-T-022** An include report is `{"files": [...]}` with one object per file in order: `file`, and `dependencies`, the dependencies of its tree (C2-N-083), each an object of `path`, `from` (the including file, absent for the top-level document), `file` (absent where the include was not read) and `read`. A host that watches files reads it as C2-N-084 says. `--report-includes` writes it.

**C2-T-023** Reports are compared as JSON values: the order of the members of an object is no contract, and the order of a list is.

**C2-T-024** An expansion retains at most `include_diagnostics` of `data/limits.json`, 100, entries whose code is the code of a cause in `data/includes.json`, the first in the order the failures occur. The result of a call that returns a record gives the number of the others as `suppressedDiagnostics`, 0 where there are none, and the command line counts them in `suppressed` (C2-T-021). An include whose entry is held back stays unexpanded as C2-N-061 says.

**C2-T-041** `positionOf` takes a source as `parse` takes it and an offset in its UTF-8 bytes, counted as the offsets of a range are (C2-A-141, C2-B-218), and returns `line` and `column`: the LINE and COLUMN of C2-T-019 for a range that starts at that offset, so a library host shows the positions the command line writes. `line` is 1 plus the number of line feeds before the offset; a carriage return is no line feed. `column` is 1 plus the number of code points between the offset and the last line feed before it, or the start of the source; a U+FFFD that replaces an ill-formed sequence or a U+0000 counts as the one code point it is (C2-B-218). On line 1, counting starts after a leading byte-order mark (C2-B-165), and offset zero still gives column 1. An offset equal to the length of the source gives the position after its last character. An offset that is negative, no integer, greater than the length, or inside the bytes of one code point, an ill-formed sequence that one U+FFFD replaces included, is refused with `CarveOptionError` naming `offset`. The call reads no option.

## Command flags

### Every command

| Flag | Value | Meaning |
|---|---|---|
| `--help` | switch | writes the usage of the command on standard output, every flag with its `help` text of `data/cli.json`, and exits with status 0; `-h` is the same |
| `--version` | switch | writes the version line of C2-T-081 on standard output and exits with status 0; `-V` is the same |

### `carve render`

| Flag | Value | Meaning |
|---|---|---|
| `--heading-ids` | `off`, `keep-case`, `lower`, `ascii`, `ascii-lower`, `ascii-strict`, `ascii-strict-lower` | the option `headingIds` |
| `--heading-shift` | count, 0 | the option `headingShift` (C2-H-208, C2-H-209) |
| `--id-prefix` | string | the option `idPrefix` (C2-H-223) |
| `--labels` | JSON | the option `labels` |
| `--mode` | `interactive`, `static` | the option `mode` |
| `--profile` | `full`, `article`, `comment`, `minimal` | the option `profile` |
| `--raw-html` | switch | the option `rawHtml` |
| `--roundtrip` | switch | the option `roundtrip` |
| `--sections` | switch | the option `sections` |
| `--smart-typography` | switch | the option `smartTypography` |
| `--social` | JSON | the option `social` |
| `--soft-break` | `newline`, `space`, `br` | the option `softBreak` |
| `--source-lines` | switch | the option `sourceLines` |
| `--strict-losses` | switch | the option `strictLosses`, with the allow list of C2-T-026 |
| `--symbols` | JSON | the option `symbols` |
| `--url-policy` | JSON | the option `urlPolicy` |
| `--extensions` | JSON | the option `extensions`, standard extensions only (C2-T-010) |
| `--extension-options` | JSON | the renderer options of those extensions (C2-T-010) |
| `--from-ast` | switch | reads each file as a tree in JSON (C2-A-188) |
| `--includes` | switch, on | expands includes (C2-T-018) |
| `--include-root` | path | the containment root of includes (C2-N-004) |
| `--report-includes` | path | writes the include report (C2-T-022) |
| `--report-losses` | path | writes the losses as a diagnostics report (C2-T-021) |
| `--allow-loss` | code, repeatable | a code that is no loss (C2-T-027) |
| `--max-render-losses` | count, 100 | the losses retained per file (C2-T-029) |
| `--strict` | switch | ends a file that wrote an entry with status 1 (C2-T-051) |
| `--output` | path | writes the product to a file (C2-T-053); `-o` is the same |

**C2-T-025** A loss is a render-loss entry of a file whose code is not on the allow list. `render` writes each retained loss as a line on standard error, and no entry of the parse or the lint channel, which `diagnostics` and `lint` write (C2-T-031, C2-T-032).

**C2-T-026** With `--strict-losses` and a loss, `render` writes no HTML for that file and the file ends with status 1 and the category `render-loss` (C2-H-130). The command applies the allow list before `strictLosses`, so an allowed code alone never fails a file.

**C2-T-027** `--allow-loss` takes a code of the render-loss channel of `data/lint-rules.json`; any other value is refused with the category `usage`. An allowed code is neither written on standard error nor in the report. The codes of the run are the option `allowLosses` (C2-H-204).

**C2-T-028** `--report-losses` writes the losses of the run, and without a loss it writes the report with empty lists.

**C2-T-029** `--max-render-losses` takes a count, a decimal integer of at least 0, and its default is 100. It sets the option `maxLosses` (C2-H-205). Each file retains its first losses up to that count; the others are counted in `suppressed` and written on no line.

### `carve ast`

| Flag | Value | Meaning |
|---|---|---|
| `--positions` | switch, on | writes `pos` on the nodes |
| `--view` | `parsed`, `render` | selects the parsed tree or the render view (C2-T-054) |
| `--envelope` | switch | writes the envelope of C2-A-012 instead of the bare tree |
| `--extensions` | JSON | the option `extensions`, standard extensions only (C2-T-010) |
| `--extension-options` | JSON | the renderer options of those extensions (C2-T-010) |
| `--includes` | switch, on | expands includes (C2-T-018) |
| `--include-root` | path | the containment root of includes (C2-N-004) |
| `--report-includes` | path | writes the include report (C2-T-022) |

### `carve fmt`

| Flag | Value | Meaning |
|---|---|---|
| `--check` | switch | changes nothing and reports the first changed line (C2-W-100) |
| `--diff` | switch | writes a unified diff (C2-W-100) |
| `--write` | switch | replaces each file (C2-T-016); `-w` is the same |
| `--normalize` | switch | the option `normalize` |
| `--align-tables` | switch | the option `alignTables` |
| `--extensions` | JSON | the option `extensions`, standard extensions only (C2-T-010) |
| `--extension-options` | JSON | the renderer options of those extensions (C2-T-010) |
| `--from-ast` | switch | writes each file read as a tree in JSON (C2-W-102) |
| `--output` | path | writes the product to a file (C2-T-053); `-o` is the same |

**C2-T-030** `fmt` refuses `--write` with `--check` or with `--diff`, `--check` with `--diff`, and `--normalize` with `--from-ast`, with the category `usage`. Without one of `--check`, `--diff` and `--write` it writes the output on standard output. A writer loss of C2-W-134 ends the file with status 1 and the category `writer-refused`.

### `carve lint`

| Flag | Value | Meaning |
|---|---|---|
| `--rules` | JSON | the option `rules` (C2-W-109) |
| `--platforms` | JSON | the option `platforms` (C2-W-109) |
| `--upgrade` | switch | the option `upgrade`: turns on the migration notices (C2-W-156) |
| `--heading-ids` | `off`, `keep-case`, `lower`, `ascii`, `ascii-lower`, `ascii-strict`, `ascii-strict-lower` | the option `headingIds` (C2-T-042) |
| `--extensions` | JSON | the option `extensions`, standard extensions only (C2-T-010) |
| `--extension-options` | JSON | the renderer options of those extensions (C2-T-010) |
| `--json` | switch | writes a diagnostics report (C2-T-021) instead of lines |
| `--llms` | switch | writes the compact lint summary of C2-T-062 instead of lines |
| `--includes` | switch, on | expands includes (C2-T-018) |
| `--include-root` | path | the containment root of includes (C2-N-004) |
| `--fix` | switch | rewrites the findings of the rules that are on and have a fix (C2-T-049) |
| `--write` | switch | with `--fix`, replaces each file (C2-T-016, C2-T-050); `-w` is the same |
| `--strict` | switch | ends a file that wrote an entry with status 1 (C2-T-051) |
| `--ignore` | file, repeatable | drops the entries of that file (C2-T-052) |

**C2-T-031** `lint` writes the entries that the call `lint` returns, as lines or as a report, and ends a file with status 1 when an entry has the severity `warning` or `error`; a run of hints alone ends with 0. The call `lint` returns the record of its run (C2-W-103): the entries of its parse in the parse channel and its findings in the lint channel (C2-W-113), as 0.1 lint reported an unclosed fence. A rule that is off by default, as the `djot-` rules are, is turned on by its id in `--rules`. A migration notice, as the `deprecated-` rules are, is on for a document that declares a Carve version below 0.2 and under `--upgrade`, and `--rules` turns it on or off by its id over both (C2-W-156).

**C2-T-062** `lint --llms` writes one UTF-8 summary of the retained entries across all input files, followed by a line feed, on standard output. It does not change `lint`'s exit status. With no entries it writes `No lint findings.`. Otherwise the first line is `N lint finding(s) across R rule(s).`, with singular forms for one. Entries group by code in code-point order; each group is `CODE (COUNT) [CLAUSES]`, then `  Fix: GUIDANCE`, then `  At: LOCATIONS`. `CLAUSES` is the row's clause ids from `data/lint-rules.json` joined by comma and space, or `clause unavailable`; `GUIDANCE` is the exact line from `data/lint-guidance.json` when present. Otherwise split the row's first message at a period or semicolon followed by whitespace, take the last segment whose first word is `use`, `change`, `add`, `remove`, `link`, `check`, `give`, `write`, `close`, `escape`, `replace`, `rename`, `move`, `make`, `set`, `mark`, `wrap`, `enable`, `disable`, `open`, `delete`, `quote`, `separate`, `indent`, `correct`, `specify` or `choose` (case insensitive), and fold its whitespace. If there is no such segment or it contains `${`, use `Check CODE at the listed positions against its clause.`. Guidance over 160 Unicode scalar values keeps its first and last 76 separated by ` ... `. Locations retain finding order, use `line:column`, and include the entry's file id and colon for an included file or for every file of a multi-file run. Before shortening a file id, escape backslash as `\\`, line feed as `\n`, carriage return as `\r`, tab as `\t`, and every other scalar in U+0000 to U+001F, U+007F to U+009F, U+061C, U+200E to U+200F, U+2028 to U+202E, or U+2066 to U+2069 as `\uXXXX` with four uppercase hexadecimal digits. A displayed file id over 80 Unicode scalar values keeps its first 25 and last 50 separated by `...`. Each group shows at most eight locations, followed by `, +N more` for the rest. The summary shows at most twenty groups and stops before adding a group that would take the current text above 3900 UTF-8 bytes. If groups remain, the last line is `Truncated: N rules omitted.`. `--llms` cannot be combined with `--json` or `--fix`; such a run is refused with `usage`.

**C2-T-042** `lint` reads `headingIds` (C2-H-131), so a host lints with the heading ids it renders with; it reads no other render option. A rule that compares a fragment with the ids of the rendered HTML, as `broken-fragment-link` does, compares it with the heading ids that value generates: under `lower` the heading `= Alpha` has the id `alpha`, so a link to `#alpha` reports nothing, and under the default `keep-case` it has the id `Alpha`, so the same link reports the case-only message that names `Alpha`. Under `off` a heading has no generated id.

**C2-T-049** `lint --fix` rewrites each finding of a rule whose row in `data/lint-rules.json` has a `fix` to the one replacement its message names, at the range of the finding; the `before` and `after` of the `fix` show it on one source. A rule whose message names two replacements, as `deprecated-bare-underline` does, has no fix. The command `fix` is `lint --fix` with the same flags. Under `--fix` every rule keeps the state it has under `lint` (C2-T-031, C2-W-156): a rule that has a fix and is on rewrites its findings, and one that is off rewrites nothing. So a migration notice rewrites only a document that declares a Carve version below 0.2, under `--upgrade`, or where `--rules` turns it on, and `--rules` turning it off keeps it off over the declaration and over `--upgrade`; a valid 0.2 document keeps every spelling that a migration notice reports. A range that two findings with different replacements report stays as written: in `~t~` under `--upgrade`, with `--rules` turning `djot-subscript-tilde` on, it and `deprecated-bare-strike` disagree, and `--rules` turning one of them off picks the other. A `djot-` rule rewrites only where `--rules` turns it on, so a document that declares Carve 0.1 keeps `a_b_c` and `x^2^`. For `fence-title-syntax`, only a complete code-fence suffix made of a brace-enclosed comma-separated list of positive decimal line numbers or ascending ranges, `showLineNumbers`, `showLineNumbers{N}`, `showLineNumbers=N`, `:line-numbers` or `:line-numbers=N` has the catalog fix: it removes those words, writes `.line-numbers`, `data-highlight` and `data-line-start` as applicable on a preceding attribute line, and keeps any already authored value for a key. An unrecognized word leaves that finding unchanged. This fix may insert the attribute line before the reported range; its replacement construct is the same code block with the translated attributes. The fix of `snippet-in-heading-id` inserts an attribute line above the heading and rewrites the references to its id (C2-N-097). A fix is kept only where the fixed source, parsed again, has the construct of its replacement where the finding started: `+ item` directly below a line of paragraph text opens no list with `-` either, so it stays. A fix is left out where a reference that resolved before it no longer resolves after it, or resolves to another definition: `[**N**]` keeps its label above the definition `[**N**]: /u`. Its finding is still reported, and every other fix is made. Fixes that change a reference and its heading alike, as in `# **N**` and `[**N**][]`, are judged together, and both are made. The fixes repeat until a pass changes nothing.

**C2-T-050** Without `--write`, `lint --fix` writes the fixed source of each file on standard output and the entries that remain as lines on standard error. With `--write` it replaces each file whose fixed source differs from it (C2-T-016), and the entries that remain are its product, as lines or, with `--json`, as a report. A file ends with the status that `lint` gives its fixed source (C2-T-031). `--write` without `--fix`, and `--json` with `--fix` but without `--write`, are refused with the category `usage`.

**C2-T-051** `--strict` on `render` and `lint` ends a file that wrote any entry with status 1 and no category, a hint included. `render --strict` still writes the HTML; `--strict-losses` is the flag that withholds it (C2-T-026).

**C2-T-052** `lint --ignore` takes a file and drops every entry whose `file` (C2-N-063) is that id, and every entry of an entry file whose name as given (C2-T-013) is that value.

### `carve flatten`

| Flag | Value | Meaning |
|---|---|---|
| `--include-root` | path | the containment root of includes (C2-N-004) |
| `--output` | path | writes the product to a file (C2-T-053); `-o` is the same |

**C2-T-047** `flatten` writes each file as one Carve document: it expands includes as `render` does (C2-T-018) and writes the expanded tree through the canonical writer (C2-W-100), so every include directive is replaced by the blocks it expanded to. It is the one command with Carve source as its product that expands (C2-N-005). A leading frontmatter block of an included file is not written. Later typed metadata blocks of that file are written in source order, including their attributes (C2-B-232, C2-W-052), though they render nothing. A definition or a later typed metadata block that an include brings into a container cannot stand there (C2-A-049, C2-A-052, C2-A-220). It is written at the top level, directly after the outermost block that holds the include, in the order of the expanded tree (C2-N-020, C2-N-031) and with its label unchanged. An item, a description or a footnote definition that holds no block after that holds the empty comment that an import gives it (C2-M-063, C2-M-116). A div of an included file that stays inside a div around the include counts for the colon run of that div here (C2-W-039), because it is written; a div in a footnote definition that moved out does not.

**C2-T-048** A file of `flatten` writes no source and ends with status 1 in three cases: with the category `include-unresolved` when an include did not expand, and the entries of its causes follow as lines on standard error; with `flatten-changed` when the HTML of the flattened source with the default options differs from that of the expanded tree, as when two included files each define one footnote, link reference or abbreviation key, which are looked up per file (C2-N-054, C2-N-055); and with `writer-refused` for a writer loss of C2-W-134.

### `carve diagnostics`

| Flag | Value | Meaning |
|---|---|---|
| `--json` | switch | writes a diagnostics report (C2-T-021) instead of lines |
| `--includes` | switch, on | expands includes (C2-T-018) |
| `--include-root` | path | the containment root of includes (C2-N-004) |
| `--report-includes` | path | writes the include report (C2-T-022) |

**C2-T-032** `diagnostics` writes the entries of the parse channel and ends with status 0 whatever they report.

### `carve import`

| Flag | Value | Meaning |
|---|---|---|
| `--from` | `html`, `bbcode` | the input format; required |
| `--adapter` | `generic`, `tiptap`, `prosemirror`, `ckeditor`, `tinymce`, `word`, `google-docs` | the option `adapter` of the importer (C2-M-102) |
| `--list-table` | switch | the option `listTable` of the importer (C2-M-112) |
| `--raw-html` | switch | the option `rawHtml` of the importer (C2-M-065, C2-M-066) |
| `--strict-losses` | switch | the option `strictLosses` of the importer (C2-M-082) |
| `--report-losses` | path | writes the losses as a diagnostics report (C2-T-021) |
| `--allow-loss` | code, repeatable | a code that is no loss (C2-T-027) |
| `--max-render-losses` | count, 100 | the losses retained per file (C2-T-029) |
| `--output` | path | writes the product to a file (C2-T-053); `-o` is the same |

**C2-T-033** `import` without `--from` is refused with the category `usage`. The value `html` reads the input as C2-M-001 states; `bbcode` reads it under C2-T-076 to C2-T-079. The reference engine also takes `markdown`, `gfm` and `djot` (C2-T-003).

**C2-T-034** `import` applies C2-T-025 to C2-T-029 to the entries of the importer (C2-M-080) and of the writer: with `--strict-losses` a loss of either fails the file with the category `render-loss` and writes no source. Without it, only a `writer-refused` loss, a block group the writer stopped (C2-W-133), fails the file with the category `writer-refused` and writes no source. Every other loss is written on standard error while the file writes its source, so `image-alt-unknown`, an image whose alt text is unknown (C2-W-011), never fails a file alone. Nor does `image-src-unknown`, an image with no `src` (C2-W-011). Nor does the `field-unspellable` entry of the `lang` or `dir` of the document node (C2-M-004), although it is a writer loss of C2-W-134. Nor does any other `field-unspellable` or `structure-unspellable` entry: the source is the nearest form of C2-W-117, and the file ends with status 0. A pipeline that must fail on such a loss passes `--strict-losses`.

**C2-T-085** One loss of the GFM importer is shared, although the importer itself is outside this specification (C2-T-003). A body row of a GFM table that has more cells than its header keeps the cells of the header's columns and drops the rest, as GFM and GitHub do. Cells are counted as GFM splits the row, so a bare `|` in a code span ends a cell and `\|` does not. Each such row gives one entry with the code `import-structure-repaired`, also where the dropped cells are empty. Its `range` is the row in the UTF-8 bytes of the input, from the first to the last character that is no space or tab, without the prefixes of the containers around the table, and its `foreignType` is `tableRow`. The message names the row and the dropped text: ``Table row 2 has more cells than its header; dropped: y` ``. The header is row 1 and the delimiter row is not counted. The dropped text is the source of the dropped cells, each without its outer spaces and tabs, joined with ` | `. With `--strict-losses` the entry fails the file (C2-T-034).

**C2-T-035** An HTML input the importer refuses ends the run with status 2 and the category `import-input-invalid` (C2-M-006). A BBCode input the importer refuses takes the same status and category (C2-T-078). A tree of the importer that fails the reader checks (C2-A-188) is a defect of the importer, and the file ends with status 1 and the category `import-tree-invalid`.

### `carve merge`

| Flag | Value | Meaning |
|---|---|---|
| `--json` | switch | writes the merge result as one JSON value (C2-T-065) |
| `--keep-layout` | switch | keeps the source layout of OURS outside the changed blocks; refused with `--json` (C2-T-065) |

### `carve migrate-ast`

`migrate-ast` takes no flag beyond those of every command.

**C2-T-036** `migrate-ast` writes the migrated tree, as an envelope when the input was one (C2-A-012), and writes each entry of the migration record as a line on standard error (C2-A-180). It ends with status 0, and with status 2 and the category `ast-json-invalid` for an input it cannot read as a tree.

### Engine flags

These flags are outside this specification (C2-T-003): an engine that offers one gives it the meaning below, and an engine that does not refuses it with the category `usage` (C2-T-008). The flags of the commands outside this specification, `upgrade` and `diff`, are not listed.

| Engine flag | Value | Commands | Engines | Meaning |
|---|---|---|---|---|
| `--abbreviations` | switch | `import` | `carve-php` | reads Markdown abbreviation definitions on `--from markdown` and `gfm` |
| `--color` | switch | `render` | `carve-js`, `carve-php`, `carve-rs` | colors the output of `--to ansi`; `--no-color` writes it plain |
| `--directory` | path | `import` | `carve-js`, `carve-php`, `carve-rs` | imports a Markdown directory into the directory of `--output` (C2-M-100) |
| `--highlight` | switch | `import` | `carve-js`, `carve-php` | reads `==text==` as a highlight on `--from markdown` and `gfm` |
| `--math` | switch | `import` | `carve-js`, `carve-php`, `carve-rs` | reads dollar math on `--from markdown` and `gfm` |
| `--option` | option, repeatable | `ast`, `diagnostics`, `flatten`, `fmt`, `lint`, `migrate-ast`, `render` | `carve-php` | sets the option `NAME` of the library to a JSON value, written `NAME=JSON`; a name given twice takes its last value |
| `--quote-locale` | string | `render` | `carve-rs` | registers `carve.smartQuotes` with that `locale` (C2-X-075) |
| `--strip-authored-style` | switch | `render` | `carve-php` | omits authored `style` attributes from the HTML |
| `--superscript` | switch | `import` | `carve-js`, `carve-php` | reads `^text^` as a superscript on `--from markdown` and `gfm` |
| `--to` | `html`, `markdown`, `plain`, `ansi` | `render` | `carve-js`, `carve-php`, `carve-rs` | the output: HTML, or the Markdown, plain-text or ANSI export |
| `--xhtml` | switch | `render` | `carve-php` | writes void elements in XHTML form; `-x` is the same |

## Exit codes

**C2-T-037** A run ends with status 0 when every file did what was asked and nothing it gates on was found.

**C2-T-038** A run ends with status 1 and no category when `fmt --check` or `fmt --diff` finds a file that would change (C2-W-100), or `lint` finds an entry of severity `warning` or `error` (C2-T-031), or `--strict` finds any entry (C2-T-051).

**C2-T-039** Every failure with a category in C2-T-040 writes as its first line on standard error `carve[CATEGORY]:` and a message (C2-W-101). This includes a structural `merge-conflict` from C2-T-065.

**C2-T-040** The failure categories, their status and the library error each comes from are the rows of this table.

| Status | Category | Error | When |
|---|---|---|---|
| 1 | `render-loss` | `CarveRenderError`, `CarvePreservationError` | a loss under `--strict-losses` (C2-H-130, C2-M-082) or strict table preservation (C2-T-074) |
| 1 | `writer-refused` | `CarveWriteError` | a writer loss of C2-W-134 in `fmt`, or a `writer-refused` loss of C2-W-133 in `import` (C2-T-034) |
| 1 | `merge-conflict` | | a structural conflict result from `carve merge`, not a thrown `CarveMergeError` (C2-T-065) |
| 1 | `import-tree-invalid` | | the importer returns a tree the reader refuses (C2-T-035) |
| 1 | `include-unresolved` | | an include that `flatten` did not expand (C2-T-048) |
| 1 | `flatten-changed` | | a flattened source that renders differently from the expanded tree (C2-T-048) |
| 2 | `usage` | `CarveOptionError` | an unknown flag, a bad or missing value, a refused combination, `--write` on standard input, an include root that is empty, names no directory or cannot be read (C2-T-018) |
| 2 | `input-unreadable` | | a file that is missing or unreadable, a tree in JSON that is not UTF-8 |
| 2 | `input-invalid` | `CarveInputError` | a source longer than the `max_length` of its profile (C2-H-163) |
| 2 | `ast-json-invalid` | `CarveTreeError`, `CarveLayoutError`, `CarvePatchError`, `CarveMergeError`, `CarveSourcePatchError`, `CarveReversiblePatchError` | a tree or sidecar the reader refuses (C2-A-188, C2-L-058), a sidecar given to `write` included (C2-W-001), a patch `applyPatch` refuses (C2-T-045), an inconsistent merge state (C2-T-063), an invalid source patch (C2-T-068), or a reversible patch refusal (C2-T-072) |
| 2 | `import-input-invalid` | `ImportInputError`, `ImportLimitError` | an HTML or BBCode input the importer refuses (C2-M-006, C2-T-078) |
| 2 | `output-unwritable` | | a file of `--write`, `--output` or a report that cannot be written |

## Not carried over

The 0.1 commands, flags and reports that this document does not carry over are listed in `UPGRADING.md`, Part 2, "Command line and missing features".

## Counts

| Section | Clauses |
| --- | ---: |
| Scope | 6 |
| Library | 33 |
| Commands | 6 |
| Input and output | 9 |
| Diagnostics and reports | 7 |
| Command flags | 21 |
| Exit codes | 4 |
| **Total** | **86** |

This document holds 86 clauses, none of them an exception. Ids run to C2-T-086.
