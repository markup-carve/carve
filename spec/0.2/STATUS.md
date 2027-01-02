# Carve 0.2: status

Carve 0.2.0 was released on 4 December 2026. The text of `spec/0.2/` at tag `0.2.0` is normative. It changes only by a recorded ruling.

**Ruling of 5-6 December 2026, maintainer, [carve#7679](https://github.com/markup-carve/carve/issues/7679).** A narrow column-0 plus form attaches the next block to a list item or quote. C2-B-240 to C2-B-253 define the reading and its plus-free equivalent. C2-W-161 to C2-W-163 define writer escapes, lint and fix; C2-L-025, C2-L-028 and C2-L-052 keep authored positions and layout. The 0.1 upgrade rewrites remain in force.

**Ruling of 30 December 2026, maintainer, [carve#9001](https://github.com/markup-carve/carve/issues/9001).** A report path that leads to the file of an input, of `--output` or of the other report flag ends the run with the category `usage` before any input is read (C2-T-015, C2-T-053, CC-9597 to CC-9609). Links are resolved, also those whose target does not exist yet. Devices and pipes are not compared by file, and neither is a report path or an `--output` path that names an open stream. `--output` may still name an input. The cases cannot hold links, so the engines test links themselves. A report path that names an included file was left open here; [carve#9003](https://github.com/markup-carve/carve/issues/9003) refuses it.

**Ruling of 27 December 2026, maintainer, [carve#8935](https://github.com/markup-carve/carve/issues/8935).** The writer reports the extension list of a supplied document with one `field-unspellable` at `/extensions` (C2-W-167, CC-9622 to CC-9628). A list whose declarations the written source gives back is no loss, so a tree that an engine parsed itself is written with the same extensions as before. Existing cases that state a complete record and lose a declaration now list the entry too (C2-W-117).

**Maintainer ruling, [carve#8932](https://github.com/markup-carve/carve/issues/8932).** The Markdown export leaves out every metadata block that is not the leading frontmatter of the document and reports each one as `markdown-metadata-dropped` (C2-T-086, CC-9615 to CC-9621). A later block never moves to the top, because it describes a part of the document.

**Ruling of 27 December 2026, maintainer, [carve#8934](https://github.com/markup-carve/carve/issues/8934).** The Markdown export leaves out every abbreviation definition (C2-T-084, CC-9610 to CC-9614). One that an `<abbr>` carries is no loss, and one that is not used is reported. Markdown that is read back into Carve no longer holds the definition.

**Ruling of 27 December 2026, maintainer, [carve#8915](https://github.com/markup-carve/carve/issues/8915).** An optional standard extension, `carve.tableChart`, draws a chart from a pipe table with the attribute `chart` (C2-X-091). It is off by default and needs no new syntax. A table that it cannot draw stays a table and gets a report, and no value is guessed.

**Ruling of 27 December 2026, maintainer, [carve#8904](https://github.com/markup-carve/carve/issues/8904).** A run that stops with status 2 does not write its partial product over an input that it did not convert (C2-T-053, CC-9460 to CC-9464). The same holds for an input that is refused with status 1, such as one with a loss under `--strict-losses`. Any other output still gets the products of the files that have one.

**Ruling of 23 December 2026, [carve#8586](https://github.com/markup-carve/carve/issues/8586).** A task box that starts the line below a marker-line plus is the box of the item, as on the merged line (C2-B-046, C2-B-245). No clause changes; EQ-85 to EQ-87 pin it.

**Ruling of 22 December 2026, maintainer, [carve#8476](https://github.com/markup-carve/carve/issues/8476).** A plus ends a code fence or comment block that opened left of its item's content column (C2-B-256). Read on, every line of the body would hold prefix spaces that stand nowhere in the source.

## carve-js and carve-php on 1 January 2027

Replayed on the engine `main` heads carve-js `102a68ce` and carve-php `1c843d1d`. The tables below keep the heads they were measured on, so a row can say `differs` where these heads pass.

- Every example, tree case and extension case passes in both.
- 37 clause cases fail in both: CC-8368, CC-8376, CC-8419, CC-8561 to CC-8563, CC-8566, CC-8568, CC-8604, CC-8638, CC-8639, CC-8656, CC-8659, CC-8700, CC-8701, CC-8725 to CC-8727, CC-8854, CC-8856, CC-9087 to CC-9089, CC-9275, CC-9292, CC-9320 to CC-9326, CC-9331, CC-9339, CC-9342, CC-9390 and CC-9437.
- Only carve-js fails CC-8782, CC-9308, CC-9379, CC-9402, CC-9403 and CC-9435.
- Only carve-php fails CC-8692, CC-9132, CC-9389, CC-9530 and CC-9545.

## Engine gaps for lint gaps and joined table rows

For [#8452](https://github.com/markup-carve/carve/issues/8452), the pinned JavaScript and PHP linters read the byte order mark as a gap in CC-8501, CC-8503 and CC-8504, and the pinned Rust linter reports the next line character in CC-8502. The pinned PHP engine does not resolve references and footnotes in a row that a continuation row joined, see CC-8505 to CC-8507 and [#8454](https://github.com/markup-carve/carve/issues/8454). It also reports the findings of a file whose section lookup failed in CC-8508, see [#8389](https://github.com/markup-carve/carve/issues/8389).

## Engine gaps for unread shortcuts

The pinned JavaScript and Rust writers reject the supplied AST version in CC-8295 and CC-8296. The pinned PHP writer escapes both brackets and omits the loss. C2-W-124 places it at the missing link in [carve-js#6647](https://github.com/markup-carve/carve-js/issues/6647) and [carve-php#7539](https://github.com/markup-carve/carve-php/issues/7539).

## Engine gaps for displaced code

In CC-8291 the pinned JavaScript and PHP writers report the quote and code value when only the strong wrapper disappears. JavaScript also joins the code lines. C2-W-124 requires the wrapper path. See [#8319](https://github.com/markup-carve/carve/issues/8319).

## Engine gaps for interrupted inline content

The three pinned writers leave the row and star run bare in CC-8292 and CC-8293. CC-8294 checks the final line, which stays bare. See [#8321](https://github.com/markup-carve/carve/issues/8321).

In CC-8290 the JavaScript writer on the readiness baseline drops the image without a diagnostic. The PHP writer reports the quote and code value. C2-W-124 requires the image path. See [carve-js #6642](https://github.com/markup-carve/carve-js/issues/6642).

## Engine gaps for hard breaks after text carets

For [#8287](https://github.com/markup-carve/carve/issues/8287), the pinned Rust writer leaves the caret bare in CC-8192, CC-8193 and CC-8194. The pinned JavaScript and PHP writers pass those three cases. All three pinned writers miss the heading continuation in CC-8195. The pinned PHP writer also escapes the attached caption continuation in CC-8196. C2-W-146 requires the escape because the hard break writes a backslash.

## Engine gaps from the frontmatter ruling of 17 December 2026

[Carve #7369](https://github.com/markup-carve/carve/issues/7369) adds the frontmatter template under `roundtrip` (C2-H-226, C2-H-227). The pinned JavaScript, PHP and Rust engines predate this carrier. CC-8180 to CC-8191 cover rendering, importing and rejection, with ordinary rendering as a control.

[Carve #8286](https://github.com/markup-carve/carve/issues/8286) extends the same JavaScript, PHP and Rust carrier gap to CC-8197 through CC-8202. These cases cover literal carriage returns that change a value, invalidate the carrier or split a block. CC-8203 and CC-8204 cover the same HTML normalization in a link destination.

## Freeze candidate history

**Freeze candidate 18.** The 21 November ruling on typed metadata blocks after line 1 (#6324) reopens the 0.2.0 syntax and tree contract before the tag. C2-B-231 to C2-B-233, C2-A-218 and C2-W-152 state the added rules; the conformance rows CC-1581 to CC-1613 pin the cases. The JavaScript prototype is held while the engines port the final contract.

**Freeze candidate 17.** The candidate is the text of `spec/0.2/` on the branch `next2` of `markup-carve/carve`. It is not released and carries no tag. A frozen text changes only by a ruling recorded with its reason; a ruling on a frozen clause makes a new revision of the candidate, and a round of such rulings a new candidate.

Freeze candidate 17 content commit: `f22c19b9f`, the maintainer rulings of 19 November 2026, 12:00 (#6114), with the tabs `mode` ruling of 12:10 (`821d5d274`, #6113). This status-only commit follows it. Freeze candidate 16 content commit: `9f9aff4c7`, the option rulings of 19 November 2026 (`softBreak`, `allowLosses`, `maxLosses`, `codeBlockRenderer`, `positionOf`; #6091) and the clause case fixes CC-1223 (#6082) and CC-1227 (#6088), with the release names of #6086. Freeze candidate 15 content commit: `4304a0c97`, the rulings D1 to D8 of 18 November 2026 (#6074, #6070). Freeze candidate 14 content commit: `f2be82f57`. Freeze candidate 13 content commit: `786e2821c`.

Freeze candidate 12 commit: `7c9de4372`. The older `eda35624` commit is freeze candidate 10.

Freeze candidate 9 commit: `3e7b31e10cefa19e887a02b32b75631a048e6ea9` (`3e7b31e1`).

Freeze candidate 1, revision 2: `3aba61c624bda75049c7055962bf1a6b9120a3a4` (`3aba61c6`), the rulings on O6, O7 and O8. The commit after it writes only this line.

Freeze candidate 2: `6a6596a602e30811a85083145f583d2e7acf90af` (`6a6596a6`), the fix round of the second review (F1 to F12) and of the corpus run of the reference engine. The commit after it writes only this line.

Freeze candidate 2, revision 1: `679dec006fa778dd53f8e6620524040b04d0b5a1` (`679dec00`), the ruling on O11. The commit after it writes only this line.

Freeze candidate 3: `edebb05e78cd42e5b546045804e1bc3ca3535c39` (`edebb05e`), the fix round of the third review (F1 to F40). The commit after it writes only this line.

Freeze candidate 4: `20444577c5c4d9eadc29131c4e4258b9d248204b` (`20444577`), the fix round of the fourth review (F1 to F36), its list of rules that could go, and the readings the PHP and Rust engines met at stage 8. The commit after it writes only this line.

Freeze candidate 5: `a835c9e636bcc0e4ada8961a9ad262ecc17931a7` (`a835c9e6`), the fix round of the fifth review (F1 to F42), its list of rules that could go with the lower-confidence list, and the open readings of the `carve-js` candidate 2 and PHP stage 9 gap lists. The commit after it writes only this line.

Freeze candidate 5, revision 1: `7db33836185126d9e8457e84464ca38fdb1aec3c` (`7db33836`), the two rulings of 17 November 2026: vertical alignment of table cells as in 0.1 (C2-B-182, C2-B-211, C2-B-213; O13 is settled by it), and a header mark glued to a letter, a digit or `=` is cell text (C2-B-171). The commit after it writes only this line.

Freeze candidate 6: `e647035615526e037764b0b043b5093e8a431182` (`e6470356`), the ruling of 17 November 2026 that restores seventeen 0.1 behaviors that candidate 5 had changed without a decision (P1 to P3, P5 to P8, Q1 to Q7, Q10a, Q10b, A3 and A6; UPGRADING, "0.1 behaviors restored, 17 November 2026"), each in one commit, and the fixes of a read of the whole round. The commit after it writes only this line.

Freeze candidate 7: `7af9ba6bb3554b496d439600ab05113a776ef500` (`7af9ba6b`), the rulings of 17 November 2026 on the remaining points: the 0.1 differences that stay, each recorded in the upgrade map (UPGRADING, "Differences to 0.1 that stay"); the open points O14 to O21, H1 to H4, V1, V2, V6 and V10 decided as recommended, and the extension mechanism labeled provisional (UPGRADING, "Rulings of 17 November 2026, open points"); the new tenth document `tooling.md`; and the ruling of 12:30 on three further audits, which restores thirteen 0.1 behaviors, keeps and records further 0.2 behaviors and corrects rows and sentences of the guide (UPGRADING, "Rulings of 17 November 2026, 12:30"); each point in one commit, and the fixes of a read of the whole round.

Freeze candidate 8: `69f260332101ea1e08108d5e57041bfcc548c366` (`69f26033`), the four rulings of 17 November 2026 on the open points of candidate 6 (UPGRADING, "Rulings of 17 November 2026 on the open points of candidate 6"); the gaps the engine lane logged; the reduction of 17 November 2026, which deletes 27 clauses whose rule other clauses state or give and changes no expected result; the ruling of 13:55 on the open points of candidate 7 (UPGRADING, "Rulings of 17 November 2026, 13:55"); the seven defects of an independent read of candidate 7; the cases of a coverage audit; and the fixes of a read of the whole round; each point in one commit. The commit after it writes only this line.

Freeze candidate 9: at `3e7b31e1`, the last fix round: the eight defects of a second independent read of candidate 8 (CR8-01 to CR8-08); what writing the clause cases showed, with one rule for where an entry's range starts (C2-W-138), a trigger for every active row of the code catalog taken from the 0.1 lint source, the comparison of layout facts (C2-L-059) and the open points of the conformance lane decided as recommended or parked; the gaps of the engine lane (G-G1 to G-G8); and the fixes of a read of the whole round; each point in one commit.

Freeze candidate 10: the ten maintainer rulings, twenty findings of the third independent read, seven further catalog defects, the engine lane examples and gaps, and the final stranger read. G-H5 remains parked in the maintainer notes outside this branch. The extension mechanism remains provisional. The complete point and case inventory is in the maintainer ledger and report outside this branch.

Freeze candidate 11: the nineteen findings of the fourth independent read, restored conditional diagnostic advice, and the 0.1 decisions on semantic key case and nested braced boundaries. The clause, rule, exception and example counts in the table remain unchanged. Clause cases rose from 1,016 to 1,048; upgrade source rows rose from 268 to 269. The positive tree, imported tree, refused tree and layout counts remain 604, 64, 79 and 19. The maintainer ledger and report outside this branch record each point and its case.

Freeze candidate 12: the parsed-document lint trigger rule, the eighteen points of the fifth independent read and the corrections found by the final read. The clause and example counts remain 1,154 and 654. Clause cases rose from 1,048 to 1,071. Positive trees, imported trees, refused trees, layout sidecars and upgrade source rows remain 604, 64, 79, 19 and 269. Rule and exception totals in the table await the recount described below. The maintainer ledger and report outside this branch record each point and its case.

Freeze candidate 13: the scope restorations and 18 findings of the sixth independent read. The clause and example counts remain 1,154 and 654. Clause cases rose from 1,071 to 1,100. Positive trees, imported trees, refused trees, layout sidecars and upgrade source rows remain 604, 64, 79, 19 and 269. The rule and exception totals in the table still await a full recount. The maintainer ledger and report outside this branch record the cases and result changes.

Freeze candidate 14: the measured corrections to `includes-38`, CC-1048 and CC-1142; the recorded reference and delimited cell readings that preserve 0.1; the four catalog text findings and twenty measured engine differences; and cases for two false authored-file lint reports. Clauses and examples remain 1,155 and 656 at the starting head; clause cases rise from 1,100 to 1,129, and the catalog and upgrade source rows remain 177 and 269. Positive trees, imported trees, refused trees and layout sidecars remain 606, 64, 79 and 19. The 328-example measurement corrected one expected tree, but status remains 325 verified and 331 unverified under the document conventions. Three active diagnostic rows still need corpus host-failure inputs; the external report names them. The rule and exception totals still await a full recount.

After candidate 14: the five findings of the seventh read. `data/line-shapes.json` gains the `region_marker` shape, which `comment_only` excludes, so a table-driven scanner ends a paragraph at a region marker as C2-B-137 says; C2-B-137 adds that a malformed marker leaves a comment-only line. The catalog fixes the text of every placeholder the seventh read found open: `colon-fence-length-mismatch` names the innermost container kind and its outcome in three variants (a short run that closes an enclosing container was described as opening a div), `table-span-marker-blocked` (four causes of C2-B-172) and `include-option-invalid` (four problems) have one variant per cause, and `block-opener-without-blank-line` names the opener as `${opener}` in place of the literal `(kind)`. Clause cases rose from 1,129 to 1,131.

After the clause-by-clause read of candidate 14: all fifteen findings were reconciled at the current `next2` head across block and inline shapes, source layout, HTML import losses, include ranges, writer diagnostics, tooling and the upgrade guide. Glued marker attributes, tab endings, required content and fence metadata now agree between clauses and data; the fallback and layout tables follow their clauses; two supplied-tree HTML losses are explicit. The import element references and current-engine status were corrected without changing behavior. Clause cases rose from 1,131 to 1,149, with eighteen new cases, including render, parse, layout, import and CLI calls. Existing examples, trees and conformance outputs remain unchanged except for five `why` quotes updated word for word with their clauses.

Freeze candidate 15: the rulings D1 to D8 of 18 November 2026. D1 and D2 take back the 17 November restores R22, R12 and R35: the first ordered marker fixes the list style, and a line comment takes every closer on its line, also directly after the opener of a bracket or braced form (U-397 to U-407). D3 to D7 add the extension render mode with a build-time renderer channel, the provisional document transform, the `:wiki[...]` and `:cite[...]` source forms with no new delimiter, the tabs contract with `selected` and static output, and the `imgFence` URL exception (U-408 to U-419). D8 sets the freeze boundaries above. The engine gaps these rulings open are listed under "Engine gaps from the 18 November rulings".

After the upgrade replay round: the 9,733-source comparison identified 21 unmapped cause groups, with 70 affected sources. The shortest source of each group was rerun against the pinned 0.1 and 0.2 JavaScript engines. Four groups have verified preserving spellings on their shortest inputs, one needs no change because the tool compares attribute names without case, and sixteen require a source-range report; U-375 through U-395 record the causes and U-396 the empty unclosed math run, bringing source rows from 269 to 291. The other replay sources were not retained in the input bundle, so no group-wide preservation claim is made. U-396 reports empty unclosed math runs that U-258 cannot rewrite, an unmapped mismatch has an explicit blocking status, and the one-time input contract excludes native 0.2 source. The trusted extension renderer host helpers now have the shape and indentation behavior of the pinned engine.

Freeze candidate 16 content: the parity ruling of 19 November 2026, which brings four host features of the 0.1 engines into the 0.2 options and calls. `softBreak` (C2-H-203) writes a soft break as a line break, one space or `<br>`, the 0.1 soft break mode of the PHP engine; C2-H-045 and C2-H-065 refer to it. `allowLosses` (C2-H-204) and `maxLosses` (C2-H-205) are the loss allow list and the cap on retained losses of 0.1, read by the render and the HTML importer; `--allow-loss` and `--max-render-losses` set them (C2-T-010, C2-T-027, C2-T-029), and C2-A-174 names them. `codeBlockRenderer` (C2-H-206, C2-H-207) is the host function that writes code blocks, as the reference engine offers it. `positionOf` (C2-T-041) counts a line and a column exactly as C2-T-019 does. The options grow from 20 to 24, the option schema gains the type `count`, `--soft-break` joins the render flags, and the corpus gains the case kind `position` and the harness spelling of `codeBlockRenderer` (`conformance/README.md`). Clause cases rose from 1,177 to 1,244 (CC-1235 to CC-1301); source upgrade rows rose from 314 to 317 (U-420 to U-422). The gaps these additions open are listed under "Engine gaps from the parity ruling of 19 November".

Freeze candidate 17 content: the maintainer rulings of 19 November 2026, 12:00. `lint` reads `headingIds`, so `broken-fragment-link` checks against the ids that value generates, and `--heading-ids` joins the lint flags (C2-T-042, #6104). A line block outside the profile degrades to one paragraph, its lines joined by one space (C2-H-165, #6106). A task item's `aria-label` reads the children of the tree, not their degraded forms (C2-H-032, #6107). The library gains `diffTree`, `applyPatch`, `sourceFingerprint` and `treeFingerprint` with `CarvePatchError` under `ast-json-invalid` (C2-T-043 to C2-T-046), and `encodeTree` writes the JSON Canonicalization Scheme, so a tree fingerprint agrees across engines (C2-A-217, #6099). The transliteration of the `ascii` heading id values is a table of `data/heading-slug.json` that every engine uses (C2-H-147). C2-X-053 to C2-X-055 state the observable result of the transform checks and let a document transform edit core nodes. The standard extensions of the 0.1 catalog get their ruled points (C2-X-061 to C2-X-069), with `:wiki[Page|Display]` in C2-X-057 and several `:cite` keys in C2-X-058. A diagnostic entry may carry the include chain `includedBy` (C2-T-020, C2-N-063), the file resolver takes `allowAbsolute`, on by default (C2-N-012), and an import option that changes the tree, `labels` first, is an option of the importer (C2-M-100, C2-M-101, #6100). Clause cases rose from 1,252 to 1,290 (CC-1310 to CC-1347), with the case kinds `diff`, `patch` and `fingerprint`; source upgrade rows rose from 317 to 320 (U-423 to U-425). The gaps these rulings open are listed under "Engine gaps from the rulings of 19 November, 12:00".

After candidate 17, the spec batch of 19 November: a fallback that is the claimed core node holds it without its attributes (C2-X-024, #6096); only the ids a tabs group writes in its mode move it (C2-X-048, #6112); the commands and flags carried from 0.1, `flatten`, `lint --fix` and `fix`, `--strict`, `lint --ignore` and `--output`, with the categories `include-unresolved` and `flatten-changed` and a `fix` column in the catalog (C2-T-047 to C2-T-053, #6097); a source duplicate id fails no document transform (C2-X-055); `djot-plus-bullet` reads the line after its container prefixes; and the corrected ranges of CC-813, CC-891 (#6068) and CC-1271 (#6095). U-393 reports a line comment in a frame (#6110), U-426 a comment directly after an opener, U-427 and U-428 the class-form tabs and a non-tab block in a group (#6102), and U-429 the case-only reference respelling of `upgrade --migrate`. Tooling clauses rose from 46 to 53, clause cases from 1,290 to 1,313 (CC-1348 to CC-1370), and source upgrade rows from 320 to 324. The points it could not decide are O25.

The upgrade replay of 19 November adds U-430, a delimiter that 0.2 pairs across a braced opener or an attribute block and 0.1 kept as text, and U-431, a hyphen run that C2-I-111 splits into other dashes than 0.1 (#6164). Source upgrade rows rose from 324 to 326. The second replay pass adds U-432, a line comment that 0.1 ended at a closer or read after an opener, written as a braced comment, and U-433, a blank line above a comment line that ended a 0.1 block; source upgrade rows rose from 326 to 328. The third replay pass adds U-434, one space between a bullet and a task box; U-435, a block moved out of a description to the column of its list; U-436, a line indented to the item column that 0.1 read into the item; and U-437, a blank line between item text and a paragraph 0.1 started outside the item. Source upgrade rows rose from 328 to 332. The fourth replay pass adds U-438 for a nested ordered list beginning above 1 after open item text; source upgrade rows rose to 333. The replay of 23 November adds U-439, which reports an unclosed run whose 0.1 value no 0.2 span spells, and U-440, which removes an empty literal-text run that 0.1 wrote as nothing; source upgrade rows rose to 335. The arrow replay of 13 December adds U-450, the characters 0.1 wrote for a run of `<`, `>`, `-` and `=` that 0.2 reads differently since the arrow ruling (#8096, #8198); only the carve-js `upgrade` tool writes it.

The ruling of 21 November on `headingShift` (#6325) makes the heading shift a core render option and removes the `headingLevelShift()` extension from 0.2. C2-H-208 adds a count from 0 to 5 to every heading level of the render view before the first document transform; a level above 6 is written by C2-H-021 and reported once with `heading-shift-above-6`; the degraded mark counts the shifted level; under `roundtrip` the new carrier `data-carve-source-level` holds the level before the shift and the importer reads it (C2-H-114, C2-H-186). C2-H-209 lets the Markdown export read the option, clamped to 6 with the same code, while the plain-text and ANSI exports refuse it (C2-T-003). The options grow from 25 to 26, the reserved names from 18 to 19, `--heading-shift` joins the render flags (C2-T-010), the option schema gains the stage `export-markdown` and the field `maximum`, and the corpus gains the case kind `export`. html.md clauses rose from 199 to 201, clause cases from 1,447 to 1,484 (CC-1505 to CC-1541); Rules and Exceptions wait for a recount.

## Documents

`npm run spec2:status` prints the counts of each document: Clauses, Rules, Exceptions, Labeled and Examples. They are not kept here, because every change of a chapter moves them and parallel changes would conflict. Clauses are the paragraphs that start with a clause id, with or without the word "Exception", as each chapter counts them at its end. *Labeled* is the number of those that start with "Exception". Rules and Exceptions follow one mechanical rubric for all documents: a rule is a sentence of a clause, split after a semicolon and after an end mark or colon before a capital, a digit or a code span; an exception is a rule of a labeled clause or a rule that names a carve-out (except, unless, other than, but not, otherwise, whatever, only when, only if, instead of, may). Examples are the lines that start an example.

The recount of #7395 replaces the hand readings of candidates 1 to 18, so its Rules and Exceptions are not comparable with theirs: on `tooling.md` at candidate 8 the script reads 98 rules and 7 exceptions, where the hand recount read 105 and 7. The paragraph below records how the hand-read columns moved before the recount.

In candidates 4 and 5 the columns Rules and Exceptions are the counts of the candidate before moved by the change of each commit of the round, not a recount. Revision 1 of candidate 5 adds no clause and does not move these two columns. Candidate 6 adds one clause, C2-B-230, and amends others; it does not move these two columns either, so they wait for a recount. Candidate 7 adds C2-H-201 and the forty clauses of `tooling.md`; its row of Rules and Exceptions is the count of that document's author, not a rubric reading, and the other rows do not move. The reduction of 17 November 2026 deletes clauses whose rule other clauses state or give; it moves the columns Clauses and Labeled, not Rules and Exceptions, since the rules stay. Candidate 8 recounts the row of `tooling.md`: one rule per sentence of its clauses and one exception per carve-out (C2-T-002, C2-T-009, C2-T-010, C2-T-016, C2-T-031, C2-T-032, C2-T-038), which corrects the author's count of candidate 7. Candidate 9 adds C2-W-138 and C2-L-059 and amends other clauses; it moves the column Clauses, and Rules and Exceptions wait for a recount.

Retired clause ids, deleted in candidate 4 because a general rule gives the same result, are not reused: C2-B-006, C2-B-023, C2-B-047, C2-B-056, C2-B-134, C2-B-139, C2-B-142, C2-B-143, C2-B-177, C2-I-027, C2-I-037, C2-I-038, C2-I-044, C2-I-054 and C2-I-065. Deleted in candidate 5 for the same reason: C2-A-076, C2-A-127, C2-A-137, C2-A-147, C2-A-163, C2-A-164, C2-A-166, C2-A-169, C2-B-086, C2-H-028, C2-H-059, C2-H-084, C2-H-097, C2-H-118, C2-H-135, C2-W-019, C2-W-042, C2-W-043, C2-W-054, C2-W-072, C2-W-121 and C2-W-132. Deleted in the reduction of 17 November 2026, because other clauses state or give the same rule: C2-A-020, C2-A-055, C2-A-057, C2-A-075, C2-A-087, C2-A-126, C2-A-185, C2-B-002, C2-B-063, C2-B-064, C2-B-094, C2-B-099, C2-B-103, C2-B-114, C2-B-129, C2-B-144, C2-B-150, C2-H-023, C2-I-022, C2-I-041, C2-I-045, C2-L-001, C2-L-002, C2-L-043, C2-L-044, C2-M-073 and C2-W-126. Each chapter names them at its end.

`UPGRADING.md` is a non-normative guide with its upgrade map.

## Data files

- `data/`: 35 JSON files that the documents cite, among them the tree schema (`ast-schema.json`), the layout schema (`layout-schema.json`), the option table (`options.json`), the code catalog (`lint-rules.json`), the limits (`limits.json`), the import table (`import-html.json`), the command line table (`cli.json`) and the upgrade map (`upgrade-map.json`); `data/schemas/` holds the schema of each table; `data/README.md` lists them. Where a data row and its clause disagree, the clause wins.
- `trees/`: the fixtures of the tree gate (`trees/README.md`).
- `conformance/`: the corpus every engine reads (`conformance/README.md`).

## Gates

- `npm run spec2:data`: every data file against its schema and its clauses, the documents against each other (clause ids cited anywhere, example numbers, count tables and count sentences, codes against the catalog, the option table), and the two gates below.
- `npm run spec2:unicode`: the Unicode category ranges against UnicodeData.txt of the pinned version 18.0.0.
- The tree gate (`ast.md`, `scripts/spec2-trees.mjs`): 606 positive trees with positions, 64 imported trees, 79 refused trees, the equal pair of blocks Examples 267 and 268, and 19 layout sidecars, five of them refused by a reader check of C2-L-058; every node type and field of the schema occurs, and every positive and imported tree passes the reader checks of `scripts/lib/spec2-reader.mjs`.
- The corpus (`scripts/spec2-conformance.mjs`): 656 examples (325 verified) and 79 refused trees generated from the documents and the fixtures, so the gate fails when they are stale; an example's expected codes come only from its `Reported:` line; 1,129 clause cases, each with the deciding clause or catalog trigger quoted and checked; 821 of them name their call: 434 lint, 94 parse, 84 cli, 53 write, 55 render, 37 layout, 20 tree, 20 import, 19 format, 5 migrate. Their options, diagnostics with positions, refusals, sidecars and command lines are checked against the data tables (`conformance/README.md`), and 25 of the refused trees name the node a reader check refuses them at. The examples are the gate of `html.md` and `writer.md` as well: each of their examples is a case an engine runs.

The gates check the text against itself. No engine runs in them; an engine runs the corpus in its own repository.

## Engine readiness, 20 November 2026

Measured at 08:44 UTC with `npm --prefix scripts run readiness:next2 -- --write-baseline` on the engine `next2` heads below. Each cell is passing cases over total cases; none failed or was unsupported. The 94 extension cases now count toward the readiness gate and its baseline.

| Engine | Commit | Clause cases | Examples | Trees | Extensions |
|---|---|---:|---:|---:|---:|
| carve-js | `1acf5564d672bf8525ed804c268d1027fdcd77fe` | 1347/1347 | 657/657 | 705/705 | 94/94 |
| carve-php | `9766b86759c2756ff22fff28ff792728c9ae1c1c` | 1347/1347 | 657/657 | 705/705 | 94/94 |
| carve-rs | `19f0453d02b7826bb6acd909ef14285ce76db8f2` | 1347/1347 | 657/657 | 705/705 | 94/94 |

## What is frozen

- The syntax: `syntax-blocks.md` and `syntax-inline.md`.
- Tree contract 3.0 since 0.2.1 (2.0 in 0.2.0), defined in `ast.md` and its schema.
- HTML rendering and URL policy: `html.md` with `data/url-policy.json`.
- The canonical writer and `carve fmt`: `writer.md`.
- Lint ids, triggers, severities and meanings: `writer.md` with `data/lint-rules.json`.
- The layout sidecar: `source-layout.md` with `data/layout-schema.json`.
- Includes: `includes.md`.
- HTML import: `import-html.md`.
- The extension mechanism, as of 0.2.1: `extensions.md` (registration, matchers, transforms, the node fields and slots, resolution, the render host and the structured renderer output of C2-X-033 to C2-X-087, and the source record). The standard extension catalog stays open: a 0.2.x release may add an extension or a host option to it.
- Tooling, library calls and command line behavior: `tooling.md` with `data/cli.json`; C2-T-063 to C2-T-069 restore typed tree merge and version 2 source patches. The 81 cases in `conformance/merge-source-patch.json` are staged until the engine ports adopt them.

## What is not frozen

Lint message wording may change in a 0.2.x release when its id, severity and meaning stay the same. A lint finding range that contradicts its clause may be corrected in a 0.2.x release. Tooling may add library calls, command options and commands in a 0.2.x release without changing existing behavior. New upgrade-map rows and corrections may be added.

A 0.2.x release may change the canonical form `carve fmt` writes, when the new output reads back to the same tree and the change is listed in `UPGRADING.md`. A 0.2.x release may add lint ids, each off by default or at warning severity, and never changes the meaning of an existing id.

The standard extension catalog: a 0.2.x release may add a standard extension or a host option to one, each recorded in `UPGRADING.md`. The extension mechanism is frozen as of 0.2.1 ("What is frozen"); the ruling of 8 December on #7839 replaced the trusted HTML string of C2-X-034 with structured renderer output before the freeze, which settles O12.

## Engine gaps from the 18 November rulings

- D1, C2-B-042 and C2-B-044: the reference engine still makes one list for `v. x` followed by `vi. y`; the first marker fixes alphabetic style, so the second begins a roman list. CC-1207 tests the same rule with `m.` and `mi.`.
- D2, C2-I-023 and C2-I-024: the reference engine still lets a line comment stop before a bracket or braced closer; `^[a %% c] d` must render `<p>^[a</p>`. CC-1208 tests a closer on a later line. It also still reads `%%` directly after `[`, `^[` or `:name[` as a line comment; `[%% c] d` must render `<p>[%% c] d</p>`. Directly after a braced opener it already keeps `%%` as text (CC-1216). The engine fails CC-145 to CC-152, CC-316 to CC-320, CC-1208, CC-1217 and CC-1218.

### `carve-js` and `carve-php`

- D1, C2-W-028 with C2-B-038, C2-B-039 and C2-B-049: CC-1215 writes adjacent ordered lists of different styles without the required separation. The changed `syntax-blocks-284` tree fixture also expects the `v.` and `vi.` markers to make separate lists under C2-B-042 and C2-B-044.
- D2, C2-I-023 and C2-I-024: the changed `syntax-inline-128` and `syntax-inline-18` tree fixtures expect a line comment to take the bracket closer and the rest of its line.
- D3, C2-X-052 and C2-X-043: CC-1219 and CC-1234 require the registered build-time tabs renderer in static mode.
- D4, C2-X-053 and C2-X-055: CC-1221, CC-1229 and CC-1230 require the ordered document transforms and transformed-view id checks.
- D5, C2-X-057 and C2-X-058: CC-1222 and CC-1223 require the registered `wiki` and `cite` inline matchers.
- D6, C2-X-056 and C2-X-043: CC-1231 and CC-1232 require the first marked tab to be selected.
- D7, C2-X-059 and C2-X-060: CC-1225 to CC-1228 require the `imgFence` matchers, trusted sanitizer and narrow URL-policy exception.

### `carve-rs`

- D1, C2-W-028 with C2-B-038, C2-B-039 and C2-B-049: CC-1213 and CC-1215 need ordered-list style separation in the writer. The changed `syntax-blocks-284` tree fixture also expects the `v.` and `vi.` markers to make separate lists under C2-B-042 and C2-B-044.
- D2, C2-I-023 and C2-I-024: the changed `syntax-inline-128` and `syntax-inline-18` tree fixtures expect a line comment to take the bracket closer and the rest of its line.
- D3, C2-X-052 and C2-X-043: CC-1219, CC-1220 and CC-1234 require both renderer channels and the static tabs output.
- D4, C2-X-053 and C2-X-055: CC-1221, CC-1229 and CC-1230 require the ordered document transforms and transformed-view id checks.
- D5, C2-X-057 and C2-X-058: CC-1222 and CC-1223 require the registered `wiki` and `cite` inline matchers.
- D6, C2-X-056 and C2-X-043: CC-1224 and CC-1231 to CC-1233 require quoted tab titles and the first marked tab selection rule.
- D7, C2-X-059 and C2-X-060: CC-1225 to CC-1228 require the `imgFence` matchers, trusted sanitizer and narrow URL-policy exception.

## What the reviews covered

- The first review's findings F1 to F20 were fixed before the commit the second review read, and the second review found those fixes held in the cases it checked. Its scope is not recorded here.
- The second review read `includes.md` and `import-html.md` clause by clause with the AST, block, HTML, writer and layout clauses they depend on, and the corpus README and schema, and ran the 33 include examples and the 16 then unverified import examples against `carve-js` `next2` `9e978d1f`. Its twelve findings are settled in candidate 2.
- The corpus run of `carve-js` `next2` `0266e137` ran every entry of the corpus. At candidate 2 every render, write and lint example matches; of the include examples all but Examples 34 and 36 match, and of the import examples all but 44 and 48, which hold rulings of this round the engine does not follow yet. Include Example 37, added in revision 1 of candidate 2 with the ruling on O11, holds a ruling the engine does not follow yet: it puts every selected record in the body and writes no foot.
- The third review read commit `6a6596a6`, the nine documents and the upgrade map, with `carve-js` `next2` `0266e137` and found 40 findings (eight high). In candidate 3, 30 are fixed, eight are decided (F3, F13, F15, F22, F23, F25, F33 and F36, each one commit for the maintainer to confirm), and F8 and F9 are parked as O13 and O14, with their non-normative parts (upgrade rows, the term of C2-H-069) done. Every new or changed example, every new upgrade row and the twelve `Reported:` lines of `html.md` were run against `carve-js` `next2` `2b8b95c1` and, where marked generated, against the 0.1 engine; of the corpus render, write and include examples the engine differs only on the rulings of this round (inline Example 123, HTML Examples 57, 58, 59 and 64, writer Examples 13 and 15, include Example 38) and on include Examples 34, 36 and 37.

- The fourth review read commit `edebb05e`, with `source-layout.md`, `extensions.md` and the data tables in full, against `carve-js` `next2` `2b8b95c1`, and found 36 findings (one high, 14 medium) and 15 rules that could go. In candidate 4, 22 are fixed, 13 are decided (F1, F4, F10, F11, F12, F13, F14, F15, F22, F23, F27, F28 and F34, each one commit for the maintainer to confirm, F1 in two), F30 is parked as O15, and none is refuted. All 15 rules that could go are deleted or shortened, each in its own commit, after each item's input gave the stated result in `carve-js` `next2` `8368515b` and the examples of its section were read against the general rule; no example changed. Of the readings the PHP and Rust engines met at stage 8, the span-mark position was already settled in candidate 3, a paragraph of breaks alone is settled as 0.1 writes it (html Example 67), and the delimiter at the inline cap is parked as O16. Every new example was run against `carve-js` and, where marked generated, against the 0.1 engine.
- The fifth review read commit `20444577`: the fix round of candidate 4, `includes.md` and `import-html.md` in full with runs of the `carve-js` `next2` `9f88086e` importer and 0.2 engine, and a pass over three further chapters; it found 42 findings (two high, 20 medium) and 27 rules that could go, with a list of lower confidence. In candidate 5, 26 are fixed, 2 are settled by deleting the clause, 10 are decided (each one commit for the maintainer to confirm, F36 in part), F4, F31 and F34 are parked as O17 to O19, and F42 is refuted. Of the rules that could go, 25 are deleted or shortened, 1 is half deleted and 1 is kept; of the lower list, 10 are deleted and 2 kept. Each deletion was tried against inputs at the seams (list item, quote, table cell, footnote, end of input) in `carve-js` `next2` `ee68ffaa` first. The tree gate now runs the reader checks on every positive and imported tree. Of the `carve-js` candidate 2 and PHP stage 9 gap lists, one data row is fixed, one reading is decided (HTML Example 70) and two are parked as O20 and O21. A separate read of the whole diff of the round found six sentences the round left false and one undecided input (C2-M-040), fixed or decided before this commit.

- The restore round of candidate 6 took each of the seventeen behaviors from the 0.1 text and the 0.1 engine (`carve-js` `next2` `d3dd135d`, `dist/cli.js`) on the audit input and at least five variations at the seams (quote, list item, table cell, attributes, limits), and changed every place in the nine documents, the data tables and the upgrade map that stated the old rule. Where a restore met a recorded decision it was done narrowly and the point was left for the maintainer. The 17 new examples and the 115 new clause cases hold the 0.1 output; the 0.2 engine of `carve-js` follows none of the restores yet, so the examples are unverified. A separate read of the whole diff found twelve points: nine are fixed, three did not hold.

- The round of candidate 7 took each 0.1 behavior from the audit report and the 0.1 test or fixture it names, ran every input through the 0.1 engine and the 0.2 engine of `carve-js` `next2` `26901e16` at the seams (quote, list item, table cell, footnote body), and checked every rewrite row of the round: the 0.2 HTML of its `to` equals the 0.1 HTML of its `from`. Where the 0.2 engine does not follow a ruling of the round yet, the clause decides and the example or case is unverified. A separate read of the whole diff of the round, in three parts, found twenty-nine points that held; twenty-two are fixed, and seven are left as recorded choices (O23), as engine work or as written.

- The round of candidate 8 took each ruling into every place of the ten documents, the data tables and the upgrade map that stated the old rule; checked each new or changed case against the 0.1 engine or `carve-js` `next2` `8368515b` (`carve2`) where the behavior has a 0.1 or engine reading; compared the corpus and the fixtures before and after each reduction commit, with no difference; and ended with an independent read of the whole diff since `0a845880`, whose nine findings are fixed or parked.

- The round of candidate 9 took the trigger of each catalog row kept from 0.1 from the 0.1 lint source (`carve-js` `main` `dbde2f0`) and its tests, run on probe inputs through that source, and compared it with the 0.2 engine (`carve-js` `next2` `ace7950b`); every new or changed case ran against that 0.2 engine, which differs on the lint rows and on several new clauses, as engine work. A separate read of the whole diff since `6bdc5a26` found fifteen points; fourteen are fixed and one is refuted.

What stays unverified: the 328 unverified examples (written by hand from the clauses, among them every include example by the conventions of `includes.md`), the rows of the data tables beyond what `spec2:data` checks and the fourth review read, `ast-schema.json`, `node-slots.json`, `unicode-categories.json` and the element rows of `import-html.json` row by row, the standard extensions beyond their contact with the mechanism, and the PHP and Rust engines, which ran in none of the five reviews. The reader checks added in candidates 3 to 5 run in the tree gate (`scripts/lib/spec2-reader.mjs`) and in no engine yet beyond those `carve-js` already had.

## Known open points

- **O9.** The layout sidecar has no gate of its own beyond `trees/layouts.json`. A candidate: for every corpus document, writing the tree with its sidecar gives the formatter's output, and writing it without gives a source that parses to an equal tree.
- **O10.** Annotation ranges (C2-A-204) are anchored for an unchanged tree only; how their paths follow an edit is not part of 0.2.0.
- **O12 resolved.** The renderer output is structured and checked by the host (C2-X-034, C2-X-083 to C2-X-086, ruling of 8 December on #7839). The slots of a supplied node are walked in declaration order (C2-X-020), and the annotation ids are checked when the range sidecar is supplied (C2-A-203, C2-T-005, CC-1447 to CC-1449).
- **O22.** Points the restore round of candidate 6 left for a ruling, each restored as narrowly as the ruling required: header rows inside a body take `scope="row"` (U-271, against T-053 and C2-A-092), and a pipe table with `body-rows` keeps its 0.2 head (C2-B-178, U-058); inside a code span a backslash and a trailing space stay (the ruling of 16 November, C2-I-002); and the writer half of F33 (C2-W-098) now writes a row attribute value with a pipe in quotes, which the maintainer should confirm.
- **O24.** The editor adapters of the importer are the import option `adapter` (C2-M-102 to C2-M-110 and C2-M-122 to C2-M-124, rows `adapters` of `data/import-html.json`, rulings of 20 November on #6235 and of 24 December on #8617): `word` and `google-docs` run the note pass and the page pass, the other values change nothing, as in 0.1. `allowAbsolute` (C2-N-012) has no clause case: the corpus resolver serves names, not paths.
- **O25 resolved.** The 19 November rulings classify a caret line by shape before its host test (C2-B-146), write authored tabs wrapper attributes and give code groups their own id scheme (C2-X-047, C2-X-048), render every entry of a claimed references directive (C2-X-058), carry the three export targets with engine-defined output and loss codes (C2-T-003, C2-W-106), and merge renderer-generated style through the host helper (C2-X-033). See #6121 to #6125.

The O25 cases on the 19 November `next2` engine heads have no readiness regression. CC-1371 passes all three engines. CC-1372 passes `carve-js` and differs in the `carve-php` and `carve-rs` HTML wrappers. CC-1373 passes `carve-rs`; the `carve.codeGroup` registration used by that case is refused by `carve-js` and `carve-php`.
- **O23.** O15 and O17 have no clause case, since no corpus option registers an extension. The other points of the round of candidate 7 are decided by the ruling of 17 November, 13:55 (UPGRADING, "Rulings of 17 November 2026, 13:55").

## Engine gaps from the parity ruling of 19 November

- `carve-js`: `softBreak`, `allowLosses`, `maxLosses` and `positionOf` are not offered (CC-1235 to CC-1249, CC-1250 to CC-1271, CC-1287 to CC-1301). `codeBlockRenderer` is offered, but a result that is neither text nor nothing throws a `TypeError` where C2-H-207 asks for `CarveOptionError` (CC-1285). The option table of the engine names `codeBlockRenderer` outside `data/options.json`; it is a row there now. The upgrade tool has no entry for U-420 to U-422.
- `carve-php` and `carve-rs`: all four features, on the reference engine's lead.

## Engine gaps from the tabs mode ruling of 19 November

- All three engines, C2-X-043, C2-X-047, C2-X-048 and C2-X-056: the standard tabs renderer takes no host option `mode`, so the `aria` cases CC-1302 to CC-1306, CC-1308 and CC-1309 are unsupported in the readiness runners until an engine offers it. CC-1307 fails: the `css` wrapper drops an authored `role` and `aria-labelledby` of the `carve.tabs` node instead of writing them in place of the generated ones.

## Engine gaps from the ruling of 20 November on the editor adapters

The import option `adapter` (C2-M-102 to C2-M-110, #6235) adds Example 65 of `import-html.md` and the clause cases CC-1419 to CC-1437. No engine at the baseline heads offers it: `carve-js` implements it first, then `carve-php` and `carve-rs`.

## Engine gaps from the rulings of 19 November, 12:00

Measured with the readiness runner on the engine heads of `scripts/next2-readiness-baseline.json`.

- `carve-js`: `lint` refuses `headingIds` (CC-1310, CC-1312, CC-1313); a degraded line block writes one paragraph per line (CC-1315, CC-1316); a task item's `aria-label` reads the degraded children (CC-1317, CC-1318); `encodeTree` keeps construction order, so the tree fingerprint differs (CC-1338); the `ascii` transliteration leaves a Hangul syllable decomposed (CC-1341); the standard extensions of C2-X-061 to C2-X-065 and the `wiki` display text are not registered by name (CC-1342 to CC-1346). `diffTree`, `applyPatch` and `sourceFingerprint` pass (CC-1319 to CC-1337); the calls are exported from the package entry, not from `src/index.ts`. The upgrade tool has no entry for U-423 to U-425.
- `carve-php`: `lint` refuses `headingIds` (CC-1310, CC-1312, CC-1313); `diffTree`, `applyPatch` and the fingerprints are not offered (CC-1319 to CC-1338); the transliteration table (CC-1339 to CC-1341); the standard extensions of C2-X-061 to C2-X-065 and the `wiki` display text (CC-1342 to CC-1346).
- `carve-rs`: `lint` and `carve lint` do not read `headingIds` (CC-1310, CC-1312 to CC-1314); a degraded line block writes one paragraph per line (CC-1315, CC-1316); `diffTree`, `applyPatch` and the fingerprints are not offered (CC-1319 to CC-1338); the transliteration table (CC-1339, CC-1340); the `details` and spoiler fallback and the `wiki` display text (CC-1345, CC-1346); the importer refuses `labels` (CC-1347).

## Engine gaps from the spec batch of 19 November

Measured with the readiness runner on the engine heads of `scripts/next2-readiness-baseline.json`; the command lines of CC-1352 to CC-1366 were also run against `carve-js` `next2` `7589dbc`.

- All three engines, C2-X-024, C2-X-059 and C2-X-061: an attributed fallback that is the claimed code block writes its attributes on the wrapper only (CC-1348, CC-1349). C2-X-048: an authored id that only starts with `tabs-N-` moves no group in `css` mode (CC-1350); CC-1351 needs the `aria` mode.
- `carve-js`: the engine at the baseline head has none of the commands of C2-T-047 to C2-T-053; `next2` `7589dbc` passed CC-1352 to CC-1366 as they stood before #6523 changed CC-1352 and CC-1354, but CC-1359, where it writes the include entries before the category line that C2-T-039 puts first. C2-B-109: a `> %%%` line under a comment block opened in `> >` closes it (CC-1369). The upgrade tool has no entry for U-426 to U-429 and still treats U-393 as no change.
- `carve-php`: the commands and flags of C2-T-047 to C2-T-053 (CC-1352 to CC-1364); `djot-plus-bullet` after a quote marker (CC-1367); the comment closer of C2-B-109 (CC-1369); the `destination-denied` column of CC-1271.
- `carve-rs`: the commands and flags of C2-T-047 to C2-T-053 (CC-1352 to CC-1365); `djot-plus-bullet` after a quote marker (CC-1367).

## Engine gaps from the lint rulings of 20 November

The maintainer rulings on #6191 to #6196: `blockquote-marker-without-space` and `colon-fence-length-mismatch` state their range, `block-opener-overindented` reports the whole opening mark, an include directive is no block opener for `list-item-block-overindented`, a colon run in a quote or item inside a div is not compared with the div, an attribute-shaped paragraph line gets only `block-opener-without-blank-line`, and C2-W-143 says which lines are blank for lint. Clause cases CC-1389 to CC-1399. Measured on the engine `next2` heads of 20 November.

- All three engines: the frontmatter message is reported on the `>` alone (CC-1390); an overindented code fence is reported on its first backtick (CC-1392).
- `carve-js`: the overindented div opener is reported on three colons (CC-1391); an include directive line past an item's content column is reported (CC-1393); a colon run in a quote or item inside a div is compared with the div (CC-1395, CC-1396).
- `carve-php`: CC-1391 and CC-1393 as `carve-js`; the colon run range takes the trailing spaces (CC-1394); an attribute-shaped paragraph line also gets `unattached-block-attribute` (CC-1397); a `>` line in a quote is not blank (CC-1398).
- `carve-rs`: the line range of `blockquote-marker-without-space` is the `>` alone (CC-1389); CC-1395 and CC-1396 as `carve-js`; CC-1397 as `carve-php`; a `>` line in a quote gets the other message of `unattached-block-attribute` (CC-1398).

## Engine gaps from the writer fixes of 20 November

C2-W-145 writes a span count that no mark cell gives with span marks, and C2-W-146 escapes the opening run of a bare mark pair that a pair rule of lint would report (#6269, #6270). Clause cases CC-1450 to CC-1467. Measured on the engine `next2` heads of 20 November.

- All three engines: an imported or supplied span count is written short and reported as `field-unspellable` (CC-1450 to CC-1457); a bare mark pair is written bare, and lint reports the output (CC-1458 to CC-1463). CC-1464 passes.
- All three engines: the `deprecated-bare-*` rules report a pair whose opening mark a combining mark or a zero-width joiner follows (CC-1465 to CC-1467, #6275).

## Engine gaps from the linear link-gap row of 21 November

The `link-gap-before-destination` row of `data/lint-model.json` states a pattern a backtracking engine runs in linear time, and its report reads the destination alone, as the catalog row says (#6297). Clause cases CC-1476 to CC-1479. Measured on the engine heads of `scripts/next2-readiness-baseline.json`.

- `carve-js`: the baseline head passes. The `next2` head (`8f233a3`) runs the old row from its copy of the lint model, so the label `(` of `[a(] ( )` makes a finding (CC-1479) until that copy takes the new row.
- `carve-rs`: a run of `[` in front of one label is reported from its last `[`, not its first (CC-1477, markup-carve/carve-rs#4547).

## Engine gaps from the attribute line between two lists of 21 November

C2-W-005 with C2-B-024: where the second of two adjacent lists that C2-W-028 writes without blank lines carries attribute lines, one blank line stands above them, or they would be lazy lines of the last paragraph of the first list (#6308). Clause cases CC-1480 to CC-1484.

- All three engines write the attribute line directly below the first list (CC-1480 to CC-1484).

## Engine gaps from the linear lint rows of 21 November

The `bare-html-tag`, `empty-reference-definition` and pair rows of `data/lint-model.json` state patterns a backtracking engine runs in linear time, and the pair scan gives the group `backslashes` (#6305). Clause cases CC-1485 to CC-1491. Measured on the engine heads of `scripts/next2-readiness-baseline.json`.

CC-1491 holds 10,000 copies of `x_a_ ` again (#6314); the three engines pass it in linear time since markup-carve/carve-rs#4549 and markup-carve/carve-php#5525 were fixed.

## Engine gaps from the writer budget ruling of 21 November

C2-W-133 gives the writer one repair budget per document, 24,000,000 characters or 1,000 times the document where that is more, summed over all groups; once it is spent, every later group that needs a repair parse is refused, and C2-W-010 calls the limit linear in the document (#6304). Clause cases CC-1492 and CC-1493.

CC-1493 is engine-local (`engineLocal`): its revised expectation is no refusal for a writer that reparses each quote once per C2-W-088 round and escapes every opener of each reported kind in that round. A writer that decides those escapes from tables can use no repair parse (C2-W-089); other repair strategies can spend a different amount of the budget.

- `carve-rs`: the repair limit is per group rather than per document (markup-carve/carve-rs#4538); CC-1492 still checks the shared limit.

## Engine gaps from the writer kind ruling of 22 November

A C2-W-088 repair round now escapes every potential opener of each reported kind in the block, not only the reported openers, and a group whose kind rounds leave a node unread is written again by rounds of the reported openers only (markup-carve/carve-js#5283, option B). The rounds of a block are bounded by the number of kinds, so the writer stays linear on escape-dense text. CC-1492, CC-1566 and CC-1568 moved; CC-1565, CC-1567 and CC-1493 keep their bytes; CC-1631 to CC-1633 are new.

- `carve-js`: the round escapes the reported openers only (markup-carve/carve-js#5334).
- `carve-php`: the round escapes the reported openers only (markup-carve/carve-php#5589).
- `carve-rs`: the round escapes the reported openers only (markup-carve/carve-rs#4579).

## Engine gaps from the trailing-space ruling of 21 November

Spaces and tabs that a writer would leave at the end of a source line in text are insignificant (C2-W-151, C2-W-002, #6319). Clause cases CC-1494 to CC-1504.

- All three engines: CC-1494 to CC-1502 report `structure-unspellable` or `field-unspellable` for the dropped spaces and tabs; each engine stops reporting them.

## Engine gaps from the headingShift ruling of 21 November

`headingShift` is a core render option (C2-H-208, C2-H-209, #6325). Clause cases CC-1505 to CC-1541.

- No clause case pins `headingNumbers` after the shift; C2-H-208 states that every transform sees the shifted levels.

## Engine gaps from the pinned lint cases of 21 November

The `definition-term-block-folded` row of `data/lint-model.json` reports the quote mark or list marker alone, as its catalog row states, and the `github-alert-marker` row skips a line whose first `>` is glued to a character other than the `[` of the alert mark (C2-B-031, #6333). Clause cases CC-1542 to CC-1549. Measured on the engine `next2` heads of 21 November: carve-js `1c2f784`, carve-php `d1d573c`, carve-rs `5620cee`.

- `carve-js`: CC-1543, CC-1544, CC-1548 and CC-1549 pass once it pins these rows; its rules read them from the data.
- `carve-php`: CC-1542 (`bare-html-tag` on `<x]>`), CC-1544 (only the `1` of `12.`), CC-1546 and CC-1547 (`caption-looking-paragraph` on term text).
- `carve-rs`: CC-1542, CC-1546, CC-1547 and CC-1549 (`github-alert-marker` behind `>[x]:`).

## Engine gaps from the lint row fixes of 21 November (second round)

The `github-alert-marker` row skips a line whose first `>` is glued to a `[!` that opens no alert tag (#6338), `delimited-table-wide-row` takes its width from the first record of the table behind empty groups, read with the new `field` of `find` (C2-W-150, #6337), and `blockquote-marker-without-space` reports a `>` followed by a tab and text (C2-B-031, #6344). Clause cases CC-1550 to CC-1556.

- `carve-js`: CC-1550, CC-1555 and CC-1556 pass once it pins these rows; CC-1552 to CC-1554 also need `field` of `find` in `lint/generate-data-tables.ts`.
- `carve-php` and `carve-rs`: data mode follows the pin once their interpreters read `field` of `find`; hand-written rules need the same three readings.

## Engine gaps from typed metadata blocks, 21 November

All three engines now read later typed blocks with their keys, tree positions, lint, includes, `flatten` and the writer (carve-js#5365, carve-php#5614, carve-rs#4595). Measured on 23 November with the readiness runner on the `next2` heads `f33d83eb` (carve-js), `d365a9e7` (carve-php) and `b1ca55c3` (carve-rs), and with a fuzz round of 3,600 generated documents. CC-1663 now passes in all three engines. The C2-W-155 cases CC-1674 to CC-1698 are listed in the sections of the 23 November rulings below. Still open:

- `carve-js`: `unclosed-frontmatter` carries the 0.1 message instead of the template of `data/lint-rules.json` (CC-613, CC-1601; carve-js#5409).
- `carve-php`: a column-0 typed opener after a description list or a footnote and a blank line stays text (C2-B-232, #6429).
- `carve-rs`: the same after a description list (#6429); a comment-only line between the blank line and the opener keeps the block from opening (C2-B-137, carve-rs#4612); `flatten` writes the leading frontmatter of an included file (C2-T-047, CC-1611; carve-rs#4613).

## Engine gaps from the typed opener separation ruling of 22 November

The ruling on #6389 drops the list close before a column-0 typed opener: without a blank line or pending attribute lines above it, the opener is a lazy line of the open paragraph, also in a list (C2-B-232, C2-B-024). C2-W-154 writes a top-level paragraph whose first line would read as a typed opener with that line indented by one space. CC-1613 is re-pinned; clause cases CC-1653 to CC-1655 are added. Measured on `carve-js` `next2` `b52c31a2` with the list close removed: conformance differs only in CC-1613.

- `carve-js`: drop the list close before a typed opener (CC-1613) and write the indent of C2-W-154 (CC-1653); it reports `structure-unspellable` there today.
- `carve-php` and `carve-rs`: the same two rules, with their ports of #6324.

## Engine gaps from the opener-after-a-closed-list ruling of 23 November

The ruling on #6394 (option 1) writes a typed-opener paragraph directly after a list whose last block takes no lazy line, as a closed code block, a closed div, a table or a heading: on the next line, at column 0 and with no blank line, the source form that C2-B-026 and C2-B-232 read back (C2-W-154). With an attribute line the paragraph keeps the blank line and the indent. Clause cases CC-1656 to CC-1661 are added. Measured on `carve-js` `next2` `bc0e1fcf`: the trees of CC-1655 to CC-1659 and CC-1661 already match; `fmt` refuses CC-1656 to CC-1660 with `structure-unspellable`. Each expected source reads back as the tree of its input, and so do 1,200 variants of the direct spelling (list markers, nesting, fences, divs, tables, headings, thematic breaks, format names).

- `carve-js`: write the paragraph directly after the list (CC-1656 to CC-1659) and keep the indent below an attribute line (CC-1660).
- `carve-php` and `carve-rs`: the same, with their ports of #6389.

## Engine gaps from the frontmatter cross-reference fix of 23 November

The `frontmatter-crossref` row of `data/lint-model.json` (#6390) matches ids under NFC, as C2-I-097 and the `broken-crossref` row do, and reports only where the id has no cross-reference target (the `xref` field of C2-W-150), so a heading that shares the id keeps the reference resolved (C2-I-096). Clause cases CC-1663 to CC-1665 are added; CC-1665 combines both, a decomposed metadata id and a precomposed heading id that the reference matches under NFC. Measured with the readiness runner on the engine heads of `scripts/next2-readiness-baseline.json`: CC-1664 passes in all three engines; on `carve-js` `next2` `9947883` all three cases pass, in data mode with the fixed row and with the hand-written rule.

- All three engines at the baseline heads: a precomposed reference to a decomposed metadata id reports `broken-crossref` instead of `frontmatter-crossref` (CC-1663).

## Engine gaps from the indented-list ruling of 23 November

The ruling on #6398 (option 1) gives the typed-opener paragraph after a list whose last block takes a lazy line a spelling: every line of the list is written indented by one space, and the paragraph follows below a blank line with its first line indented by one space (C2-W-155). Clause cases CC-1673 to CC-1678 are added. Measured on `carve-js` `next2` `3700e6d`: the trees of CC-1673 and CC-1675 already match, and CC-1678 already passes; `fmt` refuses CC-1674, CC-1676 and CC-1677 with `structure-unspellable`. 9,282 variants (ten marker kinds, one to three items, tight and loose, twelve lazy endings: paragraphs of one and two lines, quotes, nested quotes, nested lists of two levels, a paragraph after a fence; five preceding contexts including an attribute line; three format names) read back as the list followed by the text paragraph, with the list unchanged.

- `carve-js`: write a list whose last block takes a lazy line indented by one space before a typed-opener paragraph (CC-1674, CC-1676, CC-1677).
- `carve-php` and `carve-rs`: the same, with their ports of #6394.

## Engine gaps from the opener-after-a-closed-container ruling of 23 November

The ruling on #6397 (option 1) extends the direct spelling of C2-W-154 from lists to footnotes and descriptions: where the container ends in a block that takes no lazy line, the typed-opener paragraph goes on the line directly after it, at column 0 and with no blank line; where it ends in one that takes lazy lines, the shape keeps the loss report. Clause cases CC-1666 to CC-1672 are added. Measured on `carve-js` `next2` `99478833`: the trees of CC-1666, CC-1668, CC-1670 and CC-1671 already match; `fmt` refuses CC-1667, CC-1669 and CC-1672 with `structure-unspellable`. 1,200 variants of the direct spelling (footnotes and descriptions, the closed block on the marker line or below it at three indents, a second note or term, fences, divs, tables, headings, a nested list, four preceding contexts, three format names) read back as the container followed by the text paragraph, with the container unchanged.

- `carve-js`: write the paragraph directly after a footnote or a description that ends in a closed block (CC-1667, CC-1669) and keep the indent below an attribute line (CC-1672).
- `carve-php` and `carve-rs`: the same, with their ports of #6394.

## Engine gaps from the indented description list ruling of 23 November

The ruling on #6409 (option 1) extends C2-W-155 to description lists: where a typed-opener paragraph follows a description list whose last block takes a lazy line, every line of the description list is written indented by one space, and the paragraph follows below a blank line with its first line indented by one space. A footnote that ends in such a block keeps the loss report (C2-W-154). This narrows the description part of the #6397 ruling above. Clause cases CC-1679 to CC-1684 are added. Measured on `carve-js` `next2` `3700e6d`: the trees of CC-1679 and CC-1681 already match, and CC-1684 already passes; `fmt` refuses CC-1680, CC-1682 and CC-1683 with `structure-unspellable`. 1,350 variants (fifteen lazy endings: paragraphs of one and two lines, a paragraph after a blank line, quotes, nested quotes, bullet and ordered lists, nested lists, a quoted list, a paragraph after a fence, a nested description list, inline markup; one to three terms with one or two descriptions; six preceding contexts including attribute lines; three format names) read back as the description list followed by the text paragraph, with the description list unchanged. In none of them does the direct column-0 spelling read back.

- `carve-js`: write a description list whose last block takes a lazy line indented by one space before a typed-opener paragraph (CC-1680, CC-1682, CC-1683).
- `carve-php` and `carve-rs`: the same, with their ports of #6398.

## Engine gaps from the indented list below an open container (#6418)

C2-W-155 now keeps its spelling only where the indented list stays top-level. Where the block directly above it is a list, a description list or a footnote, that container would own the indented list below the blank line (C2-B-025), so the writer departs in a fixed order, the smallest departure first (C2-W-005): an attribute line of the written list goes to column 0, which closes the container (C2-B-097, C2-B-091); otherwise a list or description list above is indented by one space as well, and the same test applies to it; otherwise, as below a footnote, the paragraph reports `structure-unspellable` (C2-W-117). The writer adds no attribute. Clause cases CC-1685 to CC-1698. Measured on `carve-js` `next2` `95298e5`: the trees of CC-1685 and CC-1688 already match; `fmt` writes the old C2-W-155 spelling for CC-1686, CC-1687 and CC-1689 to CC-1694, which reads back to another tree, and `write` gives no loss report for CC-1695 to CC-1697. A generator over chains of up to three blocks above the list (paragraphs, quotes, fences, headings, footnotes, description lists, lists, nested lists, closed and lazy endings, with and without attribute lines; 35,352 trees without a comment node) found every tree the rule spells reading back, and no spelling of the enumerated columns, indents and attribute-line positions for the 1,600 trees it refuses. Of the trees with a comment node between the container and the list, the ones with an attribute line already read back; the rest keep the comment rules.

- `carve-js`: apply the departures of C2-W-155 below a list, description list or footnote (CC-1686, CC-1687, CC-1689 to CC-1694, CC-1698) and report `structure-unspellable` where none keeps the tree (CC-1695 to CC-1697).
- `carve-php`: carve-php#5642 refuses every such shape; it needs the same spellings.
- `carve-rs`: the same, with its port of #6398 and #6409.

## Engine gaps from a line comment above the indented list (#6430)

C2-W-155 named a comment between the indented list and the container above as something that keeps the list top-level. A line comment does not: a comment-only line closes no container (C2-B-137), so the container still takes the indented list. The clause now says that only a comment block, a region marker line, or the line comment of C2-W-123 that ends the container with its open fence, closes it. A line comment there that C2-W-122 does not spell is written at column 0 and reported, and the blocks around it are written as without it. Clause cases CC-1705 to CC-1712. Measured on `carve-js` `next2` `7dfff21`, `carve-php` `next2` `a17010d` and `carve-rs` `next2` `78ae0ae`: the comment block cases (CC-1709) pass in all three.

- `carve-js`: indent the list or description list above across a line comment (CC-1705 to CC-1707), and report the paragraph as well below a footnote (CC-1708).
- `carve-php`: indent the list above a paragraph that follows it across a line comment (CC-1707), and take no departure behind the open fence of C2-W-123 (CC-1711).
- `carve-rs`: report the line comment instead of the paragraph and indent the container above (CC-1705 to CC-1708, carve-rs#4608), and keep the spellings of CC-1710 to CC-1712, which it now reports as losses.

## Engine gaps from the closing-note ruling of 23 November (#6453)

The ruling on #6453 (B with the tie-break) keeps C2-I-089's "Unclosed, the two characters are text": what follows an `^[` that never closes reads as ordinary inline content, so a footnote reference or an inline footnote there opens as usual. The new sentence of C2-I-089 decides a note whose closing depends on a caret pair inside it: that note is text, and the caret pair an ordinary bracket. Clause cases CC-1713 to CC-1716. Measured on `carve-js` `next2` `ed72bbf0`: CC-1714 and CC-1715 pass; the ticket measured `carve-php` `next2` `33bccd4d` and `carve-rs` `next2` `ba50b123`.

- `carve-js`: read the note of CC-1713 and CC-1716 as text, with no note inside a note.
- `carve-php` and `carve-rs`: open the footnote reference and the inline footnote behind an `^[` that never closes (CC-1714, CC-1715).

## Engine gaps from the command-line extension ruling of 23 November (#6436)

The ruling on #6436 (option 2) gives `render`, `fmt`, `lint` and `ast` the flags `--extensions`, a JSON list of the standard extension names of `data/extensions.json`, and `--extension-options`, a JSON object of their renderer options keyed by extension name (C2-T-010). A name that is no standard extension is a usage error; a host extension or renderer stays an option of the library calls only, and there is no `--extensions all`. The flags restore the 0.1 command-line output of tabs, mermaid, details and the other standard extensions. CC-533, which pinned the refusal of `--extensions`, now expects the core output of an empty list; clause cases CC-1717 to CC-1722 are added. No engine at the baseline heads offers the flags: the ticket measured `carve[usage]: unknown flag --extensions for render` in all three.

- All three engines: take `--extensions` and `--extension-options` on the four commands (CC-533, CC-1717, CC-1718, CC-1721, CC-1722) and refuse an unknown name with `usage` (CC-1719, CC-1720).

## Engine gaps from the table key order ruling of 23 November

The maintainer ruling on #6431 places the table keys the writer makes from the table fields (C2-W-136): they stand after the keys of `attrs`, in the order C2-W-136 lists them. Clause cases CC-1699 to CC-1704. Measured on `carve-js` `next2` `7ccf200`, `carve-php` `next2` `1992f1c` and `carve-rs` `next2` `887141d`: in every case the expected output reads back to the tree of the input in all three engines, and CC-1699 passes in all three.

- All three engines: the made keys are written before the keys of `attrs` (CC-1701 to CC-1704).
- `carve-php`: the body keys are written before `header-rows` and `footer-rows` (CC-1700).

## Engine gaps from the tag and mention end guard of 21 November

The ruling on #6327 ends a mention or a tag only at a word edge: where the run of name characters behind the sigil is directly followed by a Unicode letter, number or mark, the sigil and the run are text (C2-I-092). C2-W-125 escapes a hyphen or dot that would keep the node from forming, and C2-W-117 reports a node that no backslash keeps apart. Clause cases CC-1634 to CC-1644. Measured on `carve-js` `next2` `d627349`; the ticket measured the same split in all three engines.

- All three engines: the tag or mention ends at the last ASCII name character, so `#größe` gives the tag `#gr` (CC-1634 to CC-1637, CC-1639 to CC-1641); the writer writes the hyphen or dot behind a tag bare (CC-1643) and reports no loss for a tag glued to a letter outside ASCII (CC-1644). The emoji boundary (CC-1638) and the format case (CC-1642) pass.

## Engine gaps from the braced-sibling ruling of 23 November (#6420)

The ruling on #6420 keeps C2-W-069 as written: an emphasis or strong node directly after a braced sibling of its own kind is written bare where the bare delimiter opens and closes at that position, since C2-W-070 braces only an ancestor or a descendant of the same kind. Clause cases CC-1723 to CC-1728. Measured on `carve-js` `next2` `cad54c1`, `carve-php` `next2` `0f97efc` and `carve-rs` `next2` `d7dc5e0`: every expected source reads back to the tree of its input in all three engines, and `carve-php` passes all six. Of 362 generated sibling trees (emphasis and strong, a first span braced for a space edge, a letter before it or a nested span, fifteen second contents, six contexts), 159 differ, all in this direction.

- `carve-js` and `carve-rs`: a same-kind span directly after a span braced for C2-I-047 or C2-I-048 is braced too (CC-1723 to CC-1728).

## Engine gaps from the last lint rows as data (#6186)

Every active lint rule is now a rule of `data/lint-model.json` or names, in `hand_written`, the fact it needs that the line model does not give (C2-W-139); `spec2-data-check` enforces it. Nine rows move to data: `carve-version-unsupported`, `deprecated-indented-line-under-heading`, `djot-intraword-underscore`, `emphasis-marker-before-attributes`, `figure-group-panel-number`, `sigil-after-letter`, `unattached-inline-attribute`, `unclosed-braced-comment` and `unclosed-inline-emphasis`. Seven stay hand-written. Clause cases CC-1729 to CC-1752 pin the catalog reading where the hand-written rules of `carve-js` `next2` `cad54c1` differ. Measured on that commit: the hand-written rules fail 21 of the 24 cases; with the new rows generated into it, `carve-js` passes all 24 and the 72 earlier cases of these codes.

- `carve-js` hand-written rules: `sigil-after-letter` (CC-1729, CC-1730), `djot-intraword-underscore` (CC-1731, CC-1732), `deprecated-indented-line-under-heading` (CC-1733), `unclosed-braced-comment` (CC-1734, CC-1735), `unclosed-inline-emphasis` (CC-1736 to CC-1740), `emphasis-marker-before-attributes` (CC-1741, CC-1742), `carve-version-unsupported` (CC-1743, CC-1744, CC-1752) and `unattached-inline-attribute` (CC-1746 to CC-1751).

## Engine gaps from the early-closer ruling of 23 November (#6471)

The ruling on #6471 (option A) gives C2-W-125 an eighth case: where the opener a round would escape is a text `^[` that the C2-I-089 tie-break keeps as text, the bare `]` that closed the note early takes the backslash and `^[` stays bare, so a tree from a parse is kept (C2-W-091). Clause cases CC-1753 to CC-1756. Measured on `carve-js` `next2` `ce5de13`: of 30,000 generated trees of the shape (five contexts, five prefixes, ten note contents, five texts between, eight collapsed reference texts, three tails), the form of the eighth case reads back to the tree in every one, the form that escapes the opener instead reads back in none, and `carve-js` refuses all of them with `field-unspellable`. `carve-php` and `carve-rs` do not read the #6453 tie-break yet.

- `carve-js`: the writer refuses the tree instead of escaping the early closer (CC-1753 to CC-1756).

## Engine gaps from the kind-round strong ruling of 23 November (#6482)

The ruling on #6482 (option A) applies C2-W-069 in every round of C2-W-088, the kind rounds included: a strong or emphasis whose bare delimiter would not open or close where it stands keeps its braced form there too. CC-1633 now expects the form of the kind rounds, which escape every backtick opener of the paragraph. The fallback of C2-W-088 keeps a case built for it, CC-1757: the kind round escapes the bracket inside a collapsed reference text, which turns the link into text, so only the reported opener takes a backslash. Measured on `carve-js` `next2` `fd6bcc33`, `carve-php` `next2` `f7f4ee23` and `carve-rs` `next2` `05e843ca`: `carve-php` passes both cases, and CC-1757 passes in all three.

- `carve-js` and `carve-rs`: take the braced form of C2-W-069 in the kind rounds as well, not only in the rounds of the reported openers (CC-1633).

## Engine gaps from the opaque-body comment line ruling of 23 November (#6439)

The ruling on #6439 (Reading 1) reads C2-B-137 as written: where a comment-only line ends the opaque body of a nested item and no item owns the line, only the container that holds the body closes with it. The line is then a comment-only line and closes no container, so the outer item stays open. This holds for a code fence and a comment block alike. Clause cases CC-1758 to CC-1760; CC-1760 is row D of the ticket. Measured on `carve-js` `next2` `200f575` and `carve-php` `next2` `c2d9115`; the ticket measured `carve-rs` `next2` `05e843ca`. `carve-js` with markup-carve/carve-js#5492 passes all three.

- All three engines: the comment-only line also closes the outer item, so `y` is a paragraph after the list (CC-1758, CC-1759), and the `%%%` below it opens a comment block at the root that hides `z` (CC-1760).

## Engine gaps from the migration-notice ruling of 23 November (#6499)

Mark's ruling on #6499: a lint rule that reports valid 0.2 text only because 0.1 read it differently does not fire on a 0.2 document. C2-W-156 gives these five rules the default `upgrade`: `deprecated-indented-line-under-heading`, `comment-fence-closer-with-text`, `sigil-after-letter`, `blank-reference-label` and `tight-list-item-with-blank-line`. They are on for a document whose line-1 frontmatter declares Carve 0.1 and under the new lint option `upgrade` (`--upgrade`). CC-683, CC-687, CC-699, CC-817, CC-987, CC-1729 and CC-1733 now set `upgrade`; CC-1761 to CC-1773 are new. Measured on `carve-js` `next2` `50e973c3`: it refuses the option `upgrade` (CC-683, CC-687, CC-699, CC-817, CC-987, CC-1729, CC-1733, CC-1765, CC-1766) and reports the four rules by default (CC-1761, CC-1764, CC-1769 to CC-1771, CC-1773); CC-1762, CC-1763, CC-1767, CC-1768 and CC-1772 pass.

- All three engines: read the default `upgrade` of `data/lint-rules.json`, the 0.1 declaration of the line-1 frontmatter and the option `upgrade` with its flag `--upgrade` on `lint` and `fix` (C2-W-156).

## Engine gaps from the lint path ruling of 23 November (#6498)

The auto-ruling on #6498 states which node the `path` of a data-rule finding names, per kind of record (C2-W-157, `paths` of `data/lint-model.json`): a block or inline record its node, a text run the node whose children make it, an attribute record its owner, a line record its leaf block (a verbatim leaf and a `table_row` count), and a line of no leaf block the innermost block whose source holds it. Clause cases CC-1774 to CC-1785 pin the path for each kind. Measured on the 573 lint clause cases at the `next2` heads carve-js `50e973c`, carve-php `5812c2d1` and carve-rs `b144f270`.

- carve-js and carve-php: `list-item-body-below-content-column` names the item, not its block (CC-1774); a frontmatter line and a div closer name the document (CC-1783, CC-1785); a line of a pipe table names the table, not the row (CC-1784). carve-js reaches CC-1774 and CC-1782 through per-id code in `lint/data-rules.ts`, which the general line rule replaces.
- carve-rs: a text-run finding names the `text` child at its start (CC-1776, CC-1777), at a line break a `soft_break`; a line of a line block names the line block (CC-1779), a caption line the caption (CC-1780); a lazy heading line, a comment block line, a frontmatter line and a div closer name the document (CC-1781 to CC-1783, CC-1785); a line of a pipe table names the table (CC-1784).

## Engine gaps from the heading continuation in a footnote body (#6502)

A heading on the marker line of a footnote continues on lines indented past its marker (C2-B-154), which stands right of the footnote content column. `fmt` writes such a source unchanged (CC-1786). Measured on `carve-js` `next2` `4deb322e`: the writer puts the continuation at the content column and refuses the source with a loss report. markup-carve/carve-js#5499 passes CC-1786.

- `carve-js`: refuses CC-1786 with a loss report (fixed by markup-carve/carve-js#5499, merged into `next2` as `383040ef`).

## Engine gaps from the definition continuation ruling of 24 November (#6507)

The ruling on #6507 lets a link definition and an abbreviation definition continue on the lines directly below them that are indented past their marker (C2-B-083, C2-B-084). A link definition takes one such line when it holds exactly the rest of its tail; that line is no attribute line of the next block (C2-B-091). An abbreviation definition takes every such line, without its leading and trailing spaces and tabs, joined with one space. Examples syntax-blocks-290 and syntax-blocks-291, clause cases CC-1787 to CC-1805; the shapes that stay as before (CC-1795 to CC-1800, CC-1805) pin the boundary. The playground bundle of `carve-js` `next2` `50e973c3` reads every definition as one line.

- All three engines: take the indented tail line of a link definition and the indented expansion lines of an abbreviation definition and write them back on one line (syntax-blocks-290, syntax-blocks-291, CC-1787 to CC-1794, CC-1801 to CC-1804).

## Engine gaps from the second migration-notice ruling of 24 November (#6499)

Mark's second ruling on #6499: the `deprecated-` rules and every other rule whose only job is help in moving from 0.1 or Djot are migration notices too, so a valid 0.2 document lints clean with the default options. Nineteen more rows get the default `upgrade` of C2-W-156: the ten `deprecated-` rules of removed spellings, seven `djot-` rules (all but `djot-highlight-braces`), `description-term-multi-line` and `thematic-break-spelling`. CC-701, CC-703, CC-705, CC-709, CC-711, CC-713, CC-715, CC-717, CC-719, CC-721, CC-839, CC-893, CC-967, CC-969, CC-970, CC-972, CC-974, CC-975, CC-977, CC-982, CC-1024, CC-1026, CC-1083, CC-1117, CC-1164, CC-1377, CC-1378, CC-1468, CC-1469, CC-1742 now set the option `upgrade`, CC-1353 the flag `--upgrade`; CC-1806 to CC-1850 are new. Measured on `carve-js` at `b838714f` (carve-js#5500, the port of C2-W-156) with the data of this change: every lint clause case passes except CC-1076 and CC-1124, which fail without it too.

- carve-js: its catalog is generated from `data/lint-rules.json`, so the new defaults arrive with the spec pin once C2-W-156 is ported.
- carve-php and carve-rs: give the twenty-three rows the default `upgrade` (`description-term-multi-line` left the list with #6508) in their own rule lists (C2-W-156).

## Engine gaps from the label continuation ruling of 24 November (#6508)

Mark's ruling on #6508 makes the caption and the term labels like the heading (C2-B-234): they continue only on lines indented past their marker. With #6507 this gives one rule for every block: only a paragraph takes unindented lines, and every other block continues only on lines indented past its marker, except a fenced block, whose body runs to its closing fence or the end of its container (C2-B-111). A caret line directly below a caption in the same container is text with `unattached-caption` (C2-B-149). `description-term-multi-line` reports only a term line that starts with a description mark `:` and a space. Measured on the `carve-js` `next2` bundle the 0.2 playground pins (`063576947`); carve-php and carve-rs read captions and terms lazily too and are expected to show the same gaps.

- All three engines: an unindented line below a caption or a term still continues it. CC-070 (the last line captions the outer quote, C2-B-018), CC-721, CC-791, CC-1853 to CC-1860, CC-1865 to CC-1867, syntax-blocks-168 and syntax-blocks-293.
- All three engines: a second caret line directly below a caption continues it instead of being unattached text (CC-1861).
- All three engines: `description-term-multi-line` still reports every term continuation line (CC-982).
- carve-js `upgrade`: U-442 (#6716) writes a line 0.1 joined to a caption at the column of the caption text; a description mark 0.1 read below a term across a comment line is U-180. Clause cases CC-2095 to CC-2099 pin the spellings.

## Engine gaps from the follow-up ruling on #6507 (24 November)

The follow-up ruling on #6507 ends an abbreviation definition at every indented line that ends a heading continuation (C2-B-154, C2-B-234): a fence line, a table row, a thematic break or a region marker line starts its block, and only text lines continue the expansion. Example syntax-blocks-294, clause cases CC-1868 to CC-1879. Measured on `carve-js` `next2` `383040ef`, which reads every definition as one line: CC-1868 to CC-1875 pass and pin the end of the expansion for the port of #6507; CC-1876 to CC-1879 fail.

- All three engines: end the expansion of an abbreviation definition at an indented fence line, table row, thematic break or region marker line, and continue it on every other indented line (syntax-blocks-294, CC-1868 to CC-1879).
- carve-js `upgrade`: U-443 (#6717) writes a blank line between an abbreviation definition and an indented line 0.1 read as a paragraph. Clause cases CC-2105 and CC-2106 pin the spelling.

The same ruling adds the hint `link-definition-indented-line` (C2-B-083): an indented line below a link definition or its tail that is neither a title nor an attribute block is the next block, so a destination never continues on the next line. Example syntax-blocks-295, clause cases CC-1880 to CC-1889 and CC-1914 to CC-1916. Measured on `carve-js` `next2` `383040ef` with the data rows of this change: every case passes except CC-1883, whose tail line `carve-js` does not take yet.

- carve-js: the row arrives with the spec pin, since `lint/data-tables.ts` is generated from `data/lint-model.json`; CC-1883 passes once the tail of C2-B-083 is ported.
- carve-php and carve-rs: add `link-definition-indented-line` from its data row (CC-1880 to CC-1887, CC-1914 to CC-1916).

The same ruling lets the tail of a link definition span two indented lines: a title line, then an attribute block line, at most one of each (C2-B-083). `fmt` writes such a tail as it writes the same tail on the definition line. Example syntax-blocks-296, clause cases CC-1890 to CC-1899. `carve-js` `next2` `383040ef` takes no tail line, so all ten cases fail there.

- All three engines: take a title line and then an attribute block line as the tail of a link definition, and read a later tail part, a second title or a second attribute block as the next block (syntax-blocks-296, CC-1890 to CC-1899).

The same ruling adds the migration notice `continuation-reading-changed` (default `upgrade`, C2-W-156): the first indented line a link or abbreviation definition takes, the first indented line a term takes, and an unindented text line directly below a caption, which 0.1 took into the caption (measured on `carve-js` 0.1.17 and `carve-rs` 0.1.14). It is stated as two data rows of `lint-model.json`, a block row for the definitions and a line row for terms and captions. Example writer-47, clause cases CC-1900 to CC-1913 and CC-1917. Measured on `carve-js` `next2` `383040ef` with the data rows of this change and the rule turned on by `rules`: the term row reports CC-1907 and CC-1917; the cases with the option `upgrade` wait for the port of C2-W-156 (carve-js#5500), the definition cases for the port of #6507 and the caption cases for the port of #6508.

- carve-js: the rows arrive with the spec pin; the cases pass once C2-W-156, #6507 and #6508 are ported.
- carve-php and carve-rs: add `continuation-reading-changed` from its two data rows (writer-47, CC-1900 to CC-1913, CC-1917).

The ruling on #6523 keeps the lint default of every rule under `--fix` (C2-T-049, C2-W-156): a migration notice that has a fix rewrites only a document that declares a Carve version below 0.2, under `--upgrade`, or when `--rules` names it, and `--rules` turning it off keeps it off over both. CC-1352 keeps the `+` bullet of a 0.2 document, CC-1354 adds `--upgrade` and ended with status 1 while `djot-subscript-tilde-braced` reported the `{~s~}` it writes (C2-T-050, #6532); since the `djot-` rows default to `off` it ends with status 0 (#6833), and clause cases CC-1926 to CC-1951 cover the five shapes of the ticket in a 0.2 document, under a `carve: 0.1` or `carve-version: 0.1.13` declaration, under `--upgrade`, named in `--rules`, and turned off by `--rules` under `--upgrade`. No default in `data/lint-rules.json` changes.

- All three engines: run `fix` with the lint defaults in place of turning every fixable rule on; `carve upgrade` and `applyMigrationFixes` keep turning the migration rules on.

## Engine gaps from the Djot migration-notice ruling of 24 November (#6522)

The ruling on #6522 adds five migration notices, each a hint with the default `upgrade` (C2-W-156) and no fix, stated as data rows in `lint-model.json`: `djot-emphasis-underscore-braced`, `djot-typography-sign`, `djot-definition-list`, `djot-ordered-marker` and `djot-tag-mention`. Clause cases CC-1952 to CC-1978.

- carve-js: the rows arrive with the spec pin, since `lint/catalog.ts` and `lint/data-tables.ts` are generated from the data files; the cases pass with the generated tables and no matcher code.
- carve-php and carve-rs: add the five rules from their data rows (CC-1952 to CC-1978).

## Engine gaps from the code span padding ruling of 24 November (#6525)

Mark's ruling on #6525: the spaces at the ends of a code span are part of its value. Only a space between a backtick and the opening or closing run is removed (C2-I-016, the Djot rule); 0.1 and earlier 0.2 removed one space from each end when both ends held one. The writer pads a side only when that side of the value is a backtick (C2-W-077), and a value that starts with a space and a backtick or ends with a backtick and a space has no spelling. The same holds for literal-text, math and raw inline spans. Example syntax-inline-8, clause cases CC-1979 to CC-1995. Measured on `carve-js` `next2` `9e136b0`: CC-1979, CC-1980, CC-1983, CC-1985, CC-1987, CC-1989, CC-1992, CC-1993 and CC-1995 fail; the others pass and pin the shapes that read as before.

- All three engines: keep the padding of a code, literal-text, math and raw inline span and remove only a space next to a backtick (syntax-inline-8, CC-1979 to CC-1993); pad a written code value only on its backtick side and report `field-unspellable` for a value that starts with a space and a backtick or ends with a backtick and a space (CC-1994, CC-1995).

The same ruling adds the migration notice `code-span-padding-kept` (default `upgrade`, C2-W-156), stated as one inline row of `lint-model.json`, and the upgrade row U-441. U-439 now reports a 0.1 value that starts with a space and a backtick or ends with a backtick and a space; a value that starts with a line break and ends with a backtick is spelled by U-258, with one space before the closing run. Clause cases CC-1996 to CC-2006. The row has no fix: it also reports a span where 0.2 removes a space 0.1 kept, whose 0.1 value often has no 0.2 spelling (C2-W-077), so its message names no single replacement (C2-T-049).

- carve-js: the rows arrive with the spec pin, since `lint/data-tables.ts` is generated from `data/lint-model.json`; CC-1996, CC-1998, CC-1999, CC-2003, CC-2004 and CC-2005 pass once C2-I-016 is ported. Its `upgrade` tool writes U-441 and moves the line-break shape from U-439 to U-258.
- carve-php and carve-rs: add `code-span-padding-kept` from its data row (CC-1996 to CC-2006).

## Engine gaps from the heading numbers ruling of 24 November (#6531)

The ruling on #6531 numbers headings by depth and has `carve.headingNumbers`, `carve.toc` and `carve.tocPlacement` count only the headings a section wraps. No 0.2 clause covers these extensions; extension cases EXT-095 to EXT-103 cite the ruling. Measured on `carve-js` `next2` `8924bed4` and `carve-php` `next2` `a335b4f5`: all nine pass. `carve-rs` at the head of carve-rs#4697 (`a4458689`) passes eight.

- `carve-rs`: `table_of_contents()` nests the entry after a skipped level by level, not by depth (EXT-101, carve-rs#4701).

## Engine gaps from the attribute value line break ruling of 24 November (#6542)

The ruling on #7519 changes the import: the importer reads each line break as a space and reports `import-whitespace-normalized` (C2-M-052), so CC-2010 and CC-2011 expect that hint. The writer rule for a supplied tree (CC-2012) stands.

The ruling on #6542 (option A) gives an attribute value of a supplied tree that holds a line feed its nearest form: one space in place of each line feed, in double quotes, with `field-unspellable` at the path of the value; the node and its other attributes are kept (C2-W-050, C2-W-117). Clause cases CC-2010 to CC-2012 are added. Measured on `carve-js` `next2` `fdd53bf7`: the import refuses with `writer-refused`, and the write reports `structure-unspellable` for the span and the document. The issue measured `carve-php` writing the value over two lines with no report and `carve-rs` writing it unquoted over two lines; both read back as text.

- All three engines: write the value with one space per line feed and report `field-unspellable` at the value (CC-2010 to CC-2012).

## Engine gaps from the nested-link bracket ruling of 24 November (#6544)

The ruling on #6544 places a backslash in link text only where a C2-W-088 round or a C2-W-125 case for a node that did not form places it; a nested link alone is no reason. For a tree from a parse whose bare text reads back, the text brackets around a nested link stay bare (C2-W-088, C2-W-091). CC-1567 now expects its input unchanged. Measured on `carve-js` `next2` `fdd53bf7` and `carve-php` `next2` `2fb117558`: both escape every text bracket around the nested links; `carve-rs` `next2` writes the same escapes.

- All three engines: write CC-1567 unchanged, without `\[` and `\]` around the nested links.

## Engine gaps from the copied heading title ruling of 24 November (#6540)

The ruling on #6540 (option A) keeps a heading cross-reference inside the title copy of a `number-title` reference a reference: it is not expanded again and renders as a plain link with its target's title, so copies do not nest (C2-X-070). It moves the column Clauses of `extensions.md`; Rules and Exceptions wait for a recount. Extension cases EXT-104 to EXT-106 are added. Measured on `carve-js` `next2` `ac8afa9f` and `carve-php` `next2` `f6a50999`: both expand the copy again and fail EXT-104 and EXT-105; on EXT-106, a title that references its own heading, carve-js writes no numbers and carve-php exhausts 1 GiB of memory. The issue measured `carve-rs` `next2` with the same growth.

- All three engines: leave a cross-reference inside a title copy unexpanded (EXT-104 to EXT-106).

## Engine gaps from the div interrupter ruling of 24 November (#6545)

The ruling on #6545 (option 2) counts a list marker indented past a marker as interrupter (b) inside a div only when that marker belongs to an item, a description or a footnote body opened inside the div (C2-B-235). Clause cases CC-2013 to CC-2017 are added. Measured on `carve-js` `next2` `ac8afa9f` and `carve-php` `next2` `f6a50999`: all five pass. `carve-rs` `next2` `d2192115` passes CC-2013 and CC-2016.

- `carve-rs`: a bullet below a description inside a div, indented past the item's or the outer description's marker but not past the inner description's mark, closes the description and opens a list in the div; it is a lazy line of the description (CC-2014, CC-2015), and the library lint does not report it (CC-2017).

## Engine gaps from the tree-opener ruling of 24 November (#6566)

The ruling on #6566 (reading 2) makes a construct that opens on the opener of a node of the tree that node, also where it reads on past the tree's closer or ends early at a closer the tree holds as text. It is not reported and gives no kind; C2-W-125 repairs it (C2-W-088). Clause cases CC-2018 to CC-2020 are added. Measured on `carve-js` `next2` `8b4d4a7a` and `carve-php` `next2` `cd08d2e2e`: carve-js passes CC-2019 and escapes the last text `{,` in CC-2018 and CC-2020; carve-php passes CC-2018 and CC-2020 and writes `- {^}^\{a\^}\{^\^}^},,,}` for CC-2019. `carve-rs` was not measured.

- `carve-js`: report no kind for a span on the tree's own opener that reads on (CC-2018, CC-2020).
- `carve-php`: report no kind for a span on the tree's own opener that ends early (CC-2019).
- `carve-rs`: measure CC-2018 to CC-2020.

## Engine gaps from the attribute-block opener ruling of 24 November (#6570)

The ruling on #6570 (option A) adds case nine to C2-W-125: where a braced opener reads as the key of a valid attribute block, the first character of its content that makes the block valid gets the backslash, so an underline of `=.` is written `{_\=._}`. Clause case CC-2021 is added. Measured on `carve-js` `next2` `08df6978`: it writes `{_=._}` and reports `structure-unspellable`; `carve-php` `next2` `cd08d2e2` reports `writer-refused`. The issue measured `carve-rs` `next2` `3f79f926` writing `{_=._}` with `structure-unspellable`.

- All three engines: place the backslash of case nine (CC-2021).

## Engine gaps from the brace-kind ruling of 24 November (#6561, #6559)

The rulings on #6561 and #6559 let the text of C2-W-088 win over the older form pinned in CC-1568: every potential opener of a reported kind takes the backslash, and pairing does not count. CC-1568 now expects `\{^\^}` where it expected `\{\^\^}`; no other byte moves. Measured on `carve-js` `next2` `08df6978` and `carve-php` `next2` `cd08d2e2`: both write the old form. The head of carve-js#5550 (`0058adb0`) writes the new one.

- `carve-js`: carve-js#5550 (CC-1568 and the writer-slow fixture `4e78df2a673d1efc.out`).
- `carve-php` and `carve-rs`: write the new CC-1568 form.

## Engine gaps from the canonical caret and fence closer ruling of 24 November (#6585)

The ruling on #6585 (A1 + A2) has two parts. A1: canonical output also passes `unattached-caption`, so a caret line that it reports and whose caret the writer wrote takes a backslash, after a blank line, on a marked quote line or inside a paragraph (C2-W-146, C2-W-092): `^ second` below a captioned table and a blank line is written `\^ second`, and `> ^ cap` is written `> \^ cap`. A2: `fence-closer-indented` counts a closer below an opener on the marker line of an item, a description or a footnote body inside that container's content as C2-B-027 strips it, so a closer at or left of its content column is not reported; the data row and the catalog row say so. CC-2026 now expects no finding for the footnote fence of U-250. Clause cases CC-2029 to CC-2044 are added. Measured on `carve-js` `next2` `42644b71` and `carve-php` `next2` `99b0fd55`: both keep the caret bare (CC-2029 to CC-2035, CC-2037) and report the closers of CC-2026, CC-2039 and CC-2040; the new data row run in carve-js passes every lint case. `carve-rs` was not measured.

- All three engines: escape the caret that `unattached-caption` reports in written text (CC-2029 to CC-2035, CC-2037).
- All three engines: take the `fence-closer-indented` row of `data/lint-model.json` (CC-2026, CC-2039, CC-2040).

## Engine gaps from the write diagnostics order ruling of 24 November (#6619)

The auto-ruling on #6619 (option A) orders the entries of the writer on a supplied tree by their paths, as C2-L-011 orders sidecar entries: a node's own fields before the nodes in its slots (C2-W-158). CC-2045 compares four entries position by position, with the new conformance field `diagnosticsOrdered`. Measured on carve-js `next2` `9aa2b4d`: it lists `structure-unspellable` first, before the three `field-unspellable` entries. carve-php already lists them in path order.

- `carve-js` and `carve-rs`: list write diagnostics in path order (CC-2045).

## Engine gaps from the col style ruling of 24 November (carve-js#5574)

Mark's ruling on markup-carve/carve-js#5574 (B) reads the `style` of a `<col>` as CSS declarations (C2-M-041): split at `;`, each declaration trimmed, the property name compared without ASCII case, and the last `width` with a percentage value gives the column width. A col style still keeps no key, so one that gives no width or holds another declaration is reported as before. Cell alignment declarations stay exact (C2-M-040, C2-M-055). Clause cases CC-2046 to CC-2053. Measured on `carve-js` `next2` `3b24e235`: CC-2051 to CC-2053 pass; the ticket measured the exact reading in `carve-php` `next2` `3cd302834` and `carve-rs` `next2` `bd95dbe6`.

- All three engines: read the declarations of a `<col>` style (CC-2046 to CC-2050).

## Engine gaps from the leading header row ruling of 24 November (#6623)

Mark's ruling on #6623 (B) moves the leading rows of the first body of a table with no `<thead>` into the head when every cell of the row is a `<th>` with no `scope` or with `scope` `col` (C2-M-037). The move is not reported, and a body it leaves empty is dropped. A row with a `<th>` of `scope` `row`, a row that holds a `<td>`, and a `<th>` row below a body row stay in the body. CC-1450 and CC-2046 to CC-2052 move to the `|=` head. New clause cases CC-2054 to CC-2064. Measured on `carve-js` `next2` `3b24e23`: CC-2056, CC-2058, CC-2059, CC-2061 and CC-2063 pass; the ticket measured the body header row in `carve-php` and `carve-rs` `next2` as well.

- All three engines: import the leading `<th>` rows as the head (CC-1450, CC-2046 to CC-2052, CC-2054, CC-2055, CC-2057, CC-2060, CC-2062, CC-2064).

## Engine gaps from the head and foot ruling of 24 November (#6637)

Mark's ruling on #6637 (C) gives a table with a head, a foot whose first row has header cells only, and no body a spelling: with an empty `body-rows`, a `footer-rows` count smaller than the number of rows ends the head above the foot when the head would take one of its rows (C2-B-187), and the writer writes that form (C2-W-136). The ruling's sample put `body-rows` first; the made keys keep the C2-W-136 order, and the empty value is written bare (C2-W-049), so the form is `{footer-rows=1 body-rows}`. 0.1 wrote this table as `{header-rows=1 footer-rows=1 body-rows}`, which now reads as head and foot again. Clause cases CC-2065 to CC-2074. Measured on `carve-js` `next2` `8ae9ecdd`: CC-2067, CC-2068 and CC-2072 pass; the imports of CC-2073 and CC-2074 refuse with `structure-unspellable`. `carve-php` `next2` `fbcd050a` and `carve-rs` `next2` `441bc045` read CC-2065 as two head rows as well.

- All three engines: end the head above the foot (CC-2065, CC-2066, CC-2069), write the empty `body-rows` (CC-2070, CC-2071) and import such tables (CC-2073, CC-2074).

## Engine gaps from the dropped body attributes of the head move (#6640)

The head move of C2-M-037 drops a body it leaves empty. The text decides what happens to that body's attributes: C2-M-037 exempts only the move from the report, and C2-M-082 reports every fact the tree no longer holds, so they are reported with one `import-attribute-dropped` entry at the `<tbody>`. C2-M-037 now says so, and the code row cites it. Clause cases CC-2075 and CC-2076. Measured on `carve-js` `next2` `8ae9ecdd`: both pass. `carve-php` and `carve-rs` have not ported the #6623 move yet.

- `carve-php`, `carve-rs`: report the attributes of a body the head move drops (CC-2075, CC-2076).

## Engine gaps from the headless table alignment ruling of 25 November (#6607)

Mark's ruling on #6607 (C) adds a guard to the last sentence of C2-M-040: in a table with no head, a column gives its cells' shared alignment to the column only on an axis where every column before it gives one too, since an `aligns` or `valigns` list has no empty entry (C2-B-211). The cells of the other columns keep their own marks. Clause cases CC-2077 and CC-2078. Measured on `carve-js` `next2` `0f1cba78` with the #6637 port on top: CC-2077 writes `{aligns=,right}` and CC-2078 `{aligns=right,right valigns=,bottom}`, both with `field-unspellable`. The ticket measured the same list in `carve-rs` `next2`, and `carve-php` `next2` drops the alignment.

- All three engines: keep the cell mark where a column before it has no alignment on that axis (CC-2077, CC-2078).

## Engine gaps from the case backslash ruling of 25 November (#6656)

Mark's ruling on #6656 (A) keeps the escape of a kind that a round reports beside a C2-W-125 backslash placed in the same round, also where that backslash alone would already break the reported construct. C2-W-125 now says so in one sentence; the text of C2-W-088 already decided it. Clause cases CC-2079 and CC-2080 are CommonMark examples 526 and 538. Measured on `carve-js` `next2` `68b21a39`: it writes both inputs back unchanged, without the escape of the kind `[`. The ticket measured `carve-rs` `next2` writing the expected forms; `carve-php` was not measured.

- `carve-js`: carve-js#5587 (CC-2079, CC-2080).
- `carve-php`: measure CC-2079 and CC-2080.

## Engine gaps from the task box line block ruling of 25 November (#6670)

The auto-ruling on #6670 (A) strips the lines of a line block behind a task box by the item's content column only, the task mark's column (C2-B-027), so a line aligned under the opener keeps the spaces past that column (C2-B-130). C2-B-029 strips only a code fence, and CC-001 already pins that a line block keeps its opener's indent. The text decided the case, so no clause changes. Clause cases CC-2081 to CC-2084: behind a task box, in a div behind a task box, behind the task box of a nested item, and at the top level. Measured on `carve-js` `next2` `d8ee8f2a`: it strips the lines to the opener column in CC-2081 to CC-2083 and passes CC-2084. `carve-php` `next2` `9de538c9` gives all four. The ticket measured `carve-rs` `next2` as `carve-js`.

- `carve-js` and `carve-rs`: keep the spaces past the task mark column (CC-2081 to CC-2083).

## Engine gaps from the spanned cell fragment order ruling of 25 November (#6691)

The auto-ruling on #6691 keeps the 0.1 order (PART 9 section 5 T6) for continuation fragments under a cell that covers several grid positions: position by position, the positions in row-major order with the cell's own first, and the fragments of one position in the order of their rows. C2-B-184 states the order and C2-A-094 points at it. Clause cases CC-2088 (render) and CC-2089 (tree) pin the reproduction. Measured on `carve-js` `next2` `40bb405d` and `carve-php` `next2` `b4272403`: both join in source order, `a b c d e`. `carve-rs` `next2` `fb77a058` gives `a b d c e`.

- `carve-js` and `carve-php`: join the fragments column by column (CC-2088, CC-2089).

## Engine gaps from the strengthened copied title cases of 25 November (#6701)

EXT-105 and EXT-106 checked only the start of the first heading, so an engine that still expanded a reference inside a copied title passed them (#6540). Both now expect the whole document, as EXT-104 does. No clause changes: the reference inside the copy stays a reference (C2-X-070), inside link text it writes its generated plain text (C2-H-081, C2-H-096), and that is the plain text of the heading untrimmed (C2-H-143), so the copy of `Ref </#a>` writes `Ref Ref ` with a trailing space. Measured on `carve-js` `next2` `252cfc09` and `carve-php` `next2` `7bfa56f8`: both trim that text and fail EXT-105 and EXT-106. `carve-rs` `next2` `fb77a058` passes both.

- `carve-js` and `carve-php`: write the untrimmed plain text of a reference inside a copied title (C2-X-070, EXT-105 and EXT-106).

## Engine gaps from the wrap column ruling of 25 November (#6712)

Mark's ruling on #6712 (option 1) adds `col` to the wraps of a cell that covers more than one column, the index of the covered column that holds the fragment, counted from the cell's own column (C2-L-020), on every wrap of such a cell and sorted after `line` and `row` (C2-L-048). The writer writes each fragment under its column on its line (C2-W-067). Clause cases CC-2090 to CC-2093, layout fixtures `layout-wrap-columns` and `unsorted-layout-wrap-columns`. Measured on `carve-js` `next2` `6fb89a38`, `carve-php` `next2` `2d16d069` and `carve-rs` `next2` `6d42c38a`: no engine records `col`, so all four cases fail in each.

- All three engines: record `col` on the wraps of a cell with `colspan` above 1, read it in the writer, and refuse a sidecar whose wraps are not sorted by `line`, `row` and `col` (CC-2090 to CC-2093).
- `carve-rs`: also record the wrap of every fragment and the range of such a cell (carve-rs#4805).

## Engine gaps from the head data cell ruling of 25 November (#6663)

Mark's ruling on #6663 (A) reads every `<td>` of the `<thead>` that becomes the `table_head` as a header cell, since no source spells a head of data cells (C2-B-178), and reports the change with one `import-structure-repaired` entry at the `<thead>` (C2-M-037). The `<td>` of a further `<thead>`, which is read as a body, stays a data cell. Clause cases CC-2100 to CC-2104. Measured on the carve-js draft markup-carve/carve-js#5593 (`6c02a54`): all five pass. The ticket measured `carve-js` `next2` `9cddeb2` writing the head row of CC-2100 into the body with `structure-unspellable`; `carve-php` and `carve-rs` were not measured.

- All three engines: read the `<td>` of the head as header cells and report it once (CC-2100 to CC-2103).

## Engine gaps from the overlapping row span ruling of 25 November (#6737)

The ruling on #6737 (B) keeps both counts where an imported row span runs into a column span of the next row. The writer writes the nearest form and reports `field-unspellable` for the row span (C2-M-074, C2-W-117), and `carve import` fails with `writer-refused` (C2-T-034). Clause cases CC-2107 and CC-2108; no text changes. Measured on `carve-js` `next2` `64bbfacb`: both import with no report, exit 0. `carve-rs` `next2` `1741fa8` reports the row span on both.

- carve-js: report the row span instead of dropping it (CC-2107, CC-2108).
- carve-php: not measured.

## Engine gaps from the row span column count ruling of 25 November (#6738)

The ruling on #6738 (A) has the importer count a table's `columns` as a parse counts them, with the slots that row spans from above take (C2-M-039, C2-M-068, C2-B-172). C2-M-039 gains the sentence that states the count. Clause cases CC-2109 and CC-2110. Measured on `carve-js` `next2` `d7decb40`: both report `field-unspellable` at `/children/0/columns`, with 2 and 1 columns. The ticket measured `carve-rs` `next2` `1741fa8` reporting the same entry and `carve-php` `next2` `543b9b67` giving 2 columns with no report.

- All three engines: count the columns with the row span slots (CC-2109, CC-2110).

## Engine gaps from the allowed writer loss ruling of 25 November (#6746)

The ruling on #6746 (A) reads an allowed code as no loss for the writer's entries too (C2-T-025, C2-T-034), so `carve import --allow-loss field-unspellable` writes the nearest source and exits 0 (C2-T-026). Clause case CC-2126; no text changes. carve-rs fixed it in markup-carve/carve-rs#4826; carve-php already did this.

- carve-js: decide `writer-refused` on the entries left after `--allow-loss` (CC-2126).

## Engine gaps from the cite mode ruling of 25 November (#6752)

The ruling on #6752 (option 1) gives the `carve.cite` row the renderer option `mode`, `numbered` or `author-date` with `numbered` the default, so `--extension-options '{"carve.cite":{"mode":"author-date"}}'` reaches it (C2-T-010, C2-X-068). C2-X-068 states the values and the default, as C2-X-056 does for tabs. Clause cases CC-2127 to CC-2129. Measured on `carve-js` `next2` `ba51e9e5`, `carve-php` `next2` `1b55e1f6` and `carve-rs` `next2` `d52b1fbd`: CC-2129 passes in all three, since each refuses every `mode` as an unknown option.

- All three engines: take the `mode` of the `carve.cite` row in `--extension-options` and pass it to the citations renderer (CC-2128).
- `carve-php` and `carve-rs`: render citations with the standard cite renderer on `render --extensions '["carve.cite"]'`; both write the fallback with `extension-fallback-rendered` (CC-2127).
- `carve-js`: the library `citations()` takes a `mode` outside the two values without failing (C2-X-068).

## Engine gaps from the term list marker ruling of 25 November (#6758)

The auto-ruling on #6758 (A) ends a term inside an item, a description or a footnote body at a bullet, a bare dot or a value-1 marker indented past the term's `::`, as it ends a heading or a caption there: the description list closes and the marker opens a nested list (C2-B-234, C2-B-015). The text decided the case, so no clause changes. Clause cases CC-2130 to CC-2142: an item, an ordered item, a footnote body and an item inside a quote (CC-2130 to CC-2133); a marker of another value and a term in a div inside an item, which stay term text (CC-2134, CC-2135); a marker at the description list's column, a blank line, a heading and a caption, which already open the list (CC-2136 to CC-2139); the lint near miss and the term advice of a marker of another value (CC-2140, CC-2141); and the escape that keeps such a marker term text in the writer (CC-2142). Measured on `carve-js` `next2` `b79958ee`: it reads the marker as term text in CC-2130 to CC-2133, reports `list-marker-without-blank-line` in CC-2140 and writes `\- x` back as `- x` in CC-2142, and passes the other seven. The ticket measured `carve-php` `next2` `1b55e1f6` and `carve-rs` `next2` `d52b1fbd` reading the reproduction as `carve-js` does.

- All three engines: end the term at the marker and open the nested list (CC-2130 to CC-2133), drop the term advice there (CC-2140), and escape a term continuation that starts with such a marker (CC-2142).

## Engine gaps from the pool-only citation ruling of 25 November (#6759)

The ruling on #6759 (option 1) lists a cited key that only the host's citation data defines in the last claimed `references` or `bibliography` directive, after that directive's own entries, so its list number agrees with its label (C2-X-058). Directive entries keep their source-order numbers across all directives; with no directive the generated list stays at the document end. No clause case: the host data reaches the extension only through the library (`citations({ bibliography })` in carve-js), and neither the case options nor the `carve.cite` renderer options carry it. carve-js `next2` `a5a7bbd2` puts such a key in the first directive's list.

- carve-js: list a pool-only key in the last claimed directive (C2-X-058).
- carve-rs: the same, in the port of the citations transform (markup-carve/carve-rs#4834).

## Engine gaps from the catalog keys ruling of 25 November (#6766)

The ruling on #6766 (option B) adds 26 rows to `data/extensions.json`: the diagram presets, `carve.colorSwatch`, `carve.listTable`, `carve.term` and `carve.indexTerm` with a matcher, and 13 document extensions marked `transform` (C2-X-071 to C2-X-075). `--extensions` takes them as it takes the other rows (C2-T-010), and `carve.smartQuotes` takes the renderer option `locale`. Clause cases CC-2146 to CC-2148, extension cases EXT-107 to EXT-112. Read from the sources of `carve-js` `next2` `ba51e9e5`, `carve-php` `next2` `1b55e1f6` and `carve-rs` `next2` `d52b1fbd`: each CLI refuses every new name, while each library has all of them.

- `carve-js`: add the rows to the `STANDARD` table of `cli/standard-extensions.ts`.
- `carve-php`: add the rows to `Standard::definitions()` and the renderer-option check of `Options`.
- `carve-rs`: register the rows marked `transform`, which the CLI skips today as rows without a matcher; declare the `title`, `body` and `list` slots of `carve.tocPlacement`.

## Engine gaps from the verse whitespace ruling of 25 November (#6762)

The ruling on #6762 has a line block keep the whitespace of its lines as 0.1 did (C2-H-043): the leading run and every inner run of two or more columns are written as `&nbsp;`, one per column, a tab advancing to the next multiple of 4 from the start of its text node. Clause cases CC-002 (changed) and CC-2143 to CC-2145. Measured on `carve-js` `next2` `ba51e9e5`: CC-002, CC-2143, CC-2144 and CC-2145 fail, since it writes the tabs and runs as they stand.

- All three engines: write the runs of C2-H-043 in a line block.
- `carve-js`: `carve upgrade` stops the U-265 rewrite to `Roses\ \ are red`.

## Engine gaps from the line-block no-break space ruling of 25 November (#6777)

The ruling on #6777 adds C2-M-111: in a line block read from `data-carve-line-block`, a run of U+00A0 with no space or tab of its text node beside it reads as spaces when it leads the line or holds two or more characters, and a lone one inside the line stays. Row 26 of C2-H-195 names the exception. Clause cases CC-2149 to CC-2155. Measured on `carve-js` `next2` `c1da7a6`: CC-2149 to CC-2152 and CC-2155 pass; CC-2153 and CC-2154 fail, since it reads a run beside a space as spaces. `carve-php` was not run; its importer (carve-php#6025) keeps such a run by its source. `carve-rs` was not measured.

- `carve-js`: keep a U+00A0 run beside a space or tab (carve-js#5638).
- `carve-rs`: check its HTML importer against CC-2149 to CC-2155.

## Engine gaps from the list-table import ruling of 25 November (#6771)

The ruling on #6771 brings back the 0.1 list-table import as the option `listTable` (C2-M-112, flag `--list-table`, #6100 item 3): a table one of whose cells holds two or more blocks, or one block that is not a paragraph, is imported as a `list-table` div. Clause cases CC-2156 to CC-2164. No engine at `next2` offers it: `carve-js` implements it first, then `carve-php` and `carve-rs`.

## Engine gaps from the escape-round ruling of 25 November (#6772)

The ruling on #6772 makes the escape rounds of C2-W-088 read every reference from the tree; the verbatim text of C2-W-075 goes back after them, so `fmt` stays stable beside a verbatim reference (C2-W-003). Clause cases CC-2165 and CC-2166.

- `carve-js`: implements it (carve-js#5632).
- `carve-php` and `carve-rs`: check their writers against CC-2165 and CC-2166.

## Engine gaps from the line-block hard break ruling of 26 November (#6786)

The ruling on #6786 narrows row 18 (now row 17) of C2-H-195: on import, a line-block line keeps the hard break before its `<br>` where it holds nothing else or its last inline node before the break is text ending in a space or tab, so CC-156 and CC-157 render the same HTML again. Clause cases CC-2167 to CC-2171. Measured on `carve-js` `next2` `4aa2407`: CC-2171 passes; CC-2167 to CC-2170 fail, since it drops every such break.

- `carve-js`, `carve-php` and `carve-rs`: done. The ruling audit of #6812 rewords row 18 (now row 17) to test the last inline node before the break; on the next2 heads of 26 November (`carve-js` `3887090a`, `carve-php` `8fd0c4af`, `carve-rs` `afed9a76`) CC-2167 to CC-2171 pass in all three.

## Engine gaps from the empty list-table cell ruling of 26 November (#6794)

The ruling on #6794 fills the item of an empty list-table cell with one empty line comment, the tree of `- %%`, with nothing reported (C2-M-112), so `carve import --list-table` no longer refuses a table with an empty cell. Clause cases CC-2177 to CC-2179.

- `carve-js`, `carve-php` and `carve-rs`: fill the empty cell item as they implement `listTable` (carve-js#5646 for `carve-js`).

## Engine gaps from the list-table span mark ruling of 26 November (#6795)

The ruling on #6795 (option D, replacing option C) spells a list-table cell whose blocks are one paragraph holding only the text `<` or `^` as the literal-text span `` !`<` `` or `` !`^` `` (C2-M-112, C2-I-018), with nothing reported, and `carve.listTable` reads a span mark only from a text node (C2-X-076), so the cell renders as text. Clause cases CC-2180 to CC-2182 and CC-2183 to CC-2187. Measured on `carve-js` `next2` `71e03e1`: the importer writes the bare `<` or `^`; the renderer already renders a literal-text span as text, and joins a `<` whose left cell a row span covers from above (CC-2187).

- `carve-js`, `carve-php` and `carve-rs`: spell such a cell as a literal-text span as they implement `listTable`, and join no `<` beside a cell covered from above.

## Engine gaps from the revision metadata ruling of 26 November (#6788)

The ruling on #6788 makes the editorial comment a host (C2-I-036, C2-I-063) and maps the revision keys `author` and `datetime` (C2-H-210): `author` is `data-author` on `<ins>` and `<del>`, both keys are `data-author` and `data-datetime` on the comment span, and the importer reads them back (C2-M-044). Clause cases CC-2188 to CC-2200. Measured on `carve-js` `a5a7bbd2`: the controls CC-2190, CC-2193, CC-2195 and CC-2198 pass; the other nine fail, since the comment takes no block and `author` goes out unchanged.

- `carve-js`, `carve-php` and `carve-rs`: attach the block to the editorial comment, and map the keys in the HTML writer and importer.

The amendment of the same day (#6788) reads a ranged comment, the `comment-start` and `comment-end` spans Pandoc writes for a word processor comment, as a point comment at its start and reports the lost range with `import-structure-repaired` (C2-M-113, C2-M-082). Clause cases CC-2201 to CC-2204; CC-2204, a `comment-end` that ends no comment, is the control. Anchor-range comments of Word and Google Docs exports are not read as comments by any adapter yet, so they give no point comment to report; they wait for real clipboard captures (#6273).

- `carve-js`, `carve-php` and `carve-rs`: read the ranged comment and report its range.

## Engine gaps from the page break ruling of 26 November (#6793)

The ruling on #6793, as amended the same day, makes a page break a thematic break with the class `page-break` (`html.md`, "Page breaks", non-normative) and adds one sentence to C2-A-199: an importer that reads a page break from its source writes that thematic break, not `carve.style.pageBreakBefore`. The writer does not convert `pageBreakBefore`; C2-A-193 and CC-499 are unchanged. The convention already works in `carve-js` `next2` `71e03e1`, `carve-php` `next2` `6d209bb` and `carve-rs` `next2` `df4b350` (attach, `fmt`, render, HTML import of `<hr class="page-break">`).

- No engine port remains from the spec side. HTML import of `break-before: page` and `page-break-before: always` is C2-M-122 (#8617).

## Engine gaps from the unknown image alt ruling of 26 November (#6804)

The ruling on #6804 gives an image three states, alt text, unknown (neither `alt` nor `decorative`) and decorative (C2-A-115). The HTML importer maps an `<img>` with no `alt` attribute to the unknown state and `alt=""` to `decorative: true` (C2-M-050); the renderer writes no `alt` for the unknown state (C2-H-080); the writer writes it as `![](URL)` and reports `field-unspellable` at the image (C2-W-011). A parse of Carve source is unchanged: `![](x)` gives `alt: ""` in all three engines. Clause cases CC-2205 to CC-2216. Measured on `carve-js` `d71975e0`: the controls CC-2205, CC-2209, CC-2211, CC-2212, CC-2215 and CC-2216 pass; the reader refuses the unknown tree (CC-2206, CC-2210, CC-2213), and the importer still gives `alt: ""` for both HTML inputs (CC-2207, CC-2208, CC-2214).

- `carve-js`, `carve-php` and `carve-rs`: accept an image with neither field, import the three states, render the unknown state with no `alt`, and report it in the writer.

The maintainer ruling of the same day (option A) amends the writer part. A decorative image is written as `![](URL)` with no report (C2-W-011, C2-W-117, the C2-A-175 table): it reads back as an empty `alt`, which renders the same `alt=""`. An unknown alt is written as `![](URL)` and reported with the new render-loss code `image-alt-unknown` at the image. That code is no code of C2-W-134, so `write`, `format` and `carve import` return the source; the import writes the line on standard error and exits 0, and `--strict-losses` fails it with `render-loss` (C2-T-034). The `a11y/image-alt` reports text names the three states; its findings do not change. Clause cases CC-2207, CC-2208, CC-2213, CC-2214 and CC-2215 now read this way, and CC-2290 to CC-2294 add the CLI import of the three states, the strict refusal, the decorative write and the render back of `![t](x)`. Measured on `carve-js` `next2` `d4331d7e`: the controls CC-2291 and CC-2294 hold; the writer still reports `field-unspellable` at `/decorative` and the reader still refuses the unknown tree.

- `carve-js`, `carve-php` and `carve-rs`: write a decorative image with no report, report an unknown alt with `image-alt-unknown`, and let `carve import` exit 0 on it outside `--strict-losses`.

## Engine gaps from the line options ruling of 26 November (#6791)

The ruling on #6791 documents line numbers and line highlighting as attributes, with no syntax: C2-H-211 names `.line-numbers`, `data-line-start` and `data-highlight`, C2-H-212 the shape of their values for a host, and C2-H-213 that a code include sets no start of its own (the auto-ruled point 4). The amendment of the same day keeps the three line options of a captioned code block on its `<pre>` (C2-H-063), so `codeBlockRenderer` receives them (C2-H-206). Clause cases CC-2217 to CC-2229. Measured on the next2 heads of 26 November (`carve-js` `71e03e17`, `carve-php` `6d209bb9`, `carve-rs` `df4b3504`): every case passes except CC-2218, CC-2227 and CC-2228, the captioned path, in all three engines.

- `carve-js`, `carve-php` and `carve-rs`: write the line options of a captioned code block on its `<pre>`, not on the `<figure>`, and pass them to `codeBlockRenderer` in the node's `attrs` (CC-2218, CC-2227, CC-2228).

## Engine gaps from ruling audit group 2 (#6812: #6605, #6235)

The audit of the ruling on #6605 keeps the value the ruling dropped: an authored attribute of `<abbr>`, `<kbd>` or `<time>` with the name of the key the element gives is the key in upper case, `ABBR`, `KBD` or `TIME`, at its place among the other keys and not reported (C2-M-047, C2-M-052). The span keeps that spelling apart from the lower-case key (C2-A-035), and its render reads back the same way (C2-H-075). Clause cases CC-2230 to CC-2233. Measured on the `next2` heads `carve-js` `3887090a`, `carve-php` `8fd0c4af` and `carve-rs` `afed9a76`: `carve-js` and `carve-rs` drop the attribute and report `import-attribute-dropped`, and `carve-php` refuses the tree with `duplicate-attribute-key`.


The audit of #6235 keeps the comments of a wrapper the note pass drops: they take its place (C2-M-109), and the mapping reads them, a raw block with `rawHtml` on and an `import-element-dropped` report with it off (C2-M-110). Clause cases CC-2234 to CC-2236. Measured on the same heads: all three engines drop the comments with the wrapper and report nothing.

- `carve-js`, `carve-php` and `carve-rs`: keep the colliding attribute as the upper-case key, and move the comments of a dropped wrapper to its place.

## Engine gaps from the ruling audit, group 1 (HTML table import), of 26 November (#6812)

Mark's option A on #6812 ships the four audit findings on HTML table import in 0.2.0. Measured on `carve-js` `next2` `3887090`; `carve-php` and `carve-rs` implement the replaced readings (their lines on #6663, #6664, #6623 and carve-js#5574 are ticked) and were not measured.

- #6663: a valid `header-rows` count sets the head of a pipe table as on a delimited table, whatever its cells (C2-B-186); the importer keeps the `<td>` of the head as data cells with no report (C2-M-037), and the writer writes `header-rows` on a pipe table whose head holds a data cell (C2-W-066). `deprecated-table-attribute` has a new message. Failing: CC-2100 to CC-2103, CC-2237 to CC-2242; passing controls CC-104, CC-2104, CC-2243.
- #6664: an empty `body-rows` with a `footer-rows` count of all the rows makes every row a footer row (C2-B-187), and the writer writes `{footer-rows=N body-rows}` for a table of only a foot whose first row has header cells only (C2-W-136). Failing: CC-2068, CC-2244 to CC-2247, CC-2249; passing control CC-2248.
- #6623: in a table with no `<thead>`, an unscoped `<th>` of the leading all-`<th>` rows that stay in the first body takes `scope` `col`, which the writer reports, so `carve import` refuses the file (C2-M-037, C2-W-011). Failing: CC-2063, CC-2250; CC-2251 is a CLI case.
- carve-js#5574: the `width` declaration of a `<col>` style that applies is the last one marked `!important`, else the last one, and gives a width only where it is `N%`; an important width is reported (C2-M-041). Failing: CC-2252 to CC-2256; passing controls CC-2046 to CC-2052, CC-2257.

- `carve-js`, `carve-php` and `carve-rs`: implement the four changes above.

## Engine gaps from the comment block strip ruling of 26 November (#6465)

The ruling audit of 26 November replaced the ruling on #6465: C2-B-029 strips the body of a comment block by at most the indent of its opener, also inside a line block, so a straddling tab before the opener is stripped from each body line. C2-B-029 now names the comment block and the line block. Clause cases CC-2263 and CC-2264. Measured on `carve-js` `next2` `d4331d7e`, `carve-php` `next2` `8fd0c4af` and `carve-rs` `next2` `afed9a76`: all three keep the opener's indent in a comment block inside a line block (`"\tc\td"`, `"  c"`) and strip it elsewhere.

- `carve-js`, `carve-php` and `carve-rs`: strip a comment block inside a line block by its opener's indent (CC-2263, CC-2264).

## Engine gaps from the writer findings of the 0.2.0 ruling audit (#6812, group 3)

#3598: the writer reports root `metadata.fields` with `field-unspellable` also beside a leading frontmatter node, which it still writes unchanged (C2-W-011, C2-A-193); C2-W-002 and C2-W-117 drop that exception. CC-501 now expects the loss. Measured on the next2 heads of 26 November (`carve-js` `3887090a`, `carve-php` `8fd0c4af`, `carve-rs` `afed9a76`): all three write the source and report nothing.

- `carve-js`, `carve-php` and `carve-rs`: report `/metadata/fields` beside frontmatter too (CC-501).

#6727: the open fence of C2-W-123 is written only before a line comment other than a region marker. A region marker closes the container itself (C2-B-137), so the fence keeps its closer and one blank line stands before the marker (C2-W-034). Where the open fence is written and the value ends in an empty line, the writer reports `field-unspellable` at `value`. Clause cases CC-2265 to CC-2269. Measured on the same heads: all three write the open fence before a marker (CC-2265 to CC-2267 fail); for CC-2268 `carve-js` and `carve-rs` report the loss and `carve-php` reports `writer-refused`; CC-2269 passes everywhere.

- `carve-js`, `carve-php` and `carve-rs`: close the fence before a region marker (CC-2265 to CC-2267).
- `carve-php`: report `field-unspellable` for the lost empty line instead of `writer-refused` (CC-2268).

## Ruling audit group 5 of 26 November: ids, tables of contents, numbering (#6812)

C2-H-103 and C2-H-105 make a streaming renderer wait for every generated id before it writes a note mark (#6055). C2-X-077 counts the top-level headings for `carve.headingNumbers`, `carve.toc` and `carve.tocPlacement` whether `sections` is on or off, and leaves a cross-reference to a heading without a number to the core (#6531, EXT-113 to EXT-116). C2-H-123 reads `renderers` in both modes, and `mode` selects the channel (carve-js#5309, EXT-117 to EXT-119). Measured on `carve-js` `next2` `d4331d7`, `carve-php` `next2` `8fd0c4a` and `carve-rs` `next2` `afed9a7`: all seven cases pass in all three engines.

## Engine gaps from ruling audit group 8 (#6812: #6499, #6768, carve-rs#4838, #6771)

The audit of #6499 separates the Djot gate from the 0.1 gate: every `djot-` row of `data/lint-rules.json` has the default `off`, and only `rules` turns one on, never a `carve: 0.1` declaration or `upgrade` (C2-W-156, C2-T-031, C2-T-049). Before, `carve fix` rewrote declared 0.1 text by its Djot reading, `a_b_c` to `a{/b/}c`. CC-1831, CC-1832, CC-1834, CC-1835, CC-1837, CC-1838, CC-1840, CC-1841, CC-1843, CC-1844, CC-1846, CC-1847, CC-1849, CC-1850, CC-1953, CC-1957, CC-1961, CC-1968 and CC-1973 now expect the rule off; CC-1952, CC-1955, CC-1956, CC-1959, CC-1960, CC-1963 to CC-1967, CC-1970 to CC-1972 and CC-1975 to CC-1978 turn their rule on with `rules` instead of `upgrade`; CC-1932, CC-1933, CC-1937, CC-1938, CC-1942 and CC-1943 expect `fix` to keep the source, and CC-1353 adds `--rules` for the tilde conflict. Measured on `carve-js` `next2` `d4331d7e`, `carve-php` `8fd0c4af` and `carve-rs` `afed9a76`: all three turn the `djot-` rules on through the declaration and `upgrade`.

- `carve-js`: the new defaults arrive with the spec pin.
- `carve-php` and `carve-rs`: set the thirteen `djot-` rows to `off` in their rule lists.

The audit of #6768 specifies the options that UPGRADING names: the library call of `carve.smartQuotes` takes the four quote glyphs and that of `carve.tabNormalize` a `width` (C2-X-073, C2-X-075). They are no renderer options of the catalog rows, so `--extension-options` refuses them and the command line has no spelling for them. Clause cases CC-2295 to CC-2297. All three engines already behave so; no port.

The audit of carve-rs#4838 settles two conflicts. C2-T-008 refuses an unlisted flag unless the engine offers it as a further flag of C2-T-003, which now names the Rust engine's `--quote-locale`. The renderer option `locale` of `carve.smartQuotes` takes any string (the new schema field `open`), matched as C2-X-075 says: ASCII case ignored, `_` read as `-`, the value, then its language, then `en`. CC-2148 now expects `xx` to render `“a”`; new clause cases CC-2298 to CC-2300. Measured on the same heads: the three CLIs refuse every locale outside the row through `--extension-options`, while the three libraries and carve-rs `--quote-locale` already fall back.

- `carve-js`, `carve-php` and `carve-rs`: take any string for `locale` in `--extension-options` and the `renderers` option, and fall back as the libraries do.

The audit of #6771 asks for the rendering contract of `carve.listTable`, which C2-B-188 left to the extension. C2-X-078 states it: which div the transform claims, the attributes and caption of `<table>`, rows and cells, padding of short rows, head and footer rows, header columns and the key `header`, the cell keys that are read and not written, and block cells. Clause cases CC-2301 to CC-2312. Measured on the same heads: `carve-js`, `carve-php` and `carve-rs` render all twelve alike, except that `carve-rs` writes a second `style` attribute for `align` beside an authored `style` (CC-2308).

- `carve-rs`: append the alignment declaration to an authored `style` of a list-table cell (C2-H-057), as the pipe table does.

## Engine gaps from the ruling audit, group 7 (tooling), of 26 November (#6812)

Mark's option A on #6812 ships the audit finding on #6099 in 0.2.0. The auto-ruling on #6099 closes the number domain of a tree instead of widening the encoder: every number is a finite binary64 value, and a reader refuses a number whose RFC 8785 spelling does not denote the number its JSON text gives (C2-A-219). Fingerprint cases may now decode a `json` input. Clause cases CC-2313 to CC-2322. Measured on the next2 heads of 26 November (`carve-js` `d4331d7e`, `carve-php` `8fd0c4af`, `carve-rs` `afed9a76`):

- `carve-js`: reads `9007199254740993`, `12345678901234567890`, `0.10000000000000000001` and `2e-324` as rounded values. Failing: CC-2313 to CC-2316, CC-2318, CC-2319.
- `carve-php`: the same, and writes `1e400` as `null`. Failing: CC-2313 to CC-2319.
- `carve-rs`: the same as `carve-js`, refuses `1e400` with no path, and writes `1.0` and `-0` as `1.0` and `-0.0`. Failing: CC-2313 to CC-2319 (CC-2317 on the path), CC-2321, CC-2322.

## Engine gaps from the provisional key ruling of 26 November (#6813)

The ruling on #6813 adds a sentence to C2-W-075: a reference whose key differs only in a form the rounds of C2-W-088 read for a time incurs no loss when the whole output, after the rounds, their fallback and the verbatim restoration, reads back as the tree. 0.1.17 and 0.1.18 write such a document unchanged. Clause cases CC-2323 (122 lines of collapsed references past the C2-I-118 cap, no loss) and CC-2324 (121 lines, with the output bytes). Measured on 26 November: `carve-php` `next2` `8fd0c4af` and a `carve-rs` `next2` release build pass CC-2324, and so does `carve-js` with its key-loss report deferred; `carve-js` `next2` `d4331d7e` reports `field-unspellable` on 14 keys there. On CC-2323 `carve-js` reports 15 keys, `carve-php` refuses with `writer-refused` and `carve-rs` reports `structure-unspellable` and refuses. In `carve-js` the rounds at 122 lines escape openers outside the references that the verbatim restoration does not read back with, so deferring the report alone does not pass CC-2323 there.

- `carve-js`: defer the key-loss report of the rounds and check the final output (CC-2323, CC-2324).
- `carve-php`: end the repair cycle and check the final output (CC-2323).
- `carve-rs`: defer the structure-loss report and check the final output (CC-2323).

## Engine gaps from the lint ruling audit of 26 November (#6812, group 6)

The ruling audit of 26 November amends four lint rulings. `heading-marker-mixed` matches the heading marker in `opener_text`, behind any attribute lines, and keeps the first heading's whole range (#6177). `unattached-inline-attribute` reads the lines of a line block, and leaves a run at the start of one to `block-marker-as-text`; caption and description text is read in their paragraphs (#6176). Every entry that has `file` carries `includedBy`, the chain of its first reach (C2-T-020, C2-N-063, C2-N-087, carve-js#5056), and a clause case may state it. `broken-fragment-link` is suppressed only while an extension that generates ids is registered (C2-X-079): a row of `data/extensions.json` marked `ids`, or any extension that is no row there; the run fact `id_extensions` of C2-W-150 gives the list, and C2-T-042 says that `lint` reads `headingIds` and no other render option (#6104, auto-ruled with a codex high cross-check). Clause cases CC-2325 to CC-2340. Measured on the next2 heads of 26 November (`carve-js` `d4331d7e`, `carve-php` `8fd0c4af`, `carve-rs` `afed9a76`).

- `carve-js`, `carve-php` and `carve-rs`: report `heading-marker-mixed` for an attributed heading (CC-2325 to CC-2327), `unattached-inline-attribute` on a line of a line block (CC-2329, CC-2330), and `broken-fragment-link` while only extensions that generate no ids are registered (CC-2337, CC-2338).
- `carve-php` and `carve-rs`: give `includedBy` on every entry that has `file` (CC-2335, CC-2336). `carve-js` already does.

## Engine gaps from the snippet ruling of 26 November (#6395)

Named snippets enter 0.2.0 core: `{$name}:` definitions, `{{ $name }}` uses, the expansion pass with its limits, the HTML carriers and their import (C2-B-236, C2-B-237, C2-I-128, C2-A-220, C2-A-221, C2-N-090 to C2-N-096, C2-H-214 to C2-H-217, C2-W-159). The `{#id}:` line reserved by C2-B-236 before is text with no finding. The conformance harness gains `host.limits` and the `setValue` document transform (`conformance/README.md`).

- `carve-js` first, then `carve-php` and `carve-rs`: parse, render, lint, write and import snippets (CC-2347 to CC-2397), and stop reporting `reserved-syntax` on a `{#id}:` line (CC-2118, CC-2124, CC-2172 to CC-2174).

## Engine gaps from the kept image paragraph ruling of 26 November (#6832)

The ruling on #6832 keeps the `<p>` of a paragraph that C2-H-034 or C2-H-040 would write bare when its bare form would not import as that one paragraph: its content is only images, whitespace and comments (Exception C2-M-013), or a bare block image of the same item follows it (C2-M-012) (C2-H-018). Under `roundtrip` the `data-carve-tight` carrier stands over such a `<p>` (C2-H-186); without it a tight list with more than one item and such an item reads as loose, a listed loss (C2-M-091). C2-M-033 is unchanged. Clause cases CC-2398 to CC-2415. Measured on `carve-js` `next2` `1bfbf6ed`: the imports CC-2400, CC-2401, CC-2404, CC-2405, CC-2408 and CC-2411 and the loose controls CC-2413 to CC-2415 pass; the renders write the paragraph bare (CC-2398, CC-2399, CC-2402, CC-2403, CC-2406, CC-2407, CC-2409, CC-2410), and the importer ignores the carrier over the kept `<p>` (CC-2412).

- `carve-js` first, then `carve-php` and `carve-rs`: keep the `<p>` in the render, and read `data-carve-tight` over it in the importer.
- carve-js `upgrade`: U-444 compares the bare 0.1 paragraph with the kept 0.2 `<p>` at these paragraphs only and reports each one, since 0.1 (carve-js 0.1.17) wrote them bare. The readiness replay source `pack/guards-01.json/guards-1785583e345b` was refused with `upgrade-mismatch` under U-021.

## Engine gaps from the carve-php toc renderer ruling of 26 November (carve-js#5309)

The ruling on carve-js#5309 for carve-php: a factory may ship a renderer, but the host still registers it through `renderers`. Without a `renderers` entry, `carve.toc` and `carve.tocPlacement` write their fallback and report `extension-fallback-rendered` in both modes (C2-X-052, C2-X-035, C2-H-123; EXT-120 to EXT-123). Measured on `carve-js` `next2` `1bfbf6ed` and `carve-rs` `next2` `bc9c2e1b`: all four cases pass. `carve-php` `next2` `a2f92893` writes the `<nav>` from the renderer its definitions carry.

- `carve-php`: `tableOfContents()` and `tocPlacement()` carry no renderer; `renderers` with `standard` registers the bundled one.

## Engine gaps from the list-table clause cases of 26 November (#6835)

Two sentences of C2-X-078 had no clause case. A bare key has the empty value (C2-I-029), so a `header-rows`, `footer-rows` or `header-cols` without a value, like one with a quoted empty value, has no effect and is not written on `<table>`. A row item that holds anything beside its one list, a block after it, a block before it or a second list, leaves the div a core div. Clause cases CC-2416 to CC-2425. Measured on `carve-js` `next2` `1bfbf6ed`, `carve-php` `next2` `a2f92893` and `carve-rs` `next2` `bc9c2e1b`: all three pass the paragraph before the list (CC-2422), the paragraph indented into the cell (CC-2424) and the blank line between rows (CC-2425); all three read a key without a value as 1 (CC-2416 to CC-2419) and claim a row item with a block after its list or a second list (CC-2420, CC-2421, CC-2423).

- `carve-js`, `carve-php` and `carve-rs`: give an empty value of the three keys no effect, and leave a div whose row item holds more than one list a core div.

## Engine gaps from the list-table empty row ruling of 26 November (#6853)

The ruling on #6853 drops a list-table row that has no cell and no slot a row span covers, reports it with `import-structure-repaired`, and takes `header-rows`, `header-cols` and `footer-rows` over the rows that give an item (C2-M-112). A row that a row span covers entirely keeps its `^` item. Clause cases CC-2433 to CC-2436. Measured on `carve-js` `next2` `dc3ee6d` and `carve-php` `next2` `6d8ac3e`: both drop and report the row but count it, so they write `footer-rows=2` (CC-2433), `header-rows=2` (CC-2434) and no `header-cols` with a `header` key on each header cell (CC-2435); both pass CC-2436. `carve-rs` `next2` `b73cda8` has no `listTable` import yet.

- `carve-js` and `carve-php`: take the three counts over the rows that give an item.
- `carve-rs`: do the same as it implements `listTable`.

## Engine gaps from the snippet transform clause cases of 26 November (#6395)

Two shapes of the snippet ruling that a document transform meets had no clause case. A use the expansion pass refused keeps its `snippet-unresolved` finding when a transform then changes the view, since the pass runs once, before the first transform (C2-N-091, C2-N-093, C2-N-095). A definition an include brings is in the registry of the expanded tree and no node a transform inserted, so a transform that changes the view reports nothing for it, and it renders nothing (C2-N-090, C2-N-095, C2-H-214). Clause cases CC-2437 and CC-2438. Measured on `carve-js` `next2` `2924a6c2`: both pass. A case compares the message only where it states `messageWhen` (C2-T-020), so the wording of CC-2437 and CC-2367 is not part of the case (carve-js#5673). `carve-php` `next2` `6d8ac3e` and `carve-rs` `next2` `ac59de0` have no snippets yet and fail both.

- `carve-php` and `carve-rs`: keep the finding of a refused use through a transform, and report nothing for an included definition, as they implement snippets.

## Engine gaps from the loose list carrier ruling of 26 November (#6844)

The ruling on #6844 adds the presence carrier `data-carve-loose`: under `roundtrip` it stands on every loose list with two or more items, with no test on its items (C2-H-138), and the importer reads it as `list.spacing` `loose`. It is ignored on a one-item list, next to `data-carve-tight`, and where an item holds a bare paragraph run (C2-H-186); C2-M-033 applies only when no spacing carrier was accepted. C2-H-195 row 6 is gone and the later rows move up by one. The reserved names are 24 (C2-H-115), the importer reads 23 carriers (C2-H-120), and C2-H-182 names all 24. Clause cases CC-2440 to CC-2454, and CC-2414 now expects the carrier.

- `carve-js` first, then `carve-php` and `carve-rs`: write `data-carve-loose` in the render, read and ignore it in the importer, and drop it as an authored attribute.

## Engine gaps from the list-table alignment ruling of 26 November (#6858)

The ruling on #6858 (options A and D) amends C2-X-078. A cell's `align` and `valign` are trimmed and folded to lower case as C2-H-015 reads `align`; a valid `align` is `left`, `right` or `center` and a valid `valign` is `top`, `middle`, `bottom` or `baseline` (C2-A-092). Another value has no effect, is not written, and leaves the cell its column's `aligns` or `valigns` entry. `aligns`, `valigns` and `widths` on the div follow the pipe-table rules (C2-B-211, C2-B-212, C2-B-227): one bad entry invalidates the whole list, entries are case sensitive, and the keys are never written on `<table>` (C2-H-153). Whether a head-row cell's mark gives its column an alignment for the body (C2-B-213) is not ruled. Clause cases CC-2455 to CC-2463. Measured on `carve-js` `next2` `6f860a22`: it fails CC-2455 (an invalid cell value hides the column entry), CC-2456 (`baseline` is dropped), CC-2459 and CC-2460 (`aligns` is read entry by entry and ignoring case), and passes the other five. The triage on #6858 found `carve-php` and `carve-rs` rendering the same as `carve-js` on its inputs.

- `carve-js` first, then `carve-php` and `carve-rs`: give an invalid cell value no effect so the column entry applies, accept `baseline`, and read `aligns` and `valigns` of a list table as a pipe table reads them.

## Engine gaps from the snippet attribute line ruling of 26 November (#6865)

The ruling on #6865 (option B) applies C2-B-095 to a snippet definition: it takes the attribute line above it, the line's attributes first and then the marker's parts and glued blocks (C2-B-093, as C2-B-106 does for a link definition), and an id in that line makes the line below a paragraph that the attribute line applies to, with `snippet-definition-id` at its marker (C2-B-236). Clause cases CC-2464 to CC-2466. Measured on `carve-js` `next2` `b770d62d`: all three fail; it keeps only the line's classes and takes the id line as a definition with `attrs.id`. `carve-php` merges both classes (carve-php#6070) and holds the three cases until its snippet port lands; `carve-rs` has no snippets yet.

- `carve-js`: merge the line's attributes before the marker's, and make a line below an attribute line with an id a paragraph with `snippet-definition-id`.
- `carve-php`: refuse the definition under an attribute line with an id, as it ports snippets.
- `carve-rs`: both, as it implements snippets.

## Engine gaps from the block snippet use attribute line ruling of 27 November (#6896)

The ruling on #6896 (option A) names the block snippet use in C2-B-096: it takes no attribute line, because C2-A-221 and C2-I-128 give a use no attributes and the `snippet_use` schema has no `attrs`, `lang`, `dir` or `metadata`. The line above a block use stays a closed paragraph (C2-B-092), and the use below it is still a block use. A snippet definition still takes its line (#6865). Clause cases CC-2487 to CC-2490. Measured on `carve-js` `main` `04fbb8ab`: all four fail; it attaches the line to the use, renders no paragraph for it and drops it on a round trip. `carve-php` and `carve-rs` run the cases in their snippet ports.

- `carve-js`: leave the line above a block use to the paragraph.
- `carve-php` and `carve-rs`: the same, as they port snippets.

## Engine gaps from the appended definition ruling of 26 November (#6866)

The ruling on #6866 (option A, narrowed) adds a fourth exemption to C2-A-145: in the children of an include with a line, region or section selection, a selected block and a definition appended under C2-N-020 or C2-N-031 are not compared, since the definition keeps its file position; the selected blocks stay ordered among themselves, and so do the appended definitions. No tree changes. The tree gate takes the exemption (`scripts/spec2-trees.mjs`), with the positioned trees of CC-2373 and of a section selection and a refused tree whose appended definitions stand out of file order (`trees/positions.json`). Clause case CC-2467 renders the section selection; `carve-js` `next2` `b770d62d` passes it.

- `carve-php`: take the exemption in its tree gate and release CC-2373.
- `carve-rs`: give CC-2467 its tree as it implements section selections and snippets.

## Engine gaps from the pipe-table head ruling of 26 November (#6860)

The ruling on #6860 (option 1) widens the pipe half of C2-W-066: a pipe table takes `header-rows`, 0 included, wherever the rows and keys the writer writes would give, without it, a head other than the tree's, the head of C2-B-178 ended above the foot where the empty `body-rows` of C2-B-187 applies. A companion sentence in C2-W-136 makes no `body-header-rows` or `body-header-cols` beside a `body-rows` that `attrs` keeps; the leading header rows of a body then keep their marks. Every source tree now has a spelling, as C2-W-011 says. Clause cases CC-2468 to CC-2471; CC-2070, CC-2242 and CC-2249 keep their expected output. Measured on `carve-js` `next2` `b770d62d`: it fails CC-2468 (`{body-rows=0 body-header-rows=1}` with `field-unspellable`), CC-2469 (drops `header-rows`, so the foot reads back as head) and CC-2470 (drops the kept `body-rows=x`), and passes CC-2471.

- `carve-js` first, then `carve-php` and `carve-rs` as they port #6663: write `header-rows` on a pipe table by comparing the head the written rows and keys give with the tree's, and make no body header lists beside a `body-rows` kept in `attrs`.

## Engine gaps from the kept body header list ruling of 26 November (#6874)

The ruling on #6874 (option 1) extends the #6860 sentence of C2-W-136: where `attrs` keeps any of `body-rows`, `body-header-rows` or `body-header-cols`, the writer makes none of the three. The leading header rows of the body keep their marks, and C2-W-066 writes `header-rows` to end the head above them. A tree with more than one body, an empty body or a `rowHeadColumns` beside a kept key has no such spelling: it is written from the table fields, and the kept key is reported `field-unspellable`. Clause cases CC-2472 to CC-2474. Measured on `carve-js` `next2` `4e115341`: it fails CC-2472 (`{body-rows=0 body-header-rows=1}` above `| h |`) and CC-2473 (`{body-header-cols=1 body-rows=0 body-header-rows=1}` above `| h |`, which reads back with `rowHeadColumns` 1 and no report), and passes CC-2474.

- `carve-js` first, then `carve-php` and `carve-rs` as they port #6663: make no `body-rows`, `body-header-rows` or `body-header-cols` beside any of the three kept in `attrs`.

## Engine gaps from the envelope decode ruling of 27 November (#6888)

The ruling on #6888 (reading A) replaces the C2-A-013 sentence "The envelope does not change the tree": `decodeTree` of an envelope appends to the root's `extensions` each envelope declaration whose name the root lacks, after the root's own, in envelope order. Clause cases CC-2482 to CC-2484. Measured on `carve-js` `0e36b16b`, the carve pin: it fails CC-2482 (the decoded tree has no `extensions`) and CC-2484 (the envelope-only `x.b` and `x.d` are dropped), and passes CC-2483. The ticket measured `carve-php` and `carve-rs` dropping the envelope declarations the same way.

- `carve-js` first, then `carve-php` and `carve-rs`: lift the envelope-only declarations onto the root in `decodeTree`.

## Engine gaps from the reference tooltip ruling of 28 November (#6973)

The ruling on #6973 (reading A) keeps C2-A-115 as written: a resolved reference link or image carries its definition's `tooltip` in the tree, next to `href` or `src`, as `data/ast-results.json` lists it. Clause cases CC-2510 to CC-2513 pin the field on a full, a collapsed and a shortcut reference link and on a reference image. The clause cases CC-102, CC-1787, CC-1791, CC-1793, CC-1794, CC-1796, CC-1890, CC-1892, CC-1895, CC-1897 and CC-1899 compare result fields too, so their expected reference links now carry the tooltip of the definition as well. HTML output does not change.

- `carve-js` first, then `carve-php` and `carve-rs`: copy `tooltip` from the definition where resolution copies `href` and `src`.

## Engine gaps from the nested anonymous div lint ruling of 28 November (#6974)

The ruling on #6974 (option D) narrows message 0 of `colon-fence-length-mismatch`: a bare run that opens an anonymous div is not reported when that div has its own closer, a later bare run for which the div is the innermost open container it is long enough for, so that the run closes this div and no enclosing one. A div that runs to the end of its container is still reported with message 0, and the two "closes" messages stay. Every div the writer writes has its own closer (C2-W-039), so `fmt` and importer output pass the rule. The data row reads the new line field `own_closer`. Clause cases CC-2514 to CC-2517; CC-885, CC-886, CC-1148, CC-1380, CC-1381, CC-1394 to CC-1396 and CC-1785 do not change.

In the trap from #1727, `:::: note`, `body`, `:::`, `more`, `::::`, the last run closes the div the `:::` opened and not the admonition (C2-B-125), so that div has its own closer: the rule reports the last run with message 2, and `unclosed-container-fence` reports the admonition (CC-2516).

- `carve-js` first, then `carve-php` and `carve-rs`: compute `own_closer` and skip message 0 where it holds.
- The lint marker on the Word sample in `docs/html-import-contract.md` goes once the engines follow.

## Engine gaps from the image without src ruling of 28 November (#6975)

The ruling on #6975 reads C2-M-050 as #6804 read it for `alt`: an `<img>` with no `src` attribute is an `image` with no `src` field, and keeps its `alt`, its `tooltip` from `title` and its other attributes. The importer reports nothing. The writer writes such an image, one with neither `src` nor `key`, with an empty destination, `![alt]()`, and reports the new render-loss code `image-src-unknown` at the image (C2-W-011). Like `image-alt-unknown`, it is no code of C2-W-134, so `write`, `format` and `carve import` return the source; the import writes the line on standard error and exits 0, and `--strict-losses` fails it with `render-loss` (C2-T-034). Lazy-loading markup such as `<img data-src="x.png" alt="A">` no longer loses its alt text and attributes. Clause cases CC-2518 to CC-2522. Today every engine imports such an `<img>` as its alt text and drops its `title` without a report.

- `carve-js` first, then `carve-php` and `carve-rs`: import an `<img>` with no `src` as an image with no `src`, write it with an empty destination and report `image-src-unknown`, and let `carve import` exit 0 on it outside `--strict-losses`.

## Engine gaps from the color swatch ruling of 28 November (#6971)

The ruling on #6971 (option A) reads C2-X-074 as written: the `color` matcher of `carve.colorSwatch` claims every `:color[value]`, and a value that is no color writes the fallback of the claimed node, the value as text. With attributes the fallback stands in a span that carries them (C2-X-035). Extension case EXT-124. Today every engine leaves such a value unclaimed, and it renders as the core span `<span class="ext-color">nope</span>`.

- `carve-js` first, then `carve-php` and `carve-rs`: claim `:color[value]` for any value and render the fallback when the value is no color.

## Engine gaps from the picture ruling of 28 November (#6976)

The ruling on #6976 reads the run test of Exception C2-M-013 through the treatments of C2-M-056: an element read with `unwrap` stands for its children, and an element read with `drop` counts as nothing. A `<picture>` around one `<img>` and its `<source>` elements therefore counts as that `<img>`, and a bare block-level `<picture>` gives an image paragraph, `role: "image"`, as a bare `<img>` does and as a `<picture>` inside a `<p>` already does (C2-M-023). `carve import` of such HTML writes `![B](b.png)` and exits 0. Clause cases CC-2523 to CC-2527. Today every engine reads the bare `<picture>` run as one ordinary paragraph that the writer cannot spell, and the import is refused with `field-unspellable`.

- `carve-js` first, then `carve-php` and `carve-rs`: in the image-run test of Exception C2-M-013, look through `unwrap` elements and skip `drop` elements.

## Engine gaps from the empty HTML item fix of 30 November (#7157)

C2-M-116 fills a `list_item` or `definition_description` that holds no block after C2-M-069 with one empty line comment, the tree of `- %%` or `: %%`, with nothing reported, so `carve import` writes an empty `<li>` as `- %%` and an empty `<dd>` as `: %%`, as 0.1 wrote `- {empty}`. Clause cases CC-2610 to CC-2616. Today every engine leaves the node empty, the writer cannot spell it (C2-W-057) and the import is refused with `structure-unspellable`.

- `carve-js` first, then `carve-php` and `carve-rs`: fill the empty item and description.

## Engine gaps from the migrated writer trees of 30 November (#6943)

CC-2619 to CC-2637 hold the 19 migrated 0.1 trees on which the canonical writers chose different spellings for one tree (C2-W-088 to C2-W-096, C2-W-125, C2-W-146). The expected source is what `carve-js` main writes. Measured on the engine main heads of 30 November.

- `carve-php`: CC-2625 writes the strong around a star before a combining mark braced, `{*a*́ b*}`; CC-2637 escapes the 200 inner openers and closers of the bracket run nested past the cap, where only the innermost closer takes a backslash.
- `carve-rs`: CC-2629 leaves the star after the soft break bare, `/*/`, where the reported star kind escapes it, `/\*/`.

## Math import: the math role and line edges of a math value (#7183, #7186)

C2-M-023 gives `role: "math"` only to a paragraph whose one display `math` node holds no line feed (C2-A-184, C2-B-198), so a multi-line formula imports as an ordinary paragraph instead of a role the writer cannot spell. Clause cases CC-2638 to CC-2641; `carve-js` main passes them since 1797736.

C2-M-117 removes spaces and tabs beside each line feed of a math value and reports `import-whitespace-normalized`: a parse keeps none at the edges of a paragraph line (C2-W-016, C2-W-151), and 0.1.17 dropped them too. An indented LaTeX environment imports instead of being refused with `field-unspellable`. A space a backslash escapes before a line feed stays, as a parse keeps it (C2-I-002). Clause cases CC-2642 to CC-2649.

- `carve-js`: C2-M-117 (CC-2642 to CC-2645, CC-2647, CC-2649), then `carve-php` and `carve-rs`.
- `carve-rs`: the C2-M-023 condition, in its port of 1797736.

## Engine gaps from the TOC placement budget of 1 December (#7241)

C2-X-081 restores the 0.1 output budget of repeated `::: toc` placements: they share 1,000,000 bytes or 8 times the source bytes, and a placement past it writes its named `<nav>` without a list, with nothing reported. Readiness case EXT-136 (1,000 placements, 50 headings). `carve-js` main passes it since 97f2fcd5.

- `carve-php` and `carve-rs`: port 97f2fcd5 (EXT-136).

## Engine gaps from the nested figure ruling of 2 December (#7300)

C2-M-043 names `figure_group` among the blocks that carry a caption, so a figure around one figure group collapses into it, and C2-M-118 repairs a figure group that an import places inside another one into a div with the class `figure`, its caption as the div's last blocks, reported with `import-structure-repaired`. Examples 66 to 69 of `import-html.md` and clause cases CC-2736 to CC-2744. Today every engine leaves `figure_group` out of its caption-slot test and stacks two groups: `carve-js` and `carve-rs` refuse the import with `structure-unspellable`, and `carve-php` writes nested fences with no report.

- `carve-js` first, then `carve-php` and `carve-rs`: count `figure_group` in the caption-slot test and repair nested groups.

## Engine gaps from the Djot block attribute ruling of 2 December (#7402)

On Djot import a block attribute applies only to the next block in its own container. A group that a container close, a blank line or the end of the document leaves pending is dropped and reported as `import-attribute-dropped` with `foreignType` `block_attributes`, where djot.js 0.3.2 carries it onto the next block outside. Clause cases CC-2695 to CC-2699 and CC-2800 to CC-2808, readiness case REG-RS5212.

- `carve-js`: markup-carve/carve-js#6105.
- `carve-php` and `carve-rs`: port it (CC-2695 to CC-2699, CC-2800 to CC-2808, REG-RS5212).

## Engine gaps from the HTML rowspan zero ruling of 3 December (#7438)

C2-M-039 gives an HTML `rowspan="0"` the remaining rows of its HTML row group. If C2-M-037 moves leading rows into the head, the span stops at the last row of its Carve group and is reported with `import-structure-repaired`, also when it is cut to one row. A `rowspan` of 0 in the last row of its HTML group gives no span and no report. Clause cases CC-2833 to CC-2837 cover an implied body, the last row, an explicit head, and a body split by head promotion, once to two rows and once to one.

- `carve-js`, `carve-php` and `carve-rs`: implement the HTML row group span and the head promotion clamp (CC-2833 to CC-2837).

## Engine gaps from the wrapped alt text ruling of 3 December (#7516)

An imported image whose alt text holds a line feed is no block image (C2-M-023, C2-B-197), and its alt text is read in a form that source spells (C2-M-038, C2-M-043, C2-M-050). Clause cases CC-2922 to CC-2928, and four GFM and Djot import examples that end in `7516`.

- `carve-js`: the importer change is in markup-carve/carve-js#6176.
- `carve-php` and `carve-rs`: all of them.

## Engine gaps from the Djot link definition ruling of 3 December (#7495)

On Djot import, spaces and tabs after the destination of a link definition are dropped, on the first line and on each continuation line, where djot.js 0.3.2 reads the line as text. Clause cases CC-2901 to CC-2905.

- `carve-js`: the importer change is in markup-carve/carve-js#6163.
- `carve-php`: the split form (CC-2903, CC-2904). `carve-rs`: all of them.

## Engine gaps from the attribute value line break ruling of 3 December (#7519)

A line break in an HTML attribute value or in a Markdown link title is one space, reported with `import-whitespace-normalized`, and the import goes on (C2-M-052). Clause cases CC-2010, CC-2011 and CC-2934 to CC-2938.

- `carve-js`, `carve-php` and `carve-rs`: read the line break as a space on import.

## Engine gaps from the HTML language value fix of 3 December (#7533)

On HTML import, a `lang` whose value is no language tag is the ordinary key `lang` (C2-M-052). Clause cases CC-2948 to CC-2951.

- `carve-js`, `carve-php` and `carve-rs`: keep such a value as a key.

## Engine gaps from the document language ruling of 3 December (#7545)

`carve import` reports the loss of the document `lang` or `dir` and writes the source; the loss does not fail the file alone (C2-T-034). Clause cases CC-2954 to CC-2957, CC-2958 and CC-2959.

- `carve-js`, `carve-php` and `carve-rs`: do not refuse a page for its document `lang` or `dir`.

## Engine gaps from the heading snippet lint rule of 4 December (#7619)

`snippet-in-heading-id` reports a heading whose generated id changes with a snippet (C2-N-097). Clause cases CC-3024 to CC-3029.

- `carve-js` first, then `carve-php` and `carve-rs`: the rule and its catalog row.

## Engine gaps from the host node identity namespace of 5 December (#6806)

Replaced on 7 December by the core `id` field of AST 3.0 (#7779, next section). C2-A-224 through C2-A-228 defined the optional declared `carve.identity` value, unique host supplied ids, patch preservation and reparse carryover for unambiguously matched nodes in an editing session. CC-3030 through CC-3033 and CC-3042 through CC-3044 stage acceptance, duplicate and empty id refusal, an opaque future optional version, declaration shape, structural walk order, and HTML rendering that ignores the value. They are expected gaps in engines without this feature; ordinary parsing still produces no ids.

- `carve-js`, `carve-php` and `carve-rs`: implement the namespace schema and reader checks; preserve ids through patching and unambiguously matched reparses. The matching rule does not require a new core call.

## Engine gaps from node identity as a core field, AST 3.0 (#7779)

The 0.2.1 release moves the tree contract to 3.0: node identity is the core `id` field (C2-A-224 to C2-A-228), the name `carve.identity` is reserved, a 3.0 reader refuses a 2.x tree, and `migrateTree` moves a 2.x tree to 3.0 (C2-A-229, C2-A-230). Every fixture tree now carries `astVersion` `"3.0"`, so every tree, parse, import, write and migrate case is an expected gap until an engine writes and reads 3.0. CC-3030 to CC-3033 and CC-3042 to CC-3044 restate the identity cases for the field; CC-3318 to CC-3323 add migration, idempotence, writer and authored-id cases.

- `carve-js` first, then `carve-rs` and `carve-php`: write and read `"3.0"`, refuse 2.x and `carve.identity`, add `id` to every node type, and move `migrateTree` and `migrate-ast` to 3.0.

## Engine gaps from cross-reference display forms (#6807)

CC-3035 to CC-3041 and CC-3045 to CC-3046 stage the opt-in `xrefDisplay` forms of C2-H-096. The default remains the 0.2.0 output.

- `carve-js`: add the render option and select the requested generated text.
- `carve-php`: port the option and selection after JavaScript.
- `carve-rs`: port the option and selection after JavaScript.

## Engine gaps from the definition attributes carrier of 6 December (#7441)

The maintainer ruling on #7441 adds the carrier `data-carve-ref-attrs` (C2-H-224, C2-H-225): under `roundtrip` a reference names the attributes and the language its definition merged into it, and the importer gives them back to the rebuilt definition, so an unchanged render keeps the shortcut form of a use whose definition carries a class (C2-H-188). Without the carrier, an attribute block that makes the shortcut spelling a span leaves a full reference (C2-H-185). The reserved names grow from 24 to 25. Clause cases CC-3279 to CC-3286 and CC-3287, and Example 87 of `html.md`.

- `carve-js` first: the renderer writes the carrier, the importer reads it and tests the read-back with the reference's own attributes.
- `carve-php` and `carve-rs`: port after JavaScript.

## Engine gaps from the semantic name spelling of 7 December (#7779)

`carve.semanticSpan` claims no `:name[...]` form, as 0.2.0 already renders (C2-X-066). The migration notice `deprecated-semantic-name-form` reports the 0.1 spelling of `abbr`, `time`, `kbd`, `samp`, `var` and `dfn`, with the fix `[...]{name}`, and the upgrade entry U-449 rewrites it where the 0.1 host registered the semantic span extension. Clause cases CC-3324 to CC-3334 and extension case EXT-161.

- `carve-js` first: the rule, its fix and U-449 in `carve upgrade`.
- `carve-php` and `carve-rs`: the rule and its fix after JavaScript.

## Engine gaps from the import refusal ruling of 3 December (#7524)

The maintainer ruling on #7524 (option A, for `carve import` only) ends the refusal of a lossy import. Without `--strict-losses`, `carve import` writes the nearest source of the writer (C2-W-117), writes `field-unspellable` and `structure-unspellable` on standard error and exits 0 (C2-T-034). Only a `writer-refused` loss, a block group the writer stopped (C2-W-133), still fails the file with `writer-refused`. `--strict-losses` fails a lossy file with `render-loss` as before. The library is unchanged: `importDocument` already returned the nearest source with its report. Clause cases CC-2251, CC-2957 and the Djot cases CC-2670 and CC-2671 now expect the source and status 0; CC-3340 pins the strict refusal.

The same ruling adds `kinds` to `data/node-slots.json` (C2-A-026): the content kind of every slot, so `caption.short` is `inlines` and `caption.children` and `table_cell.children` are `blocks`.

- `carve-js` first: `carve import` writes the source and exits 0 on a `field-unspellable` or `structure-unspellable` loss, and fails only on `writer-refused`. Add a test that the writer, the escape rounds of C2-W-088 and the importers visit every `inlines` and `blocks` slot of `kinds`.
- `carve-php` and `carve-rs`: the same CLI change and the same coverage test.

## Engine gaps from the structured renderer output ruling of 8 December (#7839)

The maintainer ruling on #7839 (option B) replaces the HTML string an extension renderer returned with structured output: `element`, `text`, `fragment`, `content` and `raw` nodes (C2-X-083) that the host checks (C2-X-084) and serializes with escaping, the attribute and URL filters, the character replacement and the `idPrefix` mapping (C2-X-085). A `raw` node is written only for a renderer registered with `trustedRaw` (C2-X-086). The render host has one member list in every engine (C2-X-033), and the extension mechanism is frozen as of 0.2.1. Clause cases CC-3341 to CC-3357 use the fixed renderer spelling of `conformance/README.md` ("Options"). The standard renderers keep their HTML byte for byte, so no EXT case changes.

- `carve-js` first (carve-js#6405): the output types, the check and serializer at the renderer call site, the render host member list, the standard renderers ported to output nodes, and the readiness driver for the fixed renderer spelling.
- `carve-php` (carve-php#6886) and `carve-rs` (carve-rs#5625, carve-rs#5626): port after JavaScript, with the bindings that wrap a host renderer (carve-wasm, carve-py, carve-rb) and the readiness drivers.

## Engine gaps from the writer layout check ruling of 8 December (#7849)

The maintainer ruling on #7849 (option A) makes `write` and `writeWithDiagnostics` the calls that read a supplied sidecar (C2-W-001): a record that `data/layout-schema.json`, C2-L-008 or C2-L-058 refuses throws `CarveLayoutError` with the `path` and `reason` of `data/errors.json`, and nothing is written. A fact is judged by the type of the node its entry names in the given tree; an entry that names no node gets only the schema, order and range checks, and is then ignored (C2-L-058). C2-T-005 lists no `validateLayout`, so the engine-only validators leave the public API. The readiness runners replay the layout fixtures through `writeWithDiagnostics` of the tree of their source. Clause cases CC-3412 to CC-3426 refuse each malformed layout fixture on `write`; CC-3427 and CC-3428 pin the facts the writer ignores. Measured on `carve-js` `main` `436205df`: `write` refuses none of CC-3412 to CC-3426, and its `validateLayout` with the tree gives the pinned reason and path for all fifteen but also refuses CC-3427 and CC-3428.

- `carve-js` first: run the layout reader inside `write` and `writeWithDiagnostics`, judge C2-L-020 and C2-L-027 only on entries whose node type defines the fact, and remove `validateLayout` from the public exports.
- `carve-php` and `carve-rs`: the same check in the writer with the reason codes of `data/errors.json`, and remove `Carve::validateLayout` and `validate_layout` from the public API.

## Engine gaps from the include root ruling of 8 December (#7871)

The maintainer ruling on #7871 (option 1) makes the command line check `--include-root` before it reads any document: an empty value, a file or a path that does not exist is refused with `usage`, whether or not the document has an include (C2-T-018, C2-T-040). Clause cases CC-3433 to CC-3437 pin it. Measured on the engine `main` heads of 8 December: `carve-rs` `6066c2f1` passes all five; at the readiness baseline head `9c4e1f1e` it still reads the entry file first (CC-3437).

- `carve-js`: accepts an empty root and a file root (CC-3433, CC-3434, CC-3436) and reads the entry file before the root (CC-3437).
- `carve-php`: accepts an empty root (CC-3433) and reads the entry file before the root (CC-3437).

## Engine gaps from the lint entry order ruling of 8 December (#7897)

The maintainer ruling on #7897 orders the entries of a lint record by source position. An entry of an included file sorts at the include that read it, after the include's own entries, then by its own position; entries at one position follow their code, then the end of their range (C2-W-164). Clause cases CC-3444 and CC-3445 pin it.

- `carve-js`: lists the entries of included files after every entry of the input (CC-3445).
- `carve-php`: lists the entries of included files out of source order, a nested file's entries first (CC-3445).
- `carve-rs`: lists lint findings before earlier parse entries and included files last (CC-3444, CC-3445).

## Engine gaps from the included-from ruling of 9 December (#7929)

The maintainer ruling on #7929 (option A) ends the lint line of an entry from an included file with ` (included from SITES)`: the include sites of its `includedBy` chain, from the top-level document inward, each `FILE:LINE:COLUMN`, joined by ` > ` (C2-T-019). Clause case CC-3499 pins it. `carve-js` passes it.

- `carve-php`: writes no suffix (CC-3499).
- `carve-rs`: writes no suffix (CC-3499).

## Engine gaps from the inline spoiler ruling of 10 December (#8009)

The maintainer ruling on #8009 (option 1) moves the content of the inline spoiler into `children`, which its standard renderer writes, and keeps a copy in its fallback (C2-X-064). Resolution then visits the content on every path (C2-X-032), so a reference link inside a spoiler writes the link from source and from a parsed tree, at top level and inside a tab slot. Clause case CC-3542 pins the tree and replaces the shape of #6983; CC-3543 to CC-3546 pin the HTML. A `carve-js` main checkout with the matcher and renderer changed passes all five.

- `carve-js`: the matcher leaves `children` empty and the definition refuses non-empty `children`; the renderer writes the fallback (CC-3542 to CC-3546).
- `carve-php` (`typed-api`): the matcher and renderer port (CC-3542 to CC-3546).
- `carve-rs`: the matcher and renderer port (CC-3542 to CC-3546).

## Engine gaps from the closer chain ruling of 10 December (#8014)

The ruling on #8014 makes a repeated round of the C2-W-088 kind rescue escape a whole chain of braced closers `m}` in one text node at once, up to the first `{m` opener of that mark in it, so the rounds do not grow with the closers (C2-W-010, C2-W-088). Clause cases CC-3547 to CC-3549 pin it. Measured on the engine `main` heads of 10 December, `carve-js` `e72fdafb` and `carve-rs` `f8db1523`: both write CC-3547 and CC-3548 already, one round per closer.

- `carve-js`: escapes the last caret of the item in CC-3549 (`\{\^` for `\{^`), an escape of an intermediate round.
- `carve-rs`: the same (CC-3549).

## Engine gaps from the typed label contract of 10 December (#8042)

C2-H-125 permits a host label for each extension key, and C2-X-064 gives the block spoiler its own `carve.spoilerBlock` name. EXT-162 sets different inline and block labels and expects the block label as the summary. At the pinned readiness heads:

- `carve-js` writes the default `Spoiler` summary; carve-js#6515 supplies the block label.
- `carve-php` writes the default `Spoiler` summary.
- `carve-rs` refuses the qualified inline label with `CarveOptionError`.

## Engine gaps from multiline braced comment format stability (#8059)

Examples `writer-48` and `writer-49` pin the first and second formatter passes for a multiline braced comment whose closer keeps its canonical space (C2-W-003, C2-W-059, C2-W-088). The expected output agrees with the reference model.

- `carve-js`: `writer-49` drops one space before the closer on the second pass at `f8f85420`; carve-js#6518 fixes it.
- `carve-php`: `writer-48` and `writer-49` keep a different authored spelling.
- `carve-rs`: `writer-49` drops one space before the closer on the second pass.

## Engine gaps from a list quote around a multiline braced comment (#8068)

Examples `writer-50` and `writer-51`, and their positioned tree fixtures, pin the first and second formatter passes under a quote nested in a list item (C2-W-003, C2-W-059, C2-W-088). At the readiness baseline heads, carve-js, carve-php and carve-rs fail both examples and both tree fixtures. The carve-js fix is PR 6522; the carve-php and carve-rs checklist lines of #8068 cover their ports. carve-rs passes both since carve-rs PR 5853.

## Engine gaps from an output attribute name that starts with `_` (#7855)

The ruling on #7855 (option A) lets an output attribute name of an extension renderer start with `_`, as an authored key may (C2-I-030, C2-X-033, C2-X-084). CC-3571 pins a written `_k` attribute; CC-3572 pins that a name starting with `-` still fails the check.

- `carve-js`: refuses the `_k` name and writes the fallback (CC-3571).
- `carve-php`: the same, where its structured output check is ported (CC-3571).
- `carve-rs`: the same, where its structured output check is ported (CC-3571).

## Engine gaps from a misspelled label key (#8058)

The #8042 decision makes a label key that is neither a core key nor a qualified extension name an option error (C2-H-125). Import fixture `test-html-c0df670900` now expects the refusal category `usage` for `tabGroup`. carve-js and carve-php refuse the key and still skip the row in their fixture runners. carve-rs refuses it too since carve-rs PR 5851.

## Engine gaps from a formed value followed by an empty block (#8083)

CC-8083 pins a formed value bracket that does not pair with later text. CC-8084 adds a glued empty block to the span run. The empty block stays attached under C2-I-040, and both value brackets stay outside the lint pair scan under C2-W-107.

- `carve-js`: reports `inline-attribute-as-text` for both cases; carve-js#6528 fixes them.
- `carve-php`: reports the warning for CC-8083; carve-php#7322 fixes it.
- `carve-rs`: reports the warning for CC-8084 on main; carve-rs#5861 also still warns on CC-8084.

## Engine gaps from the arrow-run ruling of 12 December (#8096)

C2-I-115 makes every run of `-` or `=` with `<` before it, `>` after it, or both, and at least three characters long, an arrow, and C2-I-116 is deleted. The node keeps the canonical spelling as `source` (C2-A-098), so the writer writes `-->`, `<--`, `<-->`, `==>`, `<==` and `<==>` (C2-W-078). CC-8086 to CC-8101 pin each row of the ruling table for render and format; examples 100, 122 and 134 of the inline chapter change with them.

- `carve-js`: the cases fail at its pin until the carve-js port of #8096 merges and moves the pin.
- `carve-php`: held; the render cases of the long runs, `<->` and `<=>` and every format case with a long run fail until its port of #8096.
- `carve-rs`: held; the same cases fail until its port of #8096.

## Engine gaps from the amended arrow ruling and the exact comparison run (#8096, #8098)

The amended ruling of #8096 (05:00) makes the arrows a closed set (C2-I-115): `-->`, `<--`, `<-->`, `==>`, `<==` and `<==>`, and the long arrows `--->`, `<---`, `<--->`, `===>`, `<===` and `<===>` as six kinds of their own. A run of four or more hyphens or equals signs with `<` before it or `>` after it is text, and so are `<->` and `<=>`. Every arrow keeps its spelling as `source` (C2-A-098), so `fmt` rewrites no arrow (C2-W-078). #8098 gives `!=`, `<=` and `>=` their exact run (C2-I-117). CC-8090 to CC-8101 move to the amended table; CC-8104 to CC-8109 and example 135 of the inline chapter are new, and examples 100, 101, 122 and 134 change.

- `carve-js`: passes with the carve-js port of #8096 and #8098 that moves its pin to this commit.
- `carve-php`: held; the render and format cases of `<->`, `<=>`, the long arrows and the longer runs (CC-8090 to CC-8101, CC-8106 to CC-8109), CC-8104, CC-8105 and examples 100, 101, 122, 134 and 135 fail until its port of #8096 and #8098.
- `carve-rs`: held; the same cases fail until its port of #8096 and #8098.

## Engine gaps from the writer recovery cases (#8090 and #8091)

CC-8102 pins the first blank line required by C2-W-099 when a first paragraph would read as frontmatter on line one (C2-B-161). CC-8103 pins the escaped text backticks of the HTML import result under C2-W-088 and C2-I-015. Both cases expect no writer loss.

- `carve-js`: both cases fail before carve-js#6536; that PR implements the two Expected sections.
- `carve-php`: both cases pass on main and in v0.2.0.
- `carve-rs`: both cases fail until the carve-rs lines of #8090 and #8091 are ported.

## Engine gaps from the tree builder ruling of 13 December (#8043)

The maintainer ruling on #8043 (option A) adds twelve tree builders to the Library section (C2-T-082), named in each engine's casing as the render host members of C2-X-033: `text`, `emphasis`, `strong`, `code`, `link`, `paragraph`, `heading`, `listItem`, `bulletList`, `orderedList`, `table` and `codeBlock`. Each returns the engine's typed node and adds no second tree model. `conformance/builders.json` holds 29 staged cases (BLD-001 to BLD-029) of builder calls with the built children and the canonical source `write` gives for them (C2-T-083).

- `carve-js`: no builders yet; its port of #8043 adds them and tests them against the cases.
- `carve-php`: no builders yet; its port of #8043 follows the carve-js one.
- `carve-rs`: no builders yet; its port of #8043 follows the carve-js one, spelled `list_item`, `bullet_list`, `ordered_list` and `code_block`.

## Engine gaps from the cell alignment style ruling of 13 December (#8195)

The maintainer ruling on #8195 (option C) reads a table cell's `style` as declarations by the C2-M-041 procedure: a `text-align` or `vertical-align` declaration with a value of its set gives the alignment, as 0.1 read it, and the other declarations stay the `style` key, where 0.1 dropped them (C2-M-040, C2-M-055). CC-2053 now expects the alignment for the markdown-it spelling `text-align:right`; CC-8130 to CC-8135 add a missing semicolon, case and spacing, a mixed style, `!important`, a value outside the set and `vertical-align`. The shared fixture `test-html-018a86c3a7` expects the same reading.

- `carve-js` (carve-js#6592), `carve-php` (carve-php#7451) and `carve-rs` (carve-rs#5972) implement the ruling; `test-html-018a86c3a7` is no expected failure of any engine.

## Engine gaps from info-string line-option repair (#6948)

CC-8144 to CC-8151 pin the `lint --fix` translation of recognized code-fence line options into ordinary attributes. The fix keeps existing attribute values, and an unknown info word remains reported. C2-B-122 still drops these words during ordinary parsing; C2-T-049 applies the catalog fix only when requested.

- `carve-js` (carve-js#6600), `carve-php` (carve-php#7453) and `carve-rs` (carve-rs#5964) implement the catalog fix and the Markdown and GFM import of the recognized options, released in 0.2.2; CC-8144 to CC-8151 are no expected failure of any engine.

## Engine gaps from the December 16 nightly differential (#8261 to #8264)

The readiness baseline predates the following fixes. The JavaScript engine already matches all four cases.

- `carve-php` needs CC-8165 for the paragraph role loss after a final carriage return and CC-8167 for HTML whitespace in a tight image run.
- `carve-rs` needs CC-8166 for an empty abbreviation label, CC-8167 for the same image run and CC-8168 for list interruption at the block depth limit.

## Engine gaps for diagnostic positions (#8272 to #8274)

The readiness baseline predates the diagnostic range corrections.

- `carve-js` needs CC-8171 for the earlier definition, CC-8172 for the initial byte order mark and CC-8173 for a URL list token.
- `carve-php` needs CC-8169 to CC-8173 for both definition orders, the initial byte order mark and a URL list token.
- `carve-rs` needs CC-8169 to CC-8172 for both definition orders and the initial byte order mark.

## List interruption at depth 199 (#8268)

The baseline versions of `carve-js`, `carve-php` and `carve-rs` all start a second list in CC-8179. The new list and its item need two slots and only one remains.

## Engine gaps for lint defaults and contextual checks

The baseline versions of `carve-js`, `carve-php` and `carve-rs` still enable the style checks in CC-8264 to CC-8271. They report comparisons in CC-8272, product names in CC-8274, parenthetical words in CC-785, CC-1477, CC-1478 and CC-8276, equal alignments in CC-2009 and CC-8278, template slots in CC-8279 and CC-8280, and path slashes in CC-964, CC-1739, CC-8283, CC-8284 and CC-8289. The baseline engines also report a protected slash in CC-8287 and the second bare slot in CC-8288.

## Engine gaps for comment-shaped emphasis

The baseline versions of `carve-js`, `carve-php` and `carve-rs` report one matching end in CC-1063, CC-8210, CC-8211, CC-8214 and CC-8215. They also report nested formatting in CC-8212, CC-8213, CC-8260, CC-8261 and CC-8263. Only literal stars at both inner edges of bare emphasis count.

## Engine gaps in nightly fuzz cases (#8291 through #8295)

- The `carve-rs` baseline loses the bracket kind after a probe in CC-8205 (#8291).
- The `carve-php` baseline braces the emphasis after a strong closes early in CC-8206 (#8292).
- The `carve-php` baseline drops the empty quoted record from the tree in CC-8207 (#8293).
- The `carve-php` baseline omits the header row from the rendered table in CC-8208 (#8294).
- The `carve-php` baseline omits the quoted empty field from the formatted fence in CC-8209 (#8295).

## Engine gaps for attributes on fence openers (#7275)

C2-B-254 and C2-B-255 give the opener of a code fence and of a div without a sigil an attribute slot. No engine implements them yet; `carve-js` comes first.

- The baseline versions of `carve-js`, `carve-php` and `carve-rs` drop and report the attributes in CC-004, CC-020, CC-603, CC-1001, CC-1003, CC-1066, CC-8216 to CC-8233, CC-8245 to CC-8248, CC-8250, CC-8251, CC-8254 and CC-8255, the lint case CC-8249 and the block examples 112, 233, 298 and 299.
- They report `::: note{.x} y` in CC-8236 as `fence-opener-fallback`, and CC-1151 with the message that also named the language of a code fence.
- The `carve-rs` baseline adds a `fence-title-syntax` finding for the text behind the block in CC-8252.

## Engine gaps for final carriage returns

- CC-8302, CC-8303 and CC-8304 check the baseline writers when a line ending absorbs the only text in a description, heading or task. The current fixes are carve-js#6657 and carve-php#7548.

## Engine gaps in the December 18 nightly cases (#8329 through #8333)

- In CC-8297 (#8329), the `carve-php` baseline reports a value loss where the marker loses its text node. The `carve-js` and `carve-rs` baselines report extra diagnostics.
- The December 18 `carve-php` main indents the paragraph after a list fence during repair in CC-8298 and CC-8301 (#8330, #8331, #8332). CC-8299 covers the first pass.
- The `carve-js`, `carve-php` and `carve-rs` baselines miss the nearest spelling of the imported code span in CC-8300 (#8333).

## Engine gaps for stanza code across line boundaries

The JavaScript and Rust readiness baselines miss the exact diagnostic list in CC-8305 and CC-8306. Each line has its own inline children, so only the code node is lost. See [#8334](https://github.com/markup-carve/carve/issues/8334).

## Engine gaps for stanza lines in containers

The JavaScript, PHP and Rust readiness baselines omit container prefixes on continuation lines in CC-8307 through CC-8309. Quotes need a bare mark on blank lines and items need their content column on nonblank lines. See [#8338](https://github.com/markup-carve/carve/issues/8338).

## Engine gaps for math across stanza lines

In CC-8310 and CC-8311 the PHP baseline drops continuation prefixes. The JavaScript and Rust baselines can report a wrapper instead of the math span. See [#8341](https://github.com/markup-carve/carve/issues/8341).

All three baselines report the math of CC-8310, CC-8311, CC-9352 and CC-9353 without the marks around it. See [#8855](https://github.com/markup-carve/carve/issues/8855).

## Engine gaps for held blanks and writer escapes

The PHP and Rust readiness baselines miss the metadata block after an unclosed item fence in CC-8314 and CC-8315 (#8347, #8348, #8349). All three baselines miss the delimiter repair in CC-8316 (#8350). The PHP baseline misses the second line escape in CC-8317 (#8351) and the paragraph boundary after a comment fence in CC-8318 (#8349).

## Engine gaps for backslashes before nested small caps

In CC-8319 (#8356), the PHP baseline doubles the backslashes before letters. The JavaScript and Rust readiness baselines reject this supplied tree with CarveTreeError.

## Engine gaps for deeply nested snippet copies

In CC-8321 ([#8359](https://github.com/markup-carve/carve/issues/8359)), the JavaScript baseline can overflow the call stack. The Rust baseline truncates the nested spans and loses the innermost text.

## Engine gaps for lazy comments and writer readback

The PHP baseline ends the list before the lazy comment in CC-8323 (#8366). All three readiness baselines retain unreadable code breaks in CC-8325 (#8368) and change the authored emphasis spelling in CC-8327 (#8370).

## Engine gaps for imported code continuations

The PHP readiness baseline misses the structural loss at the code node in CC-8328 (#8372). All three readiness baselines write different source from the expected spelling in CC-8329 (#8373).

## Engine gaps for literal text reported by lint

The JavaScript, PHP and Rust readiness baselines predate the writer ruling in [#8355](https://github.com/markup-carve/carve/issues/8355). It changes the escapes in CC-1662, CC-2632, CC-2745, CC-2905, CC-3095, CC-3105, CC-3313, CC-3441, CC-3502 and CC-8326. The same slash escape applies to `import-markdown-angle-autolink-template-7476`, `import-gfm-angle-autolink-template-7476` and `import-gfm-escaped-title-definition-rs5387`.

CC-8330, CC-8331, CC-8332, CC-8333 and CC-8334 cover the five reported text shapes. CC-8335, CC-8336, CC-8337 and CC-8338 cover retrying a failed round, competing pairs and an escaped attribute prefix. The three readiness baselines still use the earlier spellings.

## Engine gaps for authored caption paragraphs

The JavaScript and PHP readiness baselines skip the authored paragraph of the table caption in CC-8339 ([#8383](https://github.com/markup-carve/carve/issues/8383)). Removing the escape merges a literal hyphen with a long arrow.

## Engine gaps for other authored inline content

The JavaScript and Rust readiness baselines miss the inline title (CC-8340), leaf extension label (CC-8341), stanza line (CC-8342) and snippet value (CC-8343) in [#8387](https://github.com/markup-carve/carve/issues/8387). PHP already preserves the extension label and misses the other three.

## Divs with source lines

The PHP readiness baseline writes `data-carve-div` alongside `data-source-line` in CC-8344 ([carve-php#7583](https://github.com/markup-carve/carve-php/issues/7583)). C2-H-114 reserves the carrier for a div with no other written attributes.

## Quote layout after profile degradation

The PHP readiness baseline counts the empty div in CC-8345 even after the comment profile drops it ([carve-php#7585](https://github.com/markup-carve/carve-php/issues/7585)). C2-H-006 counts only visible children.

## A literal angle before an em dash

The JavaScript, PHP and Rust readiness baselines miss the escape before the angle in CC-8346 ([carve-php#7586](https://github.com/markup-carve/carve-php/issues/7586)). The escape preserves the text and the following smart punctuation.

## Parentheses after an inline note

The PHP readiness baseline escapes a parenthesis after the note in CC-8379 ([carve-php#7588](https://github.com/markup-carve/carve-php/issues/7588)). Its internal brackets are balanced, so the parenthesis opens no link tail.

## Engine gaps for source diagnostics and writer readback

The readiness baseline predates [carve-js#6689](https://github.com/markup-carve/carve-js/pull/6689) and [carve-js#6690](https://github.com/markup-carve/carve-js/pull/6690). CC-8351 checks one document. The JavaScript test also checks reuse after formatting another document.

The following differences were observed on the pinned engine revisions. They include supplied trees that older readers reject before reaching the writer.

- JavaScript differs on CC-8347, CC-8348, CC-8349, CC-8350, CC-8352, CC-8353, CC-8354, CC-8355, CC-8356, CC-8357, CC-8358, CC-8359, CC-8361, CC-8363, CC-8364, CC-8365, CC-8366, CC-8367, CC-8368, CC-8369, CC-8370, CC-8371, CC-8375, CC-8376, CC-8377, CC-8380, CC-8381, CC-8382.
- PHP differs on CC-8353, CC-8354, CC-8356, CC-8357, CC-8358, CC-8359, CC-8361, CC-8363, CC-8364, CC-8365, CC-8366, CC-8367, CC-8368, CC-8375, CC-8376, CC-8377, CC-8381, CC-8382.
- Rust differs on CC-8349, CC-8353, CC-8354, CC-8355, CC-8356, CC-8357, CC-8358, CC-8359, CC-8361, CC-8364, CC-8365, CC-8366, CC-8367, CC-8368, CC-8369, CC-8370, CC-8371, CC-8374, CC-8375, CC-8376, CC-8377, CC-8381, CC-8382.

## Engine gaps for version tokens

The JavaScript and PHP readiness baselines miss the warning on a retained byte order mark in CC-8383. All three miss it on a form feed in CC-8384 ([#8447](https://github.com/markup-carve/carve/issues/8447)).

## Engine gaps for tag name separators

The JavaScript and PHP readiness baselines report a bare HTML tag for CC-8385 and CC-8387. Rust reports one only for CC-8387. All three baselines pass the related format cases CC-8386 and CC-8388 because the baselines predate the writer changes for [#8355](https://github.com/markup-carve/carve/issues/8355). The current engine work is tracked in [#8448](https://github.com/markup-carve/carve/issues/8448).

## Engine gaps for the leading pipe of a restored block

carve-js main writes a backslash before the pipe in CC-8482 and CC-8483 ([#8490](https://github.com/markup-carve/carve/issues/8490)). carve-php and carve-rs main pass CC-8482 to CC-8490.

## Engine gaps for a pair that holds its own braced opener

Measured on engine main for [#8499](https://github.com/markup-carve/carve/issues/8499).

- carve-js differs on CC-8494 and CC-8495.
- carve-php differs on CC-8493 and CC-8495.
- carve-rs differs on CC-8491, CC-8492, CC-8496 and CC-8497.

## Engine gaps for joined cells, claimed openers and writer whitespace

CC-8514 to CC-8526 pin the tickets [#8420](https://github.com/markup-carve/carve/issues/8420), [#8433](https://github.com/markup-carve/carve/issues/8433), [#8439](https://github.com/markup-carve/carve/issues/8439), [#8445](https://github.com/markup-carve/carve/issues/8445) and [#8491](https://github.com/markup-carve/carve/issues/8491). Each ticket lists the engines that still differ. carve-js changes with [carve-js#6730](https://github.com/markup-carve/carve-js/pull/6730).

## Engine gaps for joined text losses, extension languages and joining characters

CC-8527 to CC-8541 pin the tickets [#8434](https://github.com/markup-carve/carve/issues/8434), [#8438](https://github.com/markup-carve/carve/issues/8438), [#8450](https://github.com/markup-carve/carve/issues/8450), [#8453](https://github.com/markup-carve/carve/issues/8453), [#8460](https://github.com/markup-carve/carve/issues/8460), [#8461](https://github.com/markup-carve/carve/issues/8461), [#8463](https://github.com/markup-carve/carve/issues/8463) and [#8464](https://github.com/markup-carve/carve/issues/8464). Each ticket lists the engines that still differ. carve-js changes with [carve-js#6737](https://github.com/markup-carve/carve-js/pull/6737).

## Engine gaps for the comment above the caption of a quote

CC-8545 to CC-8547 pin [#8511](https://github.com/markup-carve/carve/issues/8511), which lists the engines that still differ. CC-8557 pins the comment below a quote fence that ends in a list, where carve-rs refuses to format ([carve-rs#6162](https://github.com/markup-carve/carve-rs/issues/6162)). CC-8548 pins a plus region whose target opens at a bare quote mark, and CC-8549 the end of an unclosed div around a captioned code block. carve-js changes with [carve-js#6740](https://github.com/markup-carve/carve-js/pull/6740).

## Engine gap for a brace that swallows a code span

CC-8558 and CC-8559 pin [#8435](https://github.com/markup-carve/carve/issues/8435). The ticket lists the engines that still differ. carve-rs changes with [carve-rs#6164](https://github.com/markup-carve/carve-rs/pull/6164).

## Engine gaps for the order and the count of losses

CC-8560 pins the place of a loss inside a long description ([carve-js#6728](https://github.com/markup-carve/carve-js/issues/6728)). CC-8561 and CC-8562 pin [#8505](https://github.com/markup-carve/carve/issues/8505), which lists the engines that still differ. carve-js changes with [carve-js#6742](https://github.com/markup-carve/carve-js/pull/6742).

## Engine gap for an extension source behind a letter

CC-8566 to CC-8568 pin an extension whose inline source stands behind a letter or a colon ([carve-php#7670](https://github.com/markup-carve/carve-php/issues/7670)). carve-php changes with [carve-php#7687](https://github.com/markup-carve/carve-php/pull/7687). CC-8563, CC-8566 and CC-8568 pin the fallback that the writer writes where the source form does not read back, as ruled in [#8532](https://github.com/markup-carve/carve/issues/8532), which lists the engines that still differ.

CC-8604 pins the fallback for a source whose body ends early ([carve-js#6746](https://github.com/markup-carve/carve-js/issues/6746)). carve-js changes with [carve-js#6750](https://github.com/markup-carve/carve-js/pull/6750).

## Engine gap for the caption of a quote below a plus

CC-8580 pins [carve-rs#6161](https://github.com/markup-carve/carve-rs/issues/6161), where carve-rs ends the region at the caption of the quote. CC-8581 pins the second caption, which ends the region in every engine. carve-rs changes with [carve-rs#6167](https://github.com/markup-carve/carve-rs/pull/6167).

## Engine gaps for a literal attribute block, a collapsed label and lines of one CR

CC-8573 pins [#8440](https://github.com/markup-carve/carve/issues/8440), CC-8574 and CC-8575 pin [#8441](https://github.com/markup-carve/carve/issues/8441), and CC-8576 to CC-8579 pin [#8428](https://github.com/markup-carve/carve/issues/8428). The tickets list the engines that still differ. carve-js changes with [carve-js#6747](https://github.com/markup-carve/carve-js/pull/6747).

## Engine gaps for a caret link behind a text note and for a backslash before a lost CR

CC-8582 to CC-8587 pin [#8535](https://github.com/markup-carve/carve/issues/8535) as ruled there: case eight of C2-W-125 applies where the pending `^[` lets the caret pair of the link form, as for `[^](u)`, and not to the link text `^b`: behind a pending `^[`, `[^b](u)` is still no link. CC-8588 pins [#8536](https://github.com/markup-carve/carve/issues/8536). CC-8620 pins the pending note that no closer ends early: the kind of a later bracket reaches its opener, so the lone caret behind it takes a backslash as well. Both tickets list the engines that still differ. carve-rs changes with [carve-rs#6175](https://github.com/markup-carve/carve-rs/pull/6175).

CC-8627 and CC-8628 pin [#8514](https://github.com/markup-carve/carve/issues/8514). CC-8629 pins the input of [#8521](https://github.com/markup-carve/carve/issues/8521) that its ruling keeps. carve-js passes all three; carve-php passes them with [carve-php#7701](https://github.com/markup-carve/carve-php/pull/7701).

CC-8651 to CC-8653 pin item 3 of [#8554](https://github.com/markup-carve/carve/issues/8554): a hard break behind the caret is written with a backslash, which is a label (C2-I-087), so a pending `^[` does not let that link form. In a hard-break block the break is the bare line ending and the label stays empty. CC-8654 pins the caret of a link that no note lets form. carve-php still differs in CC-8651 and CC-8653, and carve-rs in CC-8651, CC-8653 and CC-8654. carve-js passes them with [carve-js#6767](https://github.com/markup-carve/carve-js/pull/6767).

CC-8666 to CC-8669 pin items 1, 2, 4 and 5 of [#8554](https://github.com/markup-carve/carve/issues/8554): a no-break space or a CR lost at a line end does not change the escapes of its line, every closer behind a caret reference takes its backslash, and a caret that no note lets form keeps its own. carve-js passes them with [carve-js#6767](https://github.com/markup-carve/carve-js/pull/6767). carve-php differs in CC-8666 to CC-8668. The ticket lists the engines that still differ.

## Engine gaps for needless braces, joined signs and unreported texts

CC-8664 and CC-8665 pin [#8557](https://github.com/markup-carve/carve/issues/8557), CC-8670 and CC-8671 [#8524](https://github.com/markup-carve/carve/issues/8524), CC-8672 [#8523](https://github.com/markup-carve/carve/issues/8523), CC-8673 [#8519](https://github.com/markup-carve/carve/issues/8519), CC-8674 [#8518](https://github.com/markup-carve/carve/issues/8518), CC-8675 and CC-8676 [#8542](https://github.com/markup-carve/carve/issues/8542), and CC-8677 [carve-js#6741](https://github.com/markup-carve/carve-js/issues/6741). carve-js passes them with [carve-js#6767](https://github.com/markup-carve/carve-js/pull/6767). carve-php differs in CC-8664, CC-8665, CC-8670, CC-8671, CC-8675 and CC-8676. The tickets list the engines that still differ.

## Engine gaps for text beside a lost node

CC-8655 and CC-8656 pin [#8556](https://github.com/markup-carve/carve/issues/8556), which lists the engines that still differ. carve-php passes both with [carve-php#7708](https://github.com/markup-carve/carve-php/pull/7708). CC-8657 and CC-8658 pin [carve-php#7707](https://github.com/markup-carve/carve-php/issues/7707) and CC-8659 pins [carve-php#7689](https://github.com/markup-carve/carve-php/issues/7689). Every engine passes these three.

CC-8678 and CC-8679 pin [#8564](https://github.com/markup-carve/carve/issues/8564), which lists the engines that still differ. carve-js and carve-rs also end CC-8679 with blank lines ([#8566](https://github.com/markup-carve/carve/issues/8566)). carve-php passes both with [carve-php#7717](https://github.com/markup-carve/carve-php/pull/7717). CC-8680 pins the ruling on [carve-php#7689](https://github.com/markup-carve/carve-php/issues/7689): a strong inside a recorded extension braces the strong around it (C2-W-070). carve-js and carve-rs pass it, and carve-php does with the same pull request.

CC-8721 and CC-8722 pin [#8515](https://github.com/markup-carve/carve/issues/8515), CC-8723 [#8516](https://github.com/markup-carve/carve/issues/8516), CC-8724 to CC-8727 [carve-js#6751](https://github.com/markup-carve/carve-js/issues/6751) and CC-8728 to CC-8730 [carve-js#6758](https://github.com/markup-carve/carve-js/issues/6758). carve-js passes them with [carve-js#6795](https://github.com/markup-carve/carve-js/pull/6795). carve-php and carve-rs differ in CC-8724, CC-8725 and CC-8727 ([#8609](https://github.com/markup-carve/carve/issues/8609)).

CC-8734 to CC-8736 pin [#8600](https://github.com/markup-carve/carve/issues/8600). carve-js passes them with [carve-js#6800](https://github.com/markup-carve/carve-js/pull/6800), carve-php with [carve-php#7756](https://github.com/markup-carve/carve-php/pull/7756) and carve-rs with [carve-rs#6213](https://github.com/markup-carve/carve-rs/pull/6213). Until its pull request merges, carve-js differs in CC-8734 and CC-8735 and carve-rs in CC-8736. carve-php passes all three.

## Engine gaps from the format entry order ruling of 23 December (#8598)

The maintainer ruling on [carve-php#7729](https://github.com/markup-carve/carve-php/issues/7729) lists the parse findings of `formatWithDiagnostics` in the source order of C2-W-164, with the losses of the writer after them (C2-W-165). Clause cases CC-8716 and CC-8717 pin it, and [#8598](https://github.com/markup-carve/carve/issues/8598) lists the engines that still differ.

- `carve-js` and `carve-rs`: list the findings in the order the parse makes them (CC-8716, CC-8717).
- `carve-php`: orders by tree path, so two findings of one node keep the order in which they were found (CC-8717).

## Engine gaps for the language and direction of an extension fallback

CC-8739 to CC-8743 pin the ruling on [#8615](https://github.com/markup-carve/carve/issues/8615): a `lang` or a `dir` on an extension node wraps the fallback in the element of C2-X-035, as an `id`, a class or a pair does. An empty `lang` counts. carve-js differs in CC-8743, a supplied `dir` on a node that the color renderer writes. carve-php differs in CC-8741 and CC-8743. The ticket lists the engines that still differ.

## Engine gaps for CSS page breaks in Word and Google Docs HTML

The maintainer ruling of 24 December on [#8617](https://github.com/markup-carve/carve/issues/8617) reads CSS page breaks as page breaks with the adapters `word` and `google-docs` only: the page pass of C2-M-122 to C2-M-124. CC-8748 to CC-8765 and CC-8775 to CC-8777 pin it. The Word inputs are typed by hand in the shape Word writes. A captured Word page break is still missing from the import corpus. No engine at the baseline heads runs the pass, and the ticket lists the engines that still differ.

CC-8836 to CC-8841 pin the ruling on [#8653](https://github.com/markup-carve/carve/issues/8653): notes are read before Word list items with or without a page break, a CSS comment holds no declaration, the break in front of a section's heading stands in front of the section, and a snippet copy is not empty. That ticket lists the engines that still differ.

## Engine gaps for a line feed in a line comment and a soft break in a line of a line block

CC-8785 to CC-8792 pin the ruling on [#8620](https://github.com/markup-carve/carve/issues/8620): each line feed in the value of a line comment is written as one space. CC-8790 to CC-8792 are three examples of [#8461](https://github.com/markup-carve/carve/issues/8461). carve-js differs in all but CC-8787 and changes with [carve-js#6808](https://github.com/markup-carve/carve-js/pull/6808). carve-php differs in CC-8787 and CC-8788, where it leaves a space at the end of the line, and changes with [carve-php#7762](https://github.com/markup-carve/carve-php/pull/7762). carve-rs differs in all eight.

CC-8793 to CC-8795 pin the ruling on [#8621](https://github.com/markup-carve/carve/issues/8621): the writer reports a soft break inside a line of a line block at the break. CC-8795 is an example of [#8461](https://github.com/markup-carve/carve/issues/8461). carve-php passes all three. carve-js and carve-rs differ in all three, and carve-js changes with [carve-js#6812](https://github.com/markup-carve/carve-js/pull/6812).

## Engine gaps for a fallback that a standard renderer chooses

CC-8798 to CC-8800 pin the ruling on [#8630](https://github.com/markup-carve/carve/issues/8630): the element of C2-X-035 also stands around a fallback that the wiki, cite or list-table renderer chooses. All three engines write the bare fallback today. carve-js changes with [carve-js#6810](https://github.com/markup-carve/carve-js/pull/6810).

## Engine gaps for percent signs behind image openers and for nested claimed divs

The ruling on [#8616](https://github.com/markup-carve/carve/issues/8616) settles each `%%` behind an image opener from left to right, and C2-I-074 now states the whole rule. CC-8805 to CC-8809 pin it. Every engine at the baseline heads differs in each of them but CC-8809. The ticket lists the engines that still differ.

CC-8861 and CC-8862 pin [#8652](https://github.com/markup-carve/carve/issues/8652): the reading of an image with percent signs does not depend on the number of lines in front of it. Every engine at the baseline heads differs in both. The ticket lists the engines that still differ.

CC-8871 pins the shape of [#8652](https://github.com/markup-carve/carve/issues/8652) with an image opener in front that never closes. CC-8872 pins how a note reads that takes the last free entry behind many notes that never close ([#8599](https://github.com/markup-carve/carve/issues/8599)). carve-js differs in both at the baseline head.

CC-8810 to CC-8814 pin the recorded source of nested claimed divs: two cuts of markup-carve/carve-js#6796 and the three shapes of [#8629](https://github.com/markup-carve/carve/issues/8629). carve-js differs in CC-8810 and CC-8811 at the baseline head, and #8629 lists the engines that differ in the rest.

## Engine gaps for the range of a lost task field and the layout of a shifted heading

CC-8815 to CC-8818 pin [#8634](https://github.com/markup-carve/carve/issues/8634): the range of a lost `task` field is the box. carve-php passes all four. carve-js and carve-rs give the range of the whole item, and carve-js changes with [carve-js#6818](https://github.com/markup-carve/carve-js/pull/6818).

CC-8819 pins [carve-js#6805](https://github.com/markup-carve/carve-js/issues/6805) and CC-8820 pins [carve-js#6806](https://github.com/markup-carve/carve-js/issues/6806). CC-8821 pins the same order under `maxLosses` 1. Only carve-js differs, and it changes with the same pull request.

DR-045 pins [#8635](https://github.com/markup-carve/carve/issues/8635): `renderDiff` writes the soft-break line of a heading below level six with no indent. carve-js and carve-php differ, and carve-js changes with the same pull request. The ticket and [carve-rs#6197](https://github.com/markup-carve/carve-rs/issues/6197) list the engines that still differ.

## Engine gaps for a blank before a line ending behind a lost wrapper

CC-8822 to CC-8825 pin the ruling on [#8641](https://github.com/markup-carve/carve/issues/8641): a wrapper that is not written does not count as something behind a blank, so C2-W-151 drops the blank with no loss. CC-8795 changes with it. It has no blank at the end of `b c` and no loss for that text. In carve-js `ded484aaa` CC-8822, CC-8823, CC-8825 and CC-8795 differ, in carve-php `64cb033b6` all five. The ticket lists the engines that still differ.

CC-8878 and CC-8879 pin two more shapes of the same rule: a blank before a line feed inside a supplied text (C2-W-022) and a blank before an empty strong. carve-js `8d31bf8c` differs in both.

## Engine gaps for a line comment in a line block

CC-8842 to CC-8847 pin the ruling on [#8649](https://github.com/markup-carve/carve/issues/8649): a line comment that stands alone in a line of a line block is left out and reported. carve-js writes the `%%` line in all six. carve-php and carve-rs differ inside the list item only (CC-8844 and CC-8847). The ticket lists the engines that still differ.

## Engine gaps for text in lost small caps

CC-8826 to CC-8828 pin the ruling on [#8612](https://github.com/markup-carve/carve/issues/8612): text below a wrapper that is not written takes the backslash it takes without the wrapper. CC-8382 changes with it: the slash before the code span takes its backslash. carve-js `ded484aaa` and carve-php `64cb033b6` differ in all four. The ticket records that carve-rs `2f8a1fa5` writes CC-8826 to CC-8828.

CC-8881 pins the same for the pair text of a lost ruby. CC-8880 pins [carve-js#6825](https://github.com/markup-carve/carve-js/issues/6825), a closing bracket behind a backslash. carve-js `8d31bf8c` differs in both.

## Engine gaps for a hard break at the end of a snippet value

CC-8829 to CC-8835 pin the ruling on [#8655](https://github.com/markup-carve/carve/issues/8655): C2-W-159 writes a hard break that is the last child of the definition as a backslash, and every other line break as one space with a loss (CC-8834, CC-8835). carve-js `ded484aaa` differs in CC-8829 and CC-8830. carve-php `64cb033b6` differs in CC-8829, CC-8830 and CC-8832. The ticket lists the engines that still differ.

## Engine gaps for renderer text in a line block, a bare heading line in a diff and reserved names

CC-8857 and DR-046 pin [#8656](https://github.com/markup-carve/carve/issues/8656). A fallback that a renderer chooses does not lead a line of a line block, and `renderDiff` writes no indent behind the first line of a heading below level six that writes nothing. CC-8858 pins the first rule for the content of a renderer's own element. carve-js changes with [carve-js#6823](https://github.com/markup-carve/carve-js/pull/6823) and carve-php with [carve-php#7778](https://github.com/markup-carve/carve-php/pull/7778). The ticket lists the engines that still differ.

CC-8859 pins [carve-js#6820](https://github.com/markup-carve/carve-js/issues/6820), and EXT-176 pins one `duplicate-id` for a description that the glossary copies. Only carve-js differs, and it changes with the same pull request.

## Engine gaps for a hard-break div with a name

CC-8905 to CC-8912 pin the ruling on [#8684](https://github.com/markup-carve/carve/issues/8684): with no sidecar fact a hard-break div that has a name is written with the name on its opener and a backslash at each line end. CC-8814 changes with it in both records, and CC-8891 takes the backslash of C2-W-079. carve-js `d6181b88` differs in CC-8814, CC-8891 and CC-8905 to CC-8907. The ticket lists the engines that still differ.

## Engine gaps for a hard break in a pipe table cell

CC-8990 to CC-9010 pin the ruling on [#8724](https://github.com/markup-carve/carve/issues/8724): a hard break of a pipe table cell is written as a continuation row (C2-L-035), no space joins the fragment behind it (C2-B-184), its wrap has offset 0 (C2-L-020), and the HTML importer keeps a `<br>` of a cell without blocks (C2-M-038). CC-8953, the example of C2-M-038 and five shared import fixtures change with it. carve-js `38e52e45` writes the break as a space. The ticket lists the engines that still differ. The two editor documents `run/table-body/hard-break` and `run/table-head/hard-break` are saved now, and `tests/editor-corpus/known.json` lists them per engine until each engine has the change.

## Engine gaps for the limit of a table row and the texts behind a lost break

CC-9210 to CC-9214 pin the ruling on [#8807](https://github.com/markup-carve/carve/issues/8807): a row whose continuation rows would hold more than 10,000 empty fragments writes their breaks as spaces (C2-L-035). carve-js `f8a98328`, carve-php `6978e9ba2` and carve-rs `addf05e4` write every row and differ in CC-9211 to CC-9213. CC-9215, CC-9231 to CC-9233 and CC-9249 pin [#8805](https://github.com/markup-carve/carve/issues/8805): a text that stands behind a lost blank or a lost break keeps its escapes (C2-W-088). The tickets list the engines that still differ.

## Engine gaps for the limit of a supplied colspan

CC-9486 to CC-9492 and CC-9494 pin the ruling on [#8944](https://github.com/markup-carve/carve/issues/8944): the writer writes at most 1,000 columns for a `colspan` that no mark cell gives and reports the lost count (C2-W-145). carve-js `856d955d` has no limit and differs in CC-9487 to CC-9489 and CC-9491, CC-9492 and CC-9494. CC-9493 pins a count of 100,000,000. It was staged until the readiness baseline of all three engines had the limit, since an engine without it does not finish the case. The ticket lists the engines that still differ.

## Engine gaps for a div around a lazy line and a bracket before a caret

CC-8913 and CC-8914 pin the nested shapes of [#8666](https://github.com/markup-carve/carve/issues/8666), a div in a list item and in a quote whose lazy line leaves out a quote mark. CC-8915 pins [carve-php#7780](https://github.com/markup-carve/carve-php/issues/7780), a text bracket before the caret of link text. carve-js `6395cb41` and carve-php `3adda712` differ in all three, carve-rs `9c4e1f1e` in CC-8913 and CC-8914. carve-js `2d9014f6` and carve-php `e1e81e06c` ([carve-php#7793](https://github.com/markup-carve/carve-php/pull/7793)) write all three.

## Engine gaps for the range of a dropped attribute, copies in a claimed caption and a deep heading in a diff

CC-8934 to CC-8936 pin the range of a dropped reserved attribute ([carve-js#6826](https://github.com/markup-carve/carve-js/issues/6826)). CC-8940 pins the claim of a code block behind a caption with a snippet ([carve-php#7783](https://github.com/markup-carve/carve-php/issues/7783)). CC-8941 and DR-047 pin points 4 and 3 of [#8682](https://github.com/markup-carve/carve/issues/8682). DR-048 keeps the layout of an empty div with the attributes of such a heading. The ticket lists the engines that still differ.

## Engine gaps for a quote behind a colon or an equals sign

CC-8980 to CC-8988 pin the ruling on [#8728](https://github.com/markup-carve/carve/issues/8728) for C2-I-104, and `tree-typography.json` has a case for the same rule in the call of C2-T-061. carve-js `6395cb41`, carve-php `3adda712` and carve-rs `9c4e1f1e` differ in CC-8980 to CC-8982, CC-8987 and CC-8988. None of these heads has the tree call yet; carve-js `38e52e45` has it and differs in the tree case. The upgrade map adds U-451 for such a quote in a 0.1 document, and the carve-js upgrade tool has no entry of that name yet; source upgrade rows rose from 345 to 346. The ticket lists the engines that still differ.

## Engine gap for a line kind that reaches the lines before a table row

CC-8979 pins part 1 of [#8698](https://github.com/markup-carve/carve/issues/8698). A line behind a table row in a span reports its line kind, and the line of that kind above the row takes the backslash too. carve-js `6900166c` and carve-php write it. carve-rs `27c9a4cc` leaves the first line bare, and `a89b0713` ([carve-rs#6262](https://github.com/markup-carve/carve-rs/pull/6262)) writes the backslash.

## Engine gaps for the language of a reference and its definition

The ruling on [#8749](https://github.com/markup-carve/carve/issues/8749) lets the language of a reference win over that of its link definition, whichever side writes the language part and whichever the `lang` key (C2-H-141, C2-I-082). Clause cases CC-9060 to CC-9065 pin it. Measured on the engine `main` heads of 24 December: carve-php `129a251a` passes all six; carve-js `9e04fa80` and carve-rs `96b3a3cf` write the language of the definition in all but CC-9063.

## Engine gaps for writer repairs, a data table cell and a copied wiki link

CC-8989, CC-9037, CC-9038, CC-9042 and CC-9043 pin the braces that a rescue of a kind leaves bare ([#8709](https://github.com/markup-carve/carve/issues/8709)), and CC-9039 pins such a bracket ([#8702](https://github.com/markup-carve/carve/issues/8702)). CC-9040 and CC-9041 pin a caret label behind a reported bracket ([carve-js#6839](https://github.com/markup-carve/carve-js/issues/6839)). CC-9014 to CC-9017 pin the notes, the div and the unopened list of [#8716](https://github.com/markup-carve/carve/issues/8716), CC-9034 the loss report of [carve-js#6855](https://github.com/markup-carve/carve-js/issues/6855), and CC-9044 the copied wiki link of [#8721](https://github.com/markup-carve/carve/issues/8721). carve-js `6395cb41` and carve-rs `9c4e1f1e` differ in all of them but CC-9040 and CC-9041; they refuse the supplied tree of each write case. carve-php `3adda712` differs in CC-9017, CC-9034 and CC-9044, and `129a251a` passes all of them. carve-rs `96b3a3cf` differs in CC-9015, CC-9017 and CC-9034, where it reports a loss that the case does not have.

## Engine gaps for the plain fallback of the writer

[#8757](https://github.com/markup-carve/carve/issues/8757) replaces the quote-aware, depth-cap and kind rescues of C2-W-088 with one plain fallback. 50 clause cases and twelve shared import fixtures state the new recommended bytes, and CC-9075 pins the label of a reference beside such text, CC-9110 the paragraph behind one that splits, CC-9092 and CC-9093 the text beside a reference that fails alone, CC-9111, CC-9112 and CC-9114 the cells whose backtick runs pair, and CC-9113 a task box and a hard break beside a block that fails. All but CC-3480, CC-3481, CC-3482 and CC-8495 differ from the old ones only in backslashes, so an engine that still writes the old form there conforms under C2-W-166 where it reports the stated losses. carve-js has the change in [carve-js#6875](https://github.com/markup-carve/carve-js/pull/6875); carve-php and carve-rs still have the rescues. The `rescue` keys of `data/writer-repairs.json` stay until both have dropped them.

## Engine gaps for the cases bundled on 25 December

Measured on the engine `main` heads carve-js `f9e921bb`, carve-php `07d3b8a0` and carve-rs `06b90430`. The heads in `scripts/next2-readiness-baseline.json` are older and differ in more of these cases.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9068, CC-9071, CC-9072, CC-9119 | [#8760](https://github.com/markup-carve/carve/issues/8760) | pass | differs | pass |
| CC-9077, CC-9091 | [#8751](https://github.com/markup-carve/carve/issues/8751) | pass | pass | differs |
| CC-9080, CC-9081 | [#8736](https://github.com/markup-carve/carve/issues/8736) | pass | differs | differs |
| CC-9087 to CC-9089 | [#8723](https://github.com/markup-carve/carve/issues/8723), [#8743](https://github.com/markup-carve/carve/issues/8743) | differs | differs | differs |
| CC-9118 | [#8759](https://github.com/markup-carve/carve/issues/8759) | pass | differs | pass |
| CC-9122 to CC-9126 | [#8741](https://github.com/markup-carve/carve/issues/8741) | pass | differs | pass |
| CC-9127, CC-9129, CC-9132 | [#8742](https://github.com/markup-carve/carve/issues/8742) | pass | differs | pass |
| CC-9133, CC-9134 | [#8740](https://github.com/markup-carve/carve/issues/8740) | pass | differs | pass |
| CC-9141 | [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263) | pass | pass | differs |

The other cases of these bundles pass in all three: CC-9012, CC-9013, CC-9045 to CC-9059, CC-9066, CC-9067, CC-9069, CC-9070, CC-9073, CC-9074, CC-9076, CC-9078, CC-9079, CC-9082 to CC-9086, CC-9090, CC-9094 to CC-9104, CC-9115 to CC-9117, CC-9120, CC-9121, CC-9128, CC-9131, CC-9135 to CC-9140, CC-9142 to CC-9145, DR-053, DR-054 and EXT-185.

CC-8774 and CC-8850 to CC-8852 state the `unclosed-container-fence` findings of the parse (C2-B-111, C2-W-165), and all three engines report them.

## Engine gaps for the second case bundle of 25 December

Measured on the engine `main` heads carve-js `657e1023`, carve-php `50fbca85` and carve-rs `e2e48be8`. CC-9149 to CC-9160 pass in all three.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9147, CC-9148 | [#8772](https://github.com/markup-carve/carve/issues/8772) | pass | pass | differs |

[carve-rs#6317](https://github.com/markup-carve/carve-rs/pull/6317) has the carve-rs fix. It merged after that head.

## Engine gaps for the empty item, description and term

The ruling on [#8802](https://github.com/markup-carve/carve/issues/8802) writes an item, a description or a term of a supplied tree that is left with no content as its marker and an empty line comment (C2-W-057). CC-9161 to CC-9184, CC-9187 and the changed CC-8948 and CC-9130 fail on carve-js `657e1023`, carve-php `50fbca85` and carve-rs `e2e48be8`, which write the bare marker, or leave the term out. CC-9185 and CC-9186 pin that a heading with no content elsewhere stays left out. CC-9017 had an empty term, which now opens its list, so it keeps its purpose without that term. All three engines pass these three.

## Engine gaps for a blank line in a code span

The ruling on [#8806](https://github.com/markup-carve/carve/issues/8806) writes a space in place of each line feed of a blank line in a code span and reports `field-unspellable` at the value (C2-W-016). CC-9216 to CC-9222, CC-9240 and the changed CC-8309, CC-8328, CC-9034, CC-9082, CC-9115 to CC-9117 and CC-9149 to CC-9152 fail on carve-js `f8a98328`, carve-php `6978e9ba` and carve-rs `addf05e4`, which write the line feeds and lose the span. The import fixture `ticket-carve-rs-5354` fails in the same way. A math span keeps its line feeds and is lost as before: CC-9223 to CC-9225 hold the reports of the blocks that it takes in.

[carve-js#6916](https://github.com/markup-carve/carve-js/pull/6916), [carve-php#7875](https://github.com/markup-carve/carve-php/pull/7875) and [carve-rs#6335](https://github.com/markup-carve/carve-rs/pull/6335) have the engine changes. They merged after those heads.

CC-9293 is about two joined code spans before a text that starts with `{=html}` ([#8839](https://github.com/markup-carve/carve/issues/8839)), and CC-9294 has the same text behind one span over a blank line. carve-js `79ccd7df` fails CC-9293, where it writes the brace bare. carve-php `74bfb54b` and [carve-rs#6335](https://github.com/markup-carve/carve-rs/pull/6335) pass both.

## Engine gaps for the count cap of includes

The ruling of 25 December 2026, maintainer, on [#8815](https://github.com/markup-carve/carve/issues/8815) caps the includes of one expansion at `include_count`, 1000 (C2-N-067). CC-9228, CC-9229 and CC-9230 fail on carve-js `8ef519e8`, carve-php `4c9dea34e` and carve-rs `fc4f14ea`, which have no such cap. All three pass CC-9227.

## Engine gaps for the labels of notes in an export

The ruling on [#8808](https://github.com/markup-carve/carve/issues/8808) gives each note of an expanded tree a label of its own in the Markdown, plain-text and ANSI exports (C2-N-098, CC-9195 to CC-9204, CC-9238 and CC-9239). carve-js `f8a98328` and carve-php `9d282671` write every note with its key and drop the later ones with the same key, so they differ in all of these cases but CC-9200. carve-rs `9c4e1f1e` differs in CC-9195 to CC-9199 and CC-9201 to CC-9204; the last two cases are not measured there. The readiness adapters now serve the files of an export case to its parse.

## Engine gaps for the note labels of the Markdown export

The ruling on [#8894](https://github.com/markup-carve/carve/issues/8894) replaces a note label that a GFM reader does not read as one of its own with `note_1`, `note_2` and so on, in the Markdown export only (C2-N-098, CC-9442 to CC-9449). carve-js `f8afbee0` counts in the order of the definitions and differs in CC-9444 and CC-9446. carve-php `fbd194fe` and carve-rs `36cc45ae` keep every label and differ in all of these cases but CC-9448, the plain-text one.

## Engine gaps for the case bundle of 26 December

Measured on the engine `main` heads carve-js `7ad4fca7`, carve-php `d45daada` and carve-rs `7e900614`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9188 | [carve-js#6847](https://github.com/markup-carve/carve-js/issues/6847), [carve-php#7806](https://github.com/markup-carve/carve-php/issues/7806) | differs | pass | differs |
| CC-9192 | [#3323](https://github.com/markup-carve/carve/issues/3323), [carve-php#7866](https://github.com/markup-carve/carve-php/pull/7866) | differs | pass | pass |
| CC-9207 | [#8812](https://github.com/markup-carve/carve/issues/8812) | pass | pass | differs |
| CC-9209 | [#8812](https://github.com/markup-carve/carve/issues/8812) | pass | differs | pass |
| CC-9226 | [#8812](https://github.com/markup-carve/carve/issues/8812) | pass | differs | differs |
| CC-9241 to CC-9248 | [#8801](https://github.com/markup-carve/carve/issues/8801) | pass | pass | differs |
| CC-9250 | [carve-rs#6321](https://github.com/markup-carve/carve-rs/issues/6321) | pass | differs | differs |
| CC-9251, CC-9252 | [carve-rs#6321](https://github.com/markup-carve/carve-rs/issues/6321) | pass | pass | differs |
| CC-9253, CC-9254, CC-9256 to CC-9260 | [#8817](https://github.com/markup-carve/carve/issues/8817), [#8818](https://github.com/markup-carve/carve/issues/8818), [carve-js#6915](https://github.com/markup-carve/carve-js/issues/6915) | differs | differs | differs |
| DR-057 to DR-059 | [#8822](https://github.com/markup-carve/carve/issues/8822) | pass | differs | differs |

In CC-9250 the losses of carve-php have no `includedBy` ([carve-php#7871](https://github.com/markup-carve/carve-php/issues/7871)). The readiness runner compares that field since [#8828](https://github.com/markup-carve/carve/issues/8828). Measured again with it on carve-js `2352c789`, carve-php `46836e1a` and carve-rs `ed9568cf`, CC-9250 fails on carve-php alone, and the other cases that state `includedBy`, CC-2335, CC-2336 and CC-3445, pass in all three.

The other cases of this bundle pass in all three: CC-9189 to CC-9191, CC-9208, CC-9234 to CC-9237, CC-9255, DR-055, DR-056, EXT-186, EXT-187 and the import fixtures of [#3323](https://github.com/markup-carve/carve/issues/3323) and [carve-php#7866](https://github.com/markup-carve/carve-php/pull/7866), with the corrected `test-gfm-a8f0db2a02`.

## Engine gaps for the second case bundle of 26 December

None is left. CC-9261 to CC-9292 pass on the engine `main` heads carve-js `f3751710`, carve-php `4671c4ba` and carve-rs `6b6e9b57`, which hold the fixes for [#8826](https://github.com/markup-carve/carve/issues/8826) and [#8838](https://github.com/markup-carve/carve/issues/8838).

DR-060 to DR-062 and the import fixtures of [#8811](https://github.com/markup-carve/carve/issues/8811), with the corrected `test-gfm-581a7ba594`, `test-gfm-7363c28e14`, `test-gfm-a0d2e749d7` and `test-gfm-a1fa4c5b20`, passed in all three on carve-js `f3751710`, carve-php `6870c2b4` and carve-rs `e29cd73b`. For carve-rs the `renderDiff` cases rest on its own tests, which state the same three results.

## Engine gaps for the third case bundle of 26 December

Measured on the engine `main` heads carve-js `d58c5e75`, carve-php `e4b1f56a` and carve-rs `37c86698`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9302, CC-9303 | [carve-php#7908](https://github.com/markup-carve/carve-php/issues/7908) | pass | differs | pass |
| CC-9304, CC-9305 | [carve-php#7907](https://github.com/markup-carve/carve-php/issues/7907) | pass | differs | pass |
| CC-9308 | [carve-js#6847](https://github.com/markup-carve/carve-js/issues/6847) | differs | pass | pass |
| CC-9314 to CC-9318 | [carve-js#6936](https://github.com/markup-carve/carve-js/issues/6936), [carve-rs#6351](https://github.com/markup-carve/carve-rs/issues/6351) | differs | pass | differs |
| CC-9319 | [carve-js#6936](https://github.com/markup-carve/carve-js/issues/6936), [carve-php#7904](https://github.com/markup-carve/carve-php/issues/7904), [carve-rs#6351](https://github.com/markup-carve/carve-rs/issues/6351) | differs | differs | differs |
| CC-9320, CC-9321 | [carve-rs#6351](https://github.com/markup-carve/carve-rs/issues/6351) | pass | pass | differs |
| CC-9322 | [carve-php#7904](https://github.com/markup-carve/carve-php/issues/7904), [carve-rs#6351](https://github.com/markup-carve/carve-rs/issues/6351) | pass | differs | differs |

The other cases of this bundle pass in all three: CC-9300, CC-9301, CC-9306, CC-9307 and DR-063 to DR-074.

## Engine gaps for the fourth case bundle of 26 December

Measured on the engine `main` heads carve-js `79d44b2a`, carve-php `3e332697` and carve-rs `ecd8a506`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-8310, CC-8311, CC-9352, CC-9353 | [#8855](https://github.com/markup-carve/carve/issues/8855) | differs | differs | differs |
| CC-9358 | [#8851](https://github.com/markup-carve/carve/issues/8851) | pass | differs | pass |
| CC-9309, CC-9311 to CC-9313 | [#8844](https://github.com/markup-carve/carve/issues/8844) | pass | pass | differs |
| CC-9335, CC-9336 | [#8850](https://github.com/markup-carve/carve/issues/8850) | pass | pass | differs |
| CC-9347 to CC-9351 | [#8843](https://github.com/markup-carve/carve/issues/8843), [#8844](https://github.com/markup-carve/carve/issues/8844) | pass | pass | differs |

The other cases of this bundle pass in all three: CC-9295 to CC-9299, CC-9310, CC-9323 to CC-9334, CC-9337, CC-9338 and CC-9354 to CC-9357.

## Engine gaps for the notes in a refused link under the comment profile

Measured on the engine `main` heads carve-js `1cae18c4`, carve-php `6beeef0e` and carve-rs `10736ada`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9381, CC-9383 | [carve-php#7926](https://github.com/markup-carve/carve-php/issues/7926) | pass | differs | pass |

The other cases of [carve-rs#6366](https://github.com/markup-carve/carve-rs/issues/6366) pass in all three: CC-9380, CC-9382 and CC-9384 to CC-9387.

## Engine gaps for the fifth case bundle of 26 December

Measured on the engine `main` heads carve-js `1cae18c4`, carve-php `48d131ab` and carve-rs `10736ada`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9339 | [carve-rs#6352](https://github.com/markup-carve/carve-rs/issues/6352) | pass | pass | differs |
| CC-9340, CC-9341 | [carve-rs#6352](https://github.com/markup-carve/carve-rs/issues/6352) | differs | differs | differs |
| CC-9342, CC-9343, CC-9346 | [carve-rs#6353](https://github.com/markup-carve/carve-rs/issues/6353) | pass | pass | differs |
| CC-9344 | [carve-rs#6353](https://github.com/markup-carve/carve-rs/issues/6353) | differs | pass | differs |
| CC-9345 | [carve-rs#6353](https://github.com/markup-carve/carve-rs/issues/6353) | differs | differs | differs |
| CC-9362 | [#8863](https://github.com/markup-carve/carve/issues/8863) | differs | pass | differs |
| CC-9363, CC-9367, CC-9368 | [carve-js#6948](https://github.com/markup-carve/carve-js/issues/6948) | pass | pass | differs |
| CC-9364 | [carve-js#6948](https://github.com/markup-carve/carve-js/issues/6948), [carve-php#7928](https://github.com/markup-carve/carve-php/issues/7928) | pass | differs | differs |
| CC-9369, CC-9371 to CC-9374 | [carve-php#7918](https://github.com/markup-carve/carve-php/issues/7918) | pass | pass | differs |
| CC-9370 | [carve-php#7918](https://github.com/markup-carve/carve-php/issues/7918), [carve-php#7928](https://github.com/markup-carve/carve-php/issues/7928) | pass | differs | differs |
| CC-9375 | [carve-php#7918](https://github.com/markup-carve/carve-php/issues/7918) | differs | pass | differs |

In CC-9364 and CC-9370 carve-php writes a `footer-rows=0` for the empty foot. In CC-9364 it reports the columns too.

The other cases of this bundle pass in all three: CC-9359 to CC-9361, CC-9365 and CC-9366. So do the import fixtures of [carve-rs#6365](https://github.com/markup-carve/carve-rs/issues/6365).

## The claimed node in the result of its transform

The ruling on [#8852](https://github.com/markup-carve/carve/issues/8852) keeps a claimed node core inside the result of its own transform (C2-X-088) and counts 32 claims of built nodes in a row as a failed transform (C2-X-089). One change for hosts: a finite chain of more than 32 claims, the one of the source node included, gave a tree before and now fails. No clause case: neither the case options nor `host` can register a claim transform. carve-js, carve-php and carve-rs implement both clauses and test them in their own suites ([carve-js#6947](https://github.com/markup-carve/carve-js/pull/6947), [carve-php#7921](https://github.com/markup-carve/carve-php/pull/7921), [carve-rs#6370](https://github.com/markup-carve/carve-rs/pull/6370)).

## Engine gaps for the case bundle of 27 December

Measured on the engine `main` heads carve-js `8062019c`, carve-php `92ead7ee` and carve-rs `6dea0f68`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9379 | [#8861](https://github.com/markup-carve/carve/issues/8861) | differs | pass | pass |
| CC-9401 to CC-9407 | [carve-rs#6376](https://github.com/markup-carve/carve-rs/issues/6376) | differs | pass | differs |
| CC-9408 to CC-9410 | [carve-rs#6376](https://github.com/markup-carve/carve-rs/issues/6376) | differs | differs | differs |

In CC-9379 carve-js writes the right source and reports both code spans, where the case names the second one alone.

The other cases of this bundle pass in all three: CC-9376 to CC-9378, CC-9393 to CC-9400 and DR-075. For carve-rs DR-075 rests on its own test, which states the same result.

## Inline SVG images and the heading id fix

The ruling on [#8874](https://github.com/markup-carve/carve/issues/8874) keeps `allowInline` of `imgFence` as an optional library setting, off by default (C2-X-086, C2-X-090), and names the four sanitizer options that carve-js offers beside it. No clause case: neither the case options nor the renderer options of the command line carry them. carve-php and carve-rs have none of these settings on `imgFence`. carve-js drops the `alt` of an inline SVG up to 0.2.3 and writes it as `role="img"` with an `aria-label` after that.

The row of `snippet-in-heading-id` gets its `fix`, and C2-N-097 states what the fix does and where there is none. Clause cases CC-9411 to CC-9421 pass in all three engines.

## The attributes of a single tab

The ruling on [#8878](https://github.com/markup-carve/carve/issues/8878) writes the authored attributes of a tab on its panel (C2-X-047) and keeps a replaced panel id with its group (C2-X-048). carve-js, carve-php and carve-rs drop them up to 0.2.3. Clause cases CC-9425 to CC-9432 state it for the `css`, `aria` and static output.

## A cell of soft breaks alone

The ruling on [#8895](https://github.com/markup-carve/carve/issues/8895) writes a pipe table cell that holds nothing but soft breaks as an empty cell, its prefix and one space, and still reports each break (C2-W-067). CC-9375 already states it for one break beside a text. Clause cases CC-9388, CC-9450 and CC-9451 add a comment in front of the rows, two breaks in a header cell and an aligned table.

| Case | carve-js `f8afbee0` | carve-php `fbd194fe` | carve-rs `36cc45ae` |
|---|---|---|---|
| CC-9388 | differs | pass | differs |
| CC-9450 | differs | pass | differs |
| CC-9451 | differs | pass | differs |

In CC-9388 carve-js and carve-rs also leave out the report of the comment.

## Engine gaps for the reports of table parts that stand

Measured on the engine `main` heads carve-js `eabf214f`, carve-php `0f1bab44` and carve-rs `75d0759b`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9389 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [carve-php#7806](https://github.com/markup-carve/carve-php/issues/7806#issuecomment-8113690940) | differs | differs | pass |
| CC-9390 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8113690649) | differs | differs | differs |
| CC-9391 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263#issuecomment-8113691252) | differs | pass | differs |
| CC-9392 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8113690428) | differs | differs | differs |
| CC-9422 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [carve-php#7959](https://github.com/markup-carve/carve-php/issues/7959), [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263#issuecomment-8111400201) | differs | differs | differs |
| CC-9423 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952), [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263#issuecomment-8111400201) | differs | pass | differs |
| CC-9441 | [carve-js#6952](https://github.com/markup-carve/carve-js/issues/6952) | differs | pass | pass |

## Engine gaps for losses in a caption below a comment

Measured on the engine `main` heads carve-js `c9e588dc`, carve-php `baed68a4` and carve-rs `f2b113b7`.

| Case | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9433 | [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8117004499) | pass | differs | differs |
| CC-9434 | [#8903](https://github.com/markup-carve/carve/issues/8903) | pass | pass | differs |

## Engine gaps for a joined cell beside a row span

Measured on the engine `main` heads carve-js `c9e588dc`, carve-php `baed68a4` and carve-rs `f2b113b7`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9458, CC-9459 | [#8905](https://github.com/markup-carve/carve/issues/8905) | pass | differs | differs |

## Engine gaps for a column span in a joined cell

Measured on the engine `main` heads carve-js `07daf079`, carve-php `3c53f336` and carve-rs `e9c28092`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9465, CC-9466 | [carve-js#6998](https://github.com/markup-carve/carve-js/issues/6998), [#8905](https://github.com/markup-carve/carve/issues/8905) | pass | pass | differs |

## Engine gaps for a link in front of a line comment

For [#8883](https://github.com/markup-carve/carve/issues/8883), carve-js `eabf214f` escapes the opener of the link in CC-9439 and CC-9440, so the link is lost. carve-php `0f1bab44` and carve-rs `75d0759b` pass both.

## Engine gaps for the reports of joined code spans

Clause cases CC-9435 to CC-9438 come from [#8861](https://github.com/markup-carve/carve/issues/8861). carve-js `c9e588dc` writes the source of all four, but reports too much in two: the div around the title in CC-9435 and the first of the two joined spans in CC-9438 ([carve-js#6847](https://github.com/markup-carve/carve-js/issues/6847#issuecomment-8106490224)). carve-php `baed68a4` and carve-rs `f2b113b7` pass all four.
## Engine gaps for charts from tables

The extension cases EXT-188 to EXT-206 come from [#8915](https://github.com/markup-carve/carve/issues/8915) and check `carve.tableChart` (C2-X-091). No engine at the baseline heads has the extension.

## Engine gaps for a count that loses more than one mark

Measured on the engine `main` heads carve-js `3ff1bd09`, carve-php `c3a0f703` and carve-rs `243632ea`. carve-php and carve-rs also report three cells that read back (C2-W-124). carve-rs reports the one count three times, at `span`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9467 | [#8905](https://github.com/markup-carve/carve/issues/8905) | pass | differs | differs |

## Engine gaps for a raw block written as text and a text of nested brackets

Measured on the engine `main` heads carve-js `3ff1bd09`, carve-php `c3a0f703` and carve-rs `243632ea`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9469 to CC-9471 | [#8919](https://github.com/markup-carve/carve/issues/8919) | pass | pass | differs |
| CC-9482 to CC-9484 | [#8919](https://github.com/markup-carve/carve/issues/8919), second part | pass | differs | differs |

## Engine gaps for a text or a lone CR beside another loss

Measured on the engine `main` heads carve-js `3ff1bd09`, carve-php `c3a0f703` and carve-rs `243632ea`. In CC-9473 carve-php writes `\<\=\==>` for `\<\=\=\=\>`. The text reads back and the report is the stated one, but `fmt` drops the CR of the source, so the replay does not accept the other backslashes (C2-W-166). In CC-9479 carve-php also reports the heading, which reads back (C2-W-124).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9473 | [#8916](https://github.com/markup-carve/carve/issues/8916) | pass | differs | pass |
| CC-9479 | [#8916](https://github.com/markup-carve/carve/issues/8916) | pass | differs | pass |

## Engine gaps for links, breaks and attributes beside another loss

Measured on the engine `main` heads carve-js `4ce6e23b`, carve-php `f986984e` and carve-rs `ff376f9f`. In CC-9502 carve-php and carve-rs leave a blank line in front of the text. In CC-9503 carve-rs also loses the attributes of the paragraph through it. In CC-9515 carve-rs reports three cells that read back, and has no report for the lost cell `w` (C2-W-124).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9495 to CC-9498, CC-9500 | [#8945](https://github.com/markup-carve/carve/issues/8945), [#8940](https://github.com/markup-carve/carve/issues/8940), [#8941](https://github.com/markup-carve/carve/issues/8941) | pass | differs | differs |
| CC-9499 | [#8941](https://github.com/markup-carve/carve/issues/8941) | pass | pass | differs |
| CC-9502 | [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8139832703) | pass | differs | differs |
| CC-9503 | [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8139832703) | pass | pass | differs |
| CC-9515 | [#8905](https://github.com/markup-carve/carve/issues/8905), second part | pass | pass | differs |
| CC-9520 to CC-9524 | [carve-php#7990](https://github.com/markup-carve/carve-php/issues/7990) | pass | differs | pass |

## Engine gaps for equal links and a link in an extension beside another loss

Measured on the engine `main` heads carve-js `3149790b`, carve-php `1f7f285c` and carve-rs `eec453cb`. In CC-9518 carve-php and carve-rs leave out the backslash in front of `[a]`, so `[a][OK]` reads as one reference and the first link is lost; carve-php reports that loss, carve-rs does not. In CC-9519 carve-rs loses the link the same way, with no report.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9516, CC-9517 | [#8945](https://github.com/markup-carve/carve/issues/8945) | pass | pass | pass |
| CC-9518 | [#8945](https://github.com/markup-carve/carve/issues/8945) | pass | differs | differs |
| CC-9519 | [#8945](https://github.com/markup-carve/carve/issues/8945) | pass | pass | differs |

## Engine gaps for an extension with a source beside another loss

Measured on the engine `main` heads carve-js `3149790b`, carve-php `1f7f285c` and carve-rs `eec453cb`. In CC-9525 carve-js also reports two extensions that read back (C2-W-124). In CC-9527 a backslash goes into the source of the extension, and the text behind it reads back as a link.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9525 | [carve-js#6847](https://github.com/markup-carve/carve-js/issues/6847#issuecomment-8142616025) | differs | pass | pass |
| CC-9527 | [#8952](https://github.com/markup-carve/carve/issues/8952) | differs | pass | differs |

## Engine gaps for a soft break, a reference and a citation beside another loss

Measured on the engine `main` heads carve-js `c4d67106`, carve-php `dc50f526` and carve-rs `246862b8`. In CC-9528 and CC-9529 carve-rs also reports a text that reads back (C2-W-124). In CC-9530 carve-php writes `[text][nope]` without a backslash, so the text reads back as a link node. In CC-9531 carve-js also reports the link and the citation in the group, and carve-rs reports that citation instead of the group.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9528, CC-9529 | [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263#issuecomment-8144561198) | pass | pass | differs |
| CC-9530 | [carve-php#7806](https://github.com/markup-carve/carve-php/issues/7806#issuecomment-8154524659) | pass | differs | pass |
| CC-9531 | [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8154525578) | differs | pass | differs |

## Engine gaps for a link behind a copied citation

Measured on the engine `main` heads carve-js `fa810bdb`, carve-php `699cca30` and carve-rs `8d5bc0df`. carve-rs writes no backslash in front of the citation, so the link behind it reads back as text. In CC-9534 it does not report that loss, in CC-9535 it reports the link.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9534, CC-9535 | [#8957](https://github.com/markup-carve/carve/issues/8957) | pass | pass | differs |

## Engine gaps for a text or an arrow beside a loss

Measured on the engine `main` heads carve-js `e0d81d11`, carve-php `32f50529` and carve-rs `ed56bb23`. In CC-9537 carve-rs writes `\<\===>`, so the text reads back as an arrow without a report. In CC-9538 carve-php writes `!====>`, so the arrow is lost without a report. In CC-9536 carve-rs writes `\<\=\==>`, which reads back as the same text (C2-W-166).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9536 | [#8967](https://github.com/markup-carve/carve/issues/8967) | pass | pass | pass |
| CC-9537 | [#8967](https://github.com/markup-carve/carve/issues/8967) | pass | pass | differs |
| CC-9538 | [#8967](https://github.com/markup-carve/carve/issues/8967) | pass | differs | pass |

## Engine gaps for a ruby without pairs beside a lone CR

Measured on the same heads.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9541 to CC-9544 | [#8959](https://github.com/markup-carve/carve/issues/8959) | pass | pass | pass |

## Engine gaps for a lost mention near a split text

Measured on the same heads. carve-rs writes the expected source and leaves the lost mention out of its report. In CC-9545 it also leaves out the value of the split strong, and in CC-9547 it reports the text at its node and not at its `value`. In CC-9545 carve-php writes a backslash in front of the first asterisk, which reads back as text without one (C2-W-166).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9545 | [#8966](https://github.com/markup-carve/carve/issues/8966), [carve-php#7806](https://github.com/markup-carve/carve-php/issues/7806#issuecomment-8170937294) | pass | differs | differs |
| CC-9546 to CC-9549 | [#8966](https://github.com/markup-carve/carve/issues/8966) | pass | pass | differs |

## Engine gaps for losses in a caption below a section

Measured on the engine `main` heads carve-js `396e8f24`, carve-php `7e0696a3` and carve-rs `c48d0367`. carve-rs writes the expected source and leaves the lost id and the last soft break out of its report.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9550 | [#8971](https://github.com/markup-carve/carve/issues/8971) | pass | pass | differs |

Measured on the engine `main` heads carve-js `796363b7`, carve-php `54989b4c` and carve-rs `d6b09bd4`. All three write the expected source of CC-9551. carve-php leaves the last soft break out of its report, carve-rs that break and the caption. In CC-9560 carve-js writes the line `=` for the heading, and carve-php also reports the table, which reads back (C2-W-124).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9551 | [#8971](https://github.com/markup-carve/carve/issues/8971) | pass | differs | differs |
| CC-9560 | [carve-js#6847](https://github.com/markup-carve/carve-js/issues/6847#issuecomment-8165846788), [carve-php#7806](https://github.com/markup-carve/carve-php/issues/7806#issuecomment-8183588435) | differs | differs | pass |

## Engine gaps for a text that spells an extension or a comment beside a split text

Measured on the same heads. In CC-9557 to CC-9559 carve-js writes no backslash in front of the comment that the text spells, so it reads back as a comment.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9556 | [#8969](https://github.com/markup-carve/carve/issues/8969) | pass | pass | pass |
| CC-9557 to CC-9559 | [#8970](https://github.com/markup-carve/carve/issues/8970) | differs | pass | pass |

## Engine gaps for the Markdown table separator row

The ruling on #8881 adds the lint rule `markdown-table-separator-row`, on by default, and leaves `deprecated-separator-row` the rows in which at least one cell has fewer than three hyphens. Measured on the engine `main` heads carve-js `796363b`, carve-php `54989b4` and carve-rs `d6b09bd`. No engine has the new rule yet. The data row of `deprecated-separator-row` also follows its catalog row now in CC-9569 (a row below a head), CC-9571 and CC-9581 (a first row of hyphens with a row attribute), CC-9574 (a colon between hyphens) and CC-9579 (a no-break space), which the engines still report, and in CC-9575 and CC-9580 (a row attribute, and a comment line between the two rows). CC-9582, CC-9583, CC-9585 and CC-9587 (a continuation row between the two rows) and CC-9586 (a comment cell) are measured on the baseline heads carve-js `6395cb41`, carve-php `3adda712` and carve-rs `9c4e1f1e`, as is CC-9584.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-717, CC-9561, CC-9562, CC-9563, CC-9564, CC-9565, CC-9569, CC-9571, CC-9574, CC-9575, CC-9576, CC-9577, CC-9579 to CC-9583, CC-9585 to CC-9587 | [#8881](https://github.com/markup-carve/carve/issues/8881) | differs | differs | differs |
| CC-1818, CC-1819, CC-9566, CC-9567, CC-9568, CC-9570, CC-9572, CC-9573, CC-9578, CC-9584 | [#8881](https://github.com/markup-carve/carve/issues/8881) | pass | pass | pass |

## Engine gaps for a lost break, a lost mention and five fixed finds

Measured on the engine `main` heads carve-js `437034d1`, carve-php `7f5ecd18` and carve-rs `65e2113d`. All three write the expected source of CC-9539. carve-php reports the `value` of the empty text and not the text, and carve-rs the first two paragraphs and not their breaks, without a report for the empty text (C2-W-124). In CC-9592 carve-rs has no report for the lost mention (C2-W-117).

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9539 | [#8736](https://github.com/markup-carve/carve/issues/8736#issuecomment-8178779049) | pass | differs | differs |
| CC-9588 | [#8907](https://github.com/markup-carve/carve/issues/8907) | pass | pass | pass |
| CC-9589 | [#8977](https://github.com/markup-carve/carve/issues/8977) | pass | pass | pass |
| CC-9590 | [#8979](https://github.com/markup-carve/carve/issues/8979) | pass | pass | pass |
| CC-9591 | [#8963](https://github.com/markup-carve/carve/issues/8963) | pass | pass | pass |
| CC-9592 | [#8974](https://github.com/markup-carve/carve/issues/8974) | pass | pass | differs |
| CC-9593 | [#8980](https://github.com/markup-carve/carve/issues/8980) | pass | pass | pass |

## Engine gaps for a plus list with uneven markers

Measured on the engine `main` heads carve-js `b4e680af`, carve-php `02449954` and carve-rs `5a295cee`, which hold the fix. On the older readiness baseline heads, carve-js `6395cb41` fixes no mark in either case, and carve-php `3adda712` and carve-rs `9c4e1f1e` pass both.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9594, CC-9595 | [#8985](https://github.com/markup-carve/carve/issues/8985) | pass | pass | pass |

## Engine gaps for a colon run in a comment block

Measured on the engine `main` heads carve-js `860f929b`, carve-php `4babfbc9` and carve-rs `40daa1fa`. carve-rs does not report `colon-fence-length-mismatch` for the anonymous div in CC-9596.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9596 | [carve-php#8037](https://github.com/markup-carve/carve-php/issues/8037), [carve-rs#6263](https://github.com/markup-carve/carve-rs/issues/6263#issuecomment-8213886177) | pass | pass | differs |

## Engine gaps for the headings of an included file

[#8925](https://github.com/markup-carve/carve/issues/8925) makes `carve.headingNumbers`, `carve.toc` and `carve.tocPlacement` count the headings that an include at document level brings in (C2-X-077). Measured on the engine `main` heads carve-js `b4a577c8`, carve-php `f9cad27c` and carve-rs `ae09208a`. All three skip those headings, so the next heading of the including file takes the number.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| EXT-207 to EXT-210 | [#8925](https://github.com/markup-carve/carve/issues/8925) | differs | differs | differs |
| EXT-211 | [#8925](https://github.com/markup-carve/carve/issues/8925) | pass | pass | pass |

## Engine gaps for abbreviation definitions in the Markdown export

The ruling on [#8934](https://github.com/markup-carve/carve/issues/8934) leaves the definitions out of the Markdown export (C2-T-084). Measured on the engine `main` heads carve-js `b4a577c8`, carve-php `f9cad27c` and carve-rs `ae09208a`. All three write each definition as a line of text and report nothing.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9610 to CC-9614 | [#8934](https://github.com/markup-carve/carve/issues/8934) | differs | differs | differs |

## Engine gaps for excess cells of a GFM table row

[#9004](https://github.com/markup-carve/carve/issues/9004) gives each GFM table row with more cells than its header one loss (C2-T-085). Measured on the engine `main` heads carve-js `b4a577c8`, carve-php `f9cad27c` and carve-rs `ae09208a`. All three write the expected source and report nothing, so `--strict-losses` does not fail. The fixtures are in the `expectedFails` lists of `conformance/import/manifest.json`.

| Fixtures | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| ticket-carve-9004, ticket-carve-9004-empty, ticket-carve-9004-quote, ticket-carve-9004-rows, ticket-carve-9004-strict | [#9004](https://github.com/markup-carve/carve/issues/9004) | differs | differs | differs |
| ticket-carve-9004-escaped | [#9004](https://github.com/markup-carve/carve/issues/9004) | pass | pass | pass |

## Engine gaps for metadata blocks in the Markdown export

The ruling on [#8932](https://github.com/markup-carve/carve/issues/8932) reports every metadata block that the Markdown export leaves out (C2-T-086). Measured on the engine `main` heads carve-js `076149d0`, carve-php `dd6b0200` and carve-rs `aa58497e`. All three leave a later block out without a report, and move the first one to the top where the document has no frontmatter.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9615 to CC-9618, CC-9620, CC-9621 | [#8932](https://github.com/markup-carve/carve/issues/8932) | differs | differs | differs |
| CC-9619 | [#8932](https://github.com/markup-carve/carve/issues/8932) | pass | pass | pass |
| CC-9640 | [#8932](https://github.com/markup-carve/carve/issues/8932) | pass | pass | pass |

CC-9640 is a typed block below a blank line that is the first block of the file, so it is the leading frontmatter (C2-A-049). It was measured on carve-js `dedf99cc`, carve-php `32b0ecaa` and carve-rs `aa58497e`.

## Engine gaps for the extension list of a supplied document

[#8935](https://github.com/markup-carve/carve/issues/8935) reports a list `extensions` that the written source does not give back (C2-W-167). Measured on the engine `main` heads carve-js `076149d0`, carve-php `dd6b0200` and carve-rs `aa58497e`. All three write the expected source and never report the list.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9622 to CC-9624, CC-9627 | [#8935](https://github.com/markup-carve/carve/issues/8935) | differs | differs | differs |
| CC-9625, CC-9626, CC-9628 | [#8935](https://github.com/markup-carve/carve/issues/8935) | pass | pass | pass |
| CC-8368, CC-8376, CC-8419, CC-8561 to CC-8563, CC-8566, CC-8568, CC-8604, CC-8638, CC-8639, CC-8656, CC-8659, CC-8700, CC-8701, CC-8725 to CC-8727, CC-8780, CC-8782, CC-8854, CC-8856, CC-9275, CC-9292, CC-9320 to CC-9326, CC-9331, CC-9339, CC-9342, CC-9437, which now list the entry | [#8935](https://github.com/markup-carve/carve/issues/8935) | differs | differs | differs |

## Engine gaps for a caret image in an inline footnote

Measured on the engine `main` heads carve-js `076149d0`, carve-php `dd6b0200` and carve-rs `aa58497e`. An earlier carve-rs escaped the brackets of the alt text.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9629 | [#8910](https://github.com/markup-carve/carve/issues/8910) | pass | pass | pass |

## Engine gaps for the columns of a quoted list on a marker line

[#8986](https://github.com/markup-carve/carve/issues/8986): where a list starts behind a quote mark on the marker line of a list item, its first item has the columns of C2-B-003 too. Measured on the engine `main` heads carve-js `076149d0`, carve-php `dd6b0200` and carve-rs `aa58497e`. All three count `markerColumn` and `contentColumn` of the first item from the start of the line and those of the next items from behind the quote mark. So `uneven-list-indent` reports the aligned lists of CC-9632 to CC-9635. The rule in `data/lint-model.json` does not change.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9630 to CC-9635 | [#8986](https://github.com/markup-carve/carve/issues/8986) | differs | differs | differs |
| CC-9636 to CC-9639 | [#8986](https://github.com/markup-carve/carve/issues/8986) | pass | pass | pass |

## Engine gaps for a `<br>` in the code of an HTML import

[#9018](https://github.com/markup-carve/carve/issues/9018) makes a `<br>` a line feed in `<pre>` (C2-M-030) and a space in a code span (C2-M-022). Measured on the engine `main` heads carve-js `dedf99cc`, carve-php `32b0ecaa` and carve-rs `aa58497e`. All three drop the `<br>` and join the lines, with status 0 and no loss. test-html-8484e8b355 and test-html-a3482dcc8f are older fixtures with a `<br>` in a code span; they now expect the space. The fixtures are in the `expectedFails` lists of `conformance/import/manifest.json`. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

| Fixtures | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| test-html-8484e8b355, test-html-a3482dcc8f, ticket-carve-9018, ticket-carve-9018-code, ticket-carve-9018-code-span, ticket-carve-9018-end, ticket-carve-9018-line-feed-after, ticket-carve-9018-line-feed-before, ticket-carve-9018-nested, ticket-carve-9018-two, ticket-carve-9018-two-end | [#9018](https://github.com/markup-carve/carve/issues/9018) | pass | pass | differs |
| ticket-carve-9018-last | [#9018](https://github.com/markup-carve/carve/issues/9018) | pass | pass | pass |

## Engine gaps for an id in the value of a snippet definition

[#9024](https://github.com/markup-carve/carve/issues/9024) leaves such an id out of the reserved ids (C2-H-024) and of the duplicate check (C2-A-039), and a link to it reports `broken-fragment-link`. Measured on the engine `main` heads carve-js `6bd4ddef`, carve-php `cba4311a` and carve-rs `b1b4cfc8`. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9650, CC-9651 | [#9024](https://github.com/markup-carve/carve/issues/9024) | pass | pass | differs |
| CC-9652 | [#9024](https://github.com/markup-carve/carve/issues/9024) | pass | pass | differs |
| CC-9701, CC-9702 | [#9024](https://github.com/markup-carve/carve/issues/9024) | pass | pass | differs |

## Engine gaps for the rulings of 1 January 2027

Measured on carve-js 0.2.4, carve-php `main` and carve-rs 0.2.5, CC-9700 on the heads named in the section above. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

- [#9003](https://github.com/markup-carve/carve/issues/9003): a report path that leads to an included file is refused (C2-T-015).
- [#8989](https://github.com/markup-carve/carve/issues/8989): a quote behind `=` opens before punctuation (C2-I-104).
- [carve-rs#6426](https://github.com/markup-carve/carve-rs/issues/6426): the parsed tree keeps the heading id without the snippet text (C2-N-097). No engine changes.
- [carve-rs#6478](https://github.com/markup-carve/carve-rs/issues/6478): at most 256 renderer calls nest (C2-X-092). It has no case yet: a renderer that returns its own node ends the process of an engine without the limit, and with it the replay of all other cases. The case follows once the engines have the limit.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9653, CC-9654, CC-9658, CC-9700 | [#9003](https://github.com/markup-carve/carve/issues/9003) | pass | pass | differs |
| CC-9655 | [#8989](https://github.com/markup-carve/carve/issues/8989) | pass | pass | differs |
| CC-9656 | [#8989](https://github.com/markup-carve/carve/issues/8989) | pass | pass | pass |
| CC-9657 | [carve-rs#6426](https://github.com/markup-carve/carve-rs/issues/6426) | pass | pass | pass |

## Engine gaps for an output over an included file

[#9051](https://github.com/markup-carve/carve/issues/9051): `render` and `flatten` refuse an `--output` path that leads to a file that an include read, unless that file is also an input (C2-T-053). Before, the included file was overwritten with status 0. Measured on carve-js `ab9856f9`, carve-php `45a2aa8f` and carve-rs `a9224f0f`. The cases cannot hold links, so the engines test links themselves.

| Cases | carve-js | carve-php | carve-rs |
|---|---|---|---|
| CC-9834 to CC-9838 | differs | differs | differs |
| CC-9839 to CC-9842 | pass | pass | pass |

## Engine gaps for a change inside an included file in `renderDiff`

DR-076 to DR-089 pin the ruling on [#9023](https://github.com/markup-carve/carve/issues/9023): `renderDiff` compares the blocks of an expanded include in its place (C2-H-219, C2-H-220). Measured on the engine `main` heads carve-js `6bd4ddef`, carve-php `cba4311a` and carve-rs `a27c66c6`. The cases that differ carry the engine in `expectedFail`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| DR-076 to DR-085, DR-089 | [#9023](https://github.com/markup-carve/carve/issues/9023) | pass | pass | differs |
| DR-086 to DR-088 | [#9023](https://github.com/markup-carve/carve/issues/9023) | pass | pass | pass |

## Engine gaps for a cell that spans rows and columns

[#8906](https://github.com/markup-carve/carve/issues/8906) lets a `^` with the exact run of `<` cells behind it extend a cell of several columns down (C2-B-172), and the writer spells a cell with both counts that way (C2-W-145). Measured on the published releases carve-js 0.2.5 (`b4a577c8`), carve-php 0.2.4 (`f9cad27c`) and carve-rs 0.2.5 (`ae09208a`). All three keep the `^` as text and report it, and their writers drop the `rowspan` and report `field-unspellable`. In CC-9683, carve-rs accepts a `rowspan` that the marks below the cell contradict. CC-1456 and CC-9491 are older cases that now expect the marks. The fixtures are in the `expectedFails` lists of `conformance/import/manifest.json`. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-1456, CC-9491, CC-9660, CC-9665, CC-9669 to CC-9673, CC-9677 to CC-9681 | [#8906](https://github.com/markup-carve/carve/issues/8906) | pass | pass | differs |
| CC-9661 to CC-9664, CC-9666 to CC-9668, CC-9674 to CC-9676, CC-9682 | [#8906](https://github.com/markup-carve/carve/issues/8906) | pass | pass | pass |
| CC-9683 | [#8906](https://github.com/markup-carve/carve/issues/8906) | pass | pass | differs |
| test-html-8495b8fdcf, test-html-a08e375c45, test-html-daf1ab6a11 | [#8906](https://github.com/markup-carve/carve/issues/8906) | pass | pass | differs |

## Engine gaps for a section name outside ASCII

The ruling on [#9010](https://github.com/markup-carve/carve/issues/9010) lets the section of an include hold every character at or above U+0080 (C2-B-203), so that every generated heading id can be included. Measured on the published releases carve-js 0.2.5 (`b4a577c8`), carve-php 0.2.4 (`f9cad27c`) and carve-rs 0.2.5 (`ae09208a`). All three read such a directive as text and report nothing, and they report `{{ #über }}` as `empty-include-path`. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9684 to CC-9687, CC-9690 to CC-9692 | [#9010](https://github.com/markup-carve/carve/issues/9010) | pass | pass | differs |
| CC-9688, CC-9689, CC-9693, CC-9694 | [#9010](https://github.com/markup-carve/carve/issues/9010) | pass | pass | pass |

## Engine gaps for the text beside the code of a `<pre>`

[#8933](https://github.com/markup-carve/carve/issues/8933) keeps the text of all `<code>` children of a `<pre>` and reports other text in it with `import-structure-repaired` (C2-M-030). Measured on the published releases carve-js 0.2.5 (`b4a577c8`), carve-php 0.2.4 (`f9cad27c`) and carve-rs 0.2.5 (`ae09208a`). All three keep only the first `<code>` and report nothing, so `--strict-losses` ends with status 0. carve-js `102a68ce` and carve-php `1c843d1d` pass all of them since, as the table says.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9695, CC-9696, CC-9698, CC-9699, CC-9703, CC-9706 to CC-9712 | [#8933](https://github.com/markup-carve/carve/issues/8933) | pass | pass | differs |
| CC-9697, CC-9704, CC-9705 | [#8933](https://github.com/markup-carve/carve/issues/8933) | pass | pass | pass |

## Engine gaps for the generated writer and diff cases

[#8736](https://github.com/markup-carve/carve/issues/8736) lists small generated cases. CC-9800 to CC-9816 (without CC-9804, which is unused) and DR-090 to DR-095 pin those that a clause decides. Measured on the engine `main` heads carve-js `b0d2cd52`, carve-php `68e8cc04` and carve-rs `00f9458d`. The DR cases that differ carry the engine in `expectedFail`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9800, CC-9805, CC-9807 to CC-9809, CC-9811, CC-9812, CC-9814 to CC-9816 | [#8736](https://github.com/markup-carve/carve/issues/8736) | pass | pass | differs |
| CC-9801 to CC-9803, CC-9806, CC-9810, CC-9813 | [#8736](https://github.com/markup-carve/carve/issues/8736) | pass | pass | pass |
| DR-090 to DR-094 | [#8736](https://github.com/markup-carve/carve/issues/8736) | pass | pass | differs |
| DR-095 | [#8736](https://github.com/markup-carve/carve/issues/8736) | pass | pass | pass |

## Engine gaps for the start of a Markdown export and a used abbreviation definition

CC-9713 to CC-9717 pin two points of C2-T-084. After a left-out definition, the first line of the file must not read as frontmatter ([#9034](https://github.com/markup-carve/carve/issues/9034)). An `abbr` span around the term with the same expansion uses the definition ([#9035](https://github.com/markup-carve/carve/issues/9035)). Measured on the engine `main` heads carve-js `8d614db7`, carve-php `8d67f15d` and carve-rs `c819027c`. That carve-rs head still writes the definition into the Markdown file, so it differs on all five.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9713, CC-9714 | [#9034](https://github.com/markup-carve/carve/issues/9034) | pass | differs | differs |
| CC-9715 | [#9034](https://github.com/markup-carve/carve/issues/9034) | pass | pass | differs |
| CC-9716 | [#9035](https://github.com/markup-carve/carve/issues/9035) | pass | differs | differs |
| CC-9717 | [#9035](https://github.com/markup-carve/carve/issues/9035) | pass | pass | differs |

## Engine gaps for included files inside containers

CC-9817 and CC-9818 pin that a div of an included file does not count for the colon run of a div around the include ([#9041](https://github.com/markup-carve/carve/issues/9041)), and CC-9822 that it counts in `flatten`. CC-9819 to CC-9821 and CC-9823 to CC-9825 pin where `flatten` writes the definitions and later metadata blocks of a file that is included in a container ([#9042](https://github.com/markup-carve/carve/issues/9042)). CC-9817 and CC-9818 were measured on carve-js `f1d7dbb7`, carve-php `fc61db4` and carve-rs `ae67fcf6`, the others on carve-js `f1d7dbb7`, carve-php `39a6c3ce` and carve-rs `5dd304d5`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9817 | [#9041](https://github.com/markup-carve/carve/issues/9041) | differs | differs | differs |
| CC-9818 | [#9041](https://github.com/markup-carve/carve/issues/9041) | pass | differs | differs |
| CC-9819 to CC-9821, CC-9823 to CC-9825 | [#9042](https://github.com/markup-carve/carve/issues/9042) | differs | differs | differs |
| CC-9822 | [#9041](https://github.com/markup-carve/carve/issues/9041) | pass | pass | pass |

CC-9828 to CC-9830 pin that an item, a description and a note keep an empty comment where `flatten` moved all they held, CC-9831 that a description writes an included paragraph bare, and CC-9832 and CC-9833 that the name of a task item leaves out an included note. They were measured on carve-js `1f15a2ca`, carve-php `e8dcdfda` and carve-rs `5dd304d5`; `flatten` of carve-rs was not measured.

| Cases | carve-js | carve-php | carve-rs |
|---|---|---|---|
| CC-9828 to CC-9830 | differs | differs | not measured |
| CC-9831 | pass | differs | pass |
| CC-9832 | differs | differs | pass |
| CC-9833 | differs | differs | differs |

## Engine results for whole-percent column widths and `includes` on a format call

CC-9826 pins that a format call refuses the parse option `includes` (C2-T-005, C2-N-005, C2-H-137). CC-9827 pins that a width of 7, 28, 29 or 57 percent is written without a binary floating-point rest (C2-H-152). Measured on the engine `main` heads carve-js `1f15a2ca`, carve-php `e8dcdfda` and carve-rs `289add59`.

| Cases | Ticket | carve-js | carve-php | carve-rs |
|---|---|---|---|---|
| CC-9826 | [carve-rs#6524](https://github.com/markup-carve/carve-rs/issues/6524) | pass | pass | pass |
| CC-9827 | [carve-rs#6495](https://github.com/markup-carve/carve-rs/issues/6495), [carve-php#8057](https://github.com/markup-carve/carve-php/issues/8057) | pass | pass | pass |
