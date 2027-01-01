# Carve 0.2: the canonical writer, `carve fmt` and lint

Status: part of Carve 0.2.0; see `STATUS.md`.

This document defines the canonical writer, which turns a tree into Carve source, the formatter `carve fmt` built on it, and lint. It ports the clauses of PART 11 of the 0.1 grammar that 0.2 keeps and adds the 0.2 decisions. The Markdown, plain-text and ANSI exports are not defined here: every engine offers them as export renderers (C2-T-003), and the section "Out of scope" lists the 0.1 clauses that stay with them.

Conventions:

- A clause is a paragraph that starts with an id of the form `C2-W-nnn`. `C2-A-nnn`, `C2-B-nnn`, `C2-I-nnn`, `C2-L-nnn` and `C2-H-nnn` name clauses of the AST document, the block and inline chapters, the sidecar document and the HTML document. `CARVE-P11-nnn` names a 0.1 clause.
- A clause that starts with the word "Exception" is a carve-out from a more general clause. Exceptions are counted at the end.
- An example shows an input and what the writer returns for it, in two fenced blocks. *Generated* means the output was produced by `carve fmt` of the 0.1 reference engine, because the 0.2 rule equals 0.1 behavior for that input. *Unverified* means it was written by hand from the clauses. Clause ids after the status, as in `(unverified, C2-W-037, C2-W-038)`, name the clauses the example exercises. These examples are not `compare` pairs, because they hold no HTML.
- Where a clause says "as in 0.1", the 0.1 definition holds unchanged and is not restated here.

## The writer and its two gates

**C2-W-001** The writer takes a tree and, optionally, the sidecar that was returned with that tree (C2-L-004). It returns Carve source. `write` and `writeWithDiagnostics` read a supplied sidecar as a reader does before they write: a record that `data/layout-schema.json`, C2-L-008 or C2-L-058 refuses throws `CarveLayoutError` (C2-T-040), and nothing is written. A sidecar that does not fit the tree is no such record: the writer uses what holds and ignores the rest (C2-L-006, C2-L-058). `carve fmt` parses its input with the sidecar and writes the result.

**C2-W-002** For every document `x` that the writer does not refuse (C2-W-016, C2-W-133), `parse(fmt(x)) == parse(x)` under the tree equality of the AST document (C2-A-161, C2-A-162). For a supplied tree `t`, `parse(write(t)) == t` holds when the writer reports no loss (C2-W-011), where spaces and tabs at the end of a line of text count as absent on both sides (C2-W-151). The source form of an extension that a writer without the extension writes is an exception (C2-X-023). A span count that no mark cell gives is another: the tree that reads back holds the mark cells the writer adds for it (C2-W-145). This is a gate on every pull request.

**C2-W-003** For every document `x`, `fmt(fmt(x)) == fmt(x)`, byte for byte. This is a gate on every pull request.

The space before the braced comment closer survives the second format pass (C2-W-003, C2-W-059, C2-W-088).

Example 48 (unverified, C2-W-003, C2-W-059, C2-W-088)

Input:

```carve
> > {%
%}`
> >`=\`\`}\`}`
```

Written:

```carve
> > {%
> >  %}`
> > >`=\`\`}\`}\`
```

The canonical output is written unchanged on the next pass (C2-W-003).

Example 49 (unverified, C2-W-003, C2-W-059, C2-W-088)

Input:

```carve
> > {%
> >  %}`
> > >`=\`\`}\`}\`
```

Written:

```carve
> > {%
> >  %}`
> > >`=\`\`}\`}\`
```

The list marker before the quote does not add padding to the comment continuation (C2-W-003, C2-W-059, C2-W-088).

Example 50 (unverified, C2-W-003, C2-W-059, C2-W-088)

Input:

```carve
- > {%
%}`
  >`=\`\`}\`}`
```

Written:

```carve
- > {%
  >  %}`
  > >`=\`\`}\`}\`
```

The written source is stable on the next pass (C2-W-003).

Example 51 (unverified, C2-W-003, C2-W-059, C2-W-088)

Input:

```carve
- > {%
  >  %}`
  > >`=\`\`}\`}\`
```

Written:

```carve
- > {%
  >  %}`
  > >`=\`\`}\`}\`
```

**Exception C2-W-131** When the writer reports `structure-unspellable` or `field-unspellable` for an input, its nearest spelling may change on another pass. The report must name the lost node or field. The stability gate of C2-W-003 applies when the first pass reports no loss.

**Exception C2-W-133** If a block group returns to the same repair state or exceeds the repair limit of the engine under C2-W-010, the writer stops that group and reports `writer-refused` in the render-loss channel at the first node of the group. C2-W-002 and C2-W-003 do not apply to a refused result. The limit is one budget for the whole document, and every group draws on it: the parses of the repairs of all groups count together. Once the budget is spent, the writer refuses every later group that needs a repair parse. The budget is 24,000,000 characters, or 1,000 times the characters of the document as written, line ends included, where that is more. Engines differ in which groups need a repair parse and in what those parses read, so two engines may refuse different groups, and a refusal is outside byte conformance.

**C2-W-134** A `format` or `write` call that returns only source throws `CarveWriteError` if the diagnostic writer reports `field-unspellable`, `structure-unspellable` or `writer-refused`. The error carries those diagnostics. `formatWithDiagnostics` and `writeWithDiagnostics` return the nearest source and the report. A nearest source that may change on another pass is never returned by a call that cannot carry its loss report.

**C2-W-004** Equal trees render equal HTML under the same render options and the same source length (C2-H-201), so `fmt` never changes the rendered output, except where it changes the length of the source and the derived-text budget of C2-H-201 binds. The HTML check is a consequence of C2-W-002 and is weaker: a writer that keeps the HTML and changes the tree fails.

**C2-W-005** The gates outrank every per-construct clause below. Where the spelling a clause names would not parse back to the tree it was written from, the writer takes the smallest departure that restores the tree, and another spelling of the same construct is preferred over a different construct. Such a deviation is conformant.

**C2-W-006** The test is made on the emitted bytes of the whole output. A construct is not tested alone, because an opener depends on the lines before it.

The escape before the colon is tested on the whole output: after the description list, `: x` at column 0 would continue it, so the backslash stays (C2-W-006).

Example 23 (unverified)

Input:

```carve
:: t
: d

\: x
```

Written:

```carve
:: t
: d

\: x
```


**C2-W-007** The writer does not replace one construct by another that renders alike. It does not drop content, move content or re-wrap prose: a soft break stays where the tree has it.

The soft break stays where the tree has it: the writer does not join the lines (C2-W-007).

Example 20 (unverified)

Input:

```carve
a
b
```

Written:

```carve
a
b
```


**C2-W-008** A backslash escape is not a node (C2-A-041), so an escape that the writer adds or removes never changes the tree.

**C2-W-009** The writer keeps what the tree holds (C2-W-002), takes from the sidecar the author's form where 0.2 has two equal forms (C2-W-083), and writes the one canonical form everywhere else.

**C2-W-010** This document defines the output. How a writer finds it, by trial and reparse or by an exact test, is its own choice and has no effect on the bytes, except for the backslashes that C2-W-166 leaves open. Its work on one text grows at most linearly with the length of the text. C2-W-088 escapes every opener of each reported kind in a block in one candidate and verifies that candidate at once; reparsing the whole text separately for each escape does not meet this bound on a text that needs many escapes, such as `\[x]` written N times under a definition of `x`. The bound holds with the refusal of C2-W-133: a writer that decides what it can from tables and parses again for the rest (C2-W-089) counts the characters those parses read against its repair limit, and refuses a group that exceeds it. A limit linear in the document, such as the floor of C2-W-133, keeps the work linear, however many groups the document has, and a refused group is outside byte conformance (C2-W-133).

## What the writer cannot spell

**C2-W-011** A Carve writer reports every supplied node or field that source cannot spell with `structure-unspellable` or `field-unspellable`, naming its JSON path (C2-A-175). This includes `scope`, `headerIds`, `longDescription`, `decorative`, `xref.display` and root `metadata.fields`. The one exception is a decorative image, `decorative: true` and no `alt` (C2-A-115), which is written with empty brackets and not reported: `![](x)` reads back as an empty `alt`, which renders the same empty `alt` attribute (C2-H-080). An image with neither `alt` nor `decorative`, whose alt text is unknown, is written with empty brackets too and reported with `image-alt-unknown` at the path of the image, since the absent field has no path of its own. An image with neither `src` nor `key`, as an import of an `<img>` with no `src` attribute gives (C2-M-050), is written with an empty destination, `![alt]()`, which reads back as `src: ""` (C2-A-107), and reported with `image-src-unknown` at the path of the image. Neither code is a code of C2-W-134, so the write returns the source. A parse of Carve source produces none of them. Frontmatter is raw source text and is never parsed into `fields`, so the writer reports `metadata.fields` also beside a leading frontmatter node, which it writes unchanged.

**C2-W-117** The table of C2-A-175 is not the whole list. For every node, field and value of a supplied tree that no clause of this document writes in a form that reads back to the same value, the writer writes the nearest form it can spell, or leaves the node or field out, and reports the loss: `field-unspellable` for a field, `structure-unspellable` for a node. No such loss is silent. A `text` node and a `non_breaking_space` node are no hosts of an attribute block (C2-I-036), so the writer writes their content, leaves out `attrs`, `lang` and `dir`, and reports `field-unspellable` at each of those fields that is present, in this order. The loss adds no entry for the text value, a sibling or the paragraph. A decorative image is no such loss (C2-W-011). Among these are: a frontmatter value that holds a line of three hyphens, and a frontmatter format that does not have the shape of a format name (C2-B-164); `spacing: "loose"` on a list of one item; a caption with more than one block; a class that holds a space, a tab or a line break; an attribute value that holds a line feed (C2-W-050); a definition key that holds a closing bracket with no backslash before it, or that folds to nothing; an abbreviation definition whose key is not one or more ASCII letters and digits, or whose expansion is empty, ends with a space or a tab, or holds a line break (C2-B-084, C2-W-055); a line comment whose value holds a line break or ends with a space or a tab (C2-W-059); a `non_breaking_space` node at the end of a table cell (C2-I-002); a code span, a literal-text span or a math span whose value starts with a space and a backtick or ends with a backtick and a space (C2-W-077); a paragraph, a list or a description list with no children; a `figure_group` anywhere inside another `figure_group`, which reads back as a div (C2-B-127); `directive.tocTarget`; an `autolink` whose `text` is no email address or whose `href` is not `mailto:` followed by that `text`; an `abbreviation` with no definition of its key in the document; a mention with a `label` or a kind other than `user`; a mention or a tag directly followed by text that starts with a character of the Unicode letter, number or mark class outside ASCII, which no backslash keeps apart (C2-I-092); and `metadata`, `metadata.fields` included (C2-W-011).

**C2-W-167** Carve source has no place for the list `extensions` of a document. The list is a lost field of C2-W-117 if it holds a declaration that the written source does not give back. The writer adds one `field-unspellable` entry at `/extensions`, one entry for the whole list, beside the entries of the nodes and `data` it cannot write. The source gives a declaration back in two cases. In the first, `parse` of the written source with the `extensions` of the call gives an equal declaration. So a tree that an engine parsed itself is written without this loss when the call takes the same `extensions` as the parse. In the second, a node of that extension is written in its source form by a writer without it (C2-X-023). That form reports no loss, since a reader with the extension claims it again and declares it. A declaration of a data namespace that the writer ignores is no loss either: `carve.source`, `carve.style` and `carve.annotation` (C2-A-193) and `carve.range` (C2-A-214). An empty list is no loss.

This tree declares an extension that no node uses. The writer gives `hi` and one entry, `field-unspellable` at `/extensions`:

```json
{"type":"document","astVersion":"3.0","extensions":[{"name":"org.example.notes","version":"1","required":false,"slots":[]}],"children":[{"type":"paragraph","children":[{"type":"text","value":"hi"}]}]}
```

**C2-W-124** Where a field that cannot be spelled makes its whole node read back as another type, as a frontmatter `format` that is no format name does, the report is `structure-unspellable` at that node. A loss is reported at the node that did not read back, not at a wrapper around it. A soft break inside a `line` of a line block is written as a line ending, which starts a new line of the block, so the break is that node: the writer reports `structure-unspellable` at it, also where it stands inside small caps, and the text behind it carries no report.

**C2-W-012** Where blocks are written into a slot that holds only inline content, such as a caption, a title, a cell or a term, the writer puts a separator between the content of two former blocks, so that no word and no delimiter run is joined across the boundary.

**C2-W-013** Where the whole content of a block is one node whose own spelling at the block's column reads back as a block of another kind, the wrapper is lost. The loss is reported and never silent.

**C2-W-014** The loss of such a bare wrapper is the only structural difference the gates forgive for a supplied tree. A wrapper that carries attributes, a label, a destination, a level or a kind is not bare.

**C2-W-015** A paragraph promoted to a block image is written as its source spelling, the image alone on its line. `role: "image"` is a fact of the tree (C2-A-136), and the written line gives it back when it is parsed.

The block image is written as the image alone on its line (C2-W-015).

Example 21 (unverified)

Input:

```carve
![a](u)
```

Written:

```carve
![a](u)
```


**C2-W-016** A line after the first of a code span, a raw span, a literal-text span, a math span, a braced comment or an editorial comment is a line of its leaf. Where that line would open a block (C2-B-014 to C2-B-019), or would be a comment-only line because it starts with `%%` after its spaces and tabs (C2-B-137, C2-B-138), no spelling keeps the value, and the writer refuses it with `field-unspellable`. A lone CR as the last character of a line is refused the same way: the writer ends every line with LF, and a CR directly before an LF is part of the line ending and no content (C2-B-010). A space between the two would keep the CR of a text value, but the writer writes no space at the end of a line (C2-W-022), so `a` and a CR at the end of the input has no canonical spelling. A blank line in the value ends the block. For each blank line of a code span the writer writes a space in place of the line feed before it and of the one behind it, and reports `field-unspellable` at the value (C2-W-117). The joined lines are tested like any other line of the span, and a line feed beside no blank line stays. The first line of the value stands behind the opening run and the last one before the closing run, so neither is blank.

**C2-W-112** Two code spans with nothing between them have no spelling: written together, the two runs read as one span. A parse never gives that pair. For a supplied tree the writer reports `structure-unspellable` for the second span and writes its content into the first.

**C2-W-115** A math block is written as its display math span alone on its line, with an attached attribute block glued to the span (C2-B-198). The mark `role: "math"` is a fact of the tree (C2-A-184), and the written line gives it back when it is parsed.

The math block is written as its display math span alone on its line (C2-W-115).

Example 22 (unverified)

Input:

```carve
$$`x`
```

Written:

```carve
$$`x`
```


**C2-W-151** Spaces and tabs at the end of a line of text are insignificant, as in a parse, which never gives them (C2-I-002, C2-I-103). Where a `text` node of a supplied tree ends with spaces or tabs that the writer would leave at the end of a source line, before a soft break or at the end of the content of a paragraph, a heading, a line of a line block, a cell of a pipe table, a caption or a term, the writer drops them and reports no loss, and a text node that holds only them is dropped with them. A wrapper that is not written, such as `small_caps` (C2-A-175), does not count as something behind them. The spaces and tabs before it are dropped where its content writes nothing between them and the line ending, those at the end of its own content are dropped where the line ends there, and dropping them is no loss. For the round-trip comparison of C2-W-002 two trees that differ only in such spaces and tabs are equal, after text coalescing (C2-A-040); this is no structural difference under C2-W-014, and C2-W-117 does not report it. What the dropping changes beyond them is still reported, such as a line that holds only them and is written empty (C2-W-021). The rule is about text alone: the value of a code span, a raw span, a literal-text span, a math span, a comment or any other verbatim content keeps its spaces and tabs as data, and where a line end of the source would remove them, the writer reports `field-unspellable` (C2-W-016, C2-W-117).

## Layout

**C2-W-017** One blank line stands between two sibling blocks. This is requirement W1 of the migrate design.

**Exception C2-W-018** No blank line stands before a nested list that follows the first paragraph of its item in a tight list, unless the list's first line would be a lazy line directly below the paragraph: a nested ordered list whose first marker has another value than 1 (C2-B-015), and a nested list with an attribute line (C2-B-024). There one blank line stands inside the item, and it does not make the list loose (C2-W-030).

Example 17 (unverified)

Input:

```carve
- a

  2. b
```

Written:

```carve
- a

  2. b
```

Example 14 (unverified)

Input:

```carve
- a

  {.c}
  - b
```

Written:

```carve
- a

  {.c}
  - b
```

**C2-W-020** A run of blank lines is written as one blank line, except the three of C2-W-028. Blank lines inside verbatim content, which is the value of a code block, a raw block, a comment block and frontmatter, are data and are written as they are.

**C2-W-021** No line of the output holds only spaces or tabs: such a line is written empty. A line of a code block, a raw block or a comment block is data and is written as it is.

**C2-W-022** No space or tab is written at the end of a line outside verbatim content or a delimited table body (C2-W-066), and the output ends with one line ending. A no-break space directly before a soft break or at the end of the content has no spelling, since a backslash and a space at the end of a line are a hard break (C2-I-011): its nearest form writes the character U+00A0, and the writer reports `structure-unspellable` (C2-W-117).

**C2-W-024** Every block of an item or a description after the marker line is written at the content column, and every continuation line of a paragraph in it is written at that column too. In a footnote body, whose key has any length, these blocks and lines stand two columns right of the footnote marker instead, where the body still owns them (C2-B-025). A footnote body that starts with a description list keeps them at the content column, the column of its first term (C2-B-067). A continuation line of a caption or of a term is written at the column of the first character of its text, behind the mark and its space. The markers of one list stand at one column, except that a list on the marker line of a footnote has its first marker there and the others two columns right of the footnote marker. This is requirement W3, and it replaces the lazy and the indented continuation styles of the source.

**C2-W-128** Continuation lines of an ordered item with a task box are indented to the width of its marker and marker padding, as for every other item. The task box does not increase that indent.

**C2-W-129** When a table with no attribute line follows a list, description list or footnote across a line comment, the writer puts `{footer-rows=0}` above the comment. That line closes the preceding container and leaves the table tree unchanged.

**C2-W-130** When a named div follows a list, description list or footnote across a line comment and its first class is its only attribute, the writer puts that class in an attribute line above the comment and writes the div with an unnamed opener.

**C2-W-025** One space follows a list marker. An uppercase marker with a dot takes two (C2-B-040), and the content column moves with it.

**C2-W-026** A continuation line whose text would read as a list marker is kept text by an escape, not by a smaller indent.

**C2-W-027** An item, a description or a footnote body whose first block is not a paragraph is written with that block's opener on the marker line (C2-B-057, C2-B-072). This is requirement W8.

**C2-W-028** Two adjacent lists of the same kind in one container are separated by exactly three blank lines (C2-B-052). The writer does not change a bullet character or a delimiter to separate them, because both are meaning (C2-L-032, C2-B-037). Adjacent ordered lists of different styles are separated in the same way when the first written marker of the second would be a sibling of the first list (C2-B-038, C2-B-039, C2-B-049); otherwise they need no extra blank lines. This is requirement W4.

**C2-W-122** Where a comment stands between two lists of one kind, the comment is written by its own rule (C2-W-059) and the three blank lines stand between the comment and the second list, except when attribute lines of the second list stand above the comment. In that case the attribute lines and any consecutive line comments follow the preceding list after one blank line, since directly below the last paragraph of the list an attribute line is a lazy line of that paragraph (C2-B-024, blocks Example 264). A line comment can follow a list, a description list or a footnote body as a sibling in two cases. One is C2-W-123. The other is a comment that stands below the attribute lines of the next block: those lines are written above the comment, as the source had them, after that blank line, since the attribute line then closes the list and the comment belongs to the container (C2-B-091). In every other place the comment line belongs to the last item (C2-B-138), a parse never gives that tree, and for a supplied tree the writer reports `structure-unspellable` (C2-W-117).

Example 12 (unverified)

Input:

```carve
- a


{.c}
%% x
- b
```

Written:

```carve
- a

{.c}
%% x
- b
```

One blank line ends the first list; the attribute line of the second list then stands above the comment.

**C2-W-029** Two lists are adjacent for C2-W-028 also when every block between them writes nothing.

**C2-W-030** A loose list is written with one blank line between all of its items. A tight list is written with none, also when an item holds several blocks: the blank line then stands inside the item, before its later block. This is requirement W5.

**C2-W-031** A quote written with `>` lines carries `> ` on every line of its content and a bare `>` on a blank line inside it.

**C2-W-032** A div, an admonition or a hard-break block with an empty body is written with one blank line between opener and closer. An empty line block is written with its closer directly below its opener, because a blank line in it is a `line` (C2-A-069).

**C2-W-033** Every fence, div and comment block is written with its closer, also when the source left it unclosed, except the fence of C2-W-123. A supplied code or raw block whose value has no final line break (C2-A-047) is written with one, and the writer reports `field-unspellable` for `value`. The closer stands at the column of its opener. The closer of a code fence and of a comment block is a bare run of the opener's length (C2-B-110).

**Exception C2-W-123** One fence is written without its closer: the last block of a list, a description list or a footnote body, when a line comment other than a region marker follows that container as its sibling. Only the open fence lets the comment line end the container (C2-B-111, C2-B-135); behind a closed fence the comment would be a child of the item (C2-B-138). A region marker line closes the container by itself (C2-B-137), so before it the fence keeps its closer and one blank line stands between them (C2-W-034). An open fence keeps no empty line at the end of its value (C2-B-113): where the value ends in one, the writer reports `field-unspellable` at `value` (C2-W-117).

**C2-W-034** A line comment that is a region marker of an include (`#region`, `#endregion`) keeps its line: the writer moves no marker and opens no new line beside one. As in 0.1 (CARVE-P11-073). Since the line ends a paragraph (C2-B-137), a marker among the inline children of a supplied paragraph has no spelling, and the writer reports `structure-unspellable`. A marker that follows another block is a sibling block, and one blank line stands before it (C2-W-017): `a` directly above `%% #endregion` is written with a blank line between, as the tree is the same with or without it.

**Exception C2-W-144** A line comment that is a `carve-lint-disable-next-line` control comment (C2-B-215) and stands directly above a line that holds content in the source is written directly above the line written after it. No blank line stands between them where C2-W-017, C2-W-030 or C2-W-059 would put one, as long as the tree reads back the same without it (C2-W-002); where it does not, the blank line stays. The comment suppresses findings on the next line (C2-B-216), and a blank line there would leave the line it names unsuppressed. A control comment with a blank line below it in the source suppresses nothing and is written by the general rules, so `fmt` does not make it suppress a line either. A supplied tree with no source has each control comment written directly above the next block.

Example 46 (unverified, C2-W-144, C2-W-059)

Input:

```carve
- a

%% carve-lint-disable-next-line
- [b]()
```

Written:

```carve
- a

  %% carve-lint-disable-next-line
- [b]()
```

**C2-W-114** In a description list no blank line stands between a term and its description or between two entries. A later block of a description follows one blank line, at the content column.

## Canonical forms: blocks

**C2-W-035** A heading is written with `=`, one per level, and one space. A `#` in the source is rewritten. A level above six, which only a supplied tree holds (C2-A-071), is written with six markers, and the writer reports `field-unspellable` for `level`. A line break inside a heading is kept, and each continuation line is written at the heading's content column, that is the marker width plus one (C2-B-154).

A `#` heading is rewritten with `=`, one per level (C2-W-035).

Example 26 (unverified)

Input:

```carve
## A
```

Written:

```carve
== A
```


**C2-W-036** A thematic break is written as `***`.

A thematic break of five stars is written as three (C2-W-036).

Example 27 (unverified)

Input:

```carve
a

*****
```

Written:

```carve
a

***
```


**C2-W-037** A code block is written with a backtick fence of the length C2-W-038 states. An info string that holds a backtick has no spelling (C2-B-118): a parse never gives one, and for a supplied tree the writer leaves it out and reports `field-unspellable`.

**C2-W-038** The fence of a code block and of a raw block is the shortest run of at least three backticks that is longer than every bare backtick run on a line of the value, at any indent (C2-B-109 has no column test). This is requirement W6.

A backtick run that is followed by other text on its line closes no fence, so it does not lengthen the fence (C2-B-110, C2-W-038).

Example 9 (unverified, C2-W-037, C2-W-038)

Input:

`````carve
````
a```b
````
`````

Written:

````carve
```
a```b
```
````

**C2-W-039** A div is written with the shortest colon run of at least three that is longer than the run of every div inside it. A div in the children of an include does not count, because the writer never writes it (C2-N-080). The name of an admonition or a directive is its kind. The name of a plain div is its first class, when that class has the shape of a div name and is not one of the names that C2-B-127 gives another meaning; otherwise the div has no name, and all of its classes stand on the attribute line. A writer with an enabled extension matcher keeps the first class on the attribute line when that matcher would claim a div named by it (C2-X-008). The opener of a div, an admonition or a directive is the run, then one space and the name when there is one, then one space and the quoted title when there is one, then one space and the label in brackets when there is one. A raw block is written as a backtick fence whose run is glued to `=` and the format name, with nothing after it.

The div holds no div, so its run is the shortest, three colons (C2-W-039).

Example 28 (unverified)

Input:

```carve
:::: note
a
::::
```

Written:

```carve
::: note
a
:::
```


**C2-W-120** A class has the shape of a div name when it holds only ASCII letters, digits, `_` and `-` (C2-I-030) and is none of the names of `data/div-names.json`. Any other first class stands on the attribute line, which gives the same tree (C2-B-128).

The class `a.b` has no shape of a div name, so it stays on the attribute line and the div has no name (C2-W-120).

Example 29 (unverified)

Input:

```carve
{class="a.b"}
:::
c
:::
```

Written:

```carve
{class="a.b"}
:::
c
:::
```


**C2-W-040** A title is written with a backslash before each double quote and before each backslash that stands before ASCII punctuation or at its end, since the title reads escapes (C2-I-033, C2-A-073). The title of a div source record already holds its escapes and is written as it stands (C2-X-026). The title of a div or an admonition whose last node is a hard break, and that holds no other line break, is written with that break as a backslash and one space before the closing quote, with no loss: `::: "x\ "`. The break is at the end of the content with no line ending after it (C2-I-102, C2-A-152), so it fits on the opener line, and the space keeps the backslash from escaping the quote. Any other title that holds a line break and a label that holds a closing bracket or a line break have no spelling on an opener (C2-B-117, C2-B-119): the writer leaves that field out and reports `field-unspellable` for it. The opener of a code fence is the run, glued to the language word, then one space and the quoted title when there is one, then one space and the label in brackets when there is one: ```` ```php "src/Auth.php" [Composer] ````.

The opener puts one space before the title and one before the label (C2-W-040).

Example 30 (unverified)

Input:

````carve
```php  "f"  [L]
x
```
````

Written:

````carve
```php "f" [L]
x
```
````


**C2-W-041** The title of a code block is written in the info string, in double quotes.

The title stands in the info string in double quotes, behind the language glued to the run (C2-W-041).

Example 31 (unverified)

Input:

````carve
``` php "x"
y
```
````

Written:

````carve
```php "x"
y
```
````


**C2-W-044** A decimal list is written with the numbering form the sidecar records (C2-L-016): the bare dot, or sequential digits from the start value. In the bare form a start value other than 1 stands in a `start` attribute above the list (C2-L-030); in the numbered form the first marker carries it. A start value of more than nine digits cannot be a marker (C2-B-036) and cannot be a `start` attribute (C2-B-219), and a reader refuses it (C2-A-056). A list of repeated `1.` markers is renumbered to sequential digits. A later marker whose number would have more than nine digits is written as `1`: only the first marker carries a value (C2-B-041). With no sidecar fact the bare dot is written (C2-L-030). The bare dot is written only for a list whose delimiter is the period: a decimal list with `)` is written with sequential digits, because a bare `)` is not a marker (C2-B-036, C2-L-031). A bare dot is not written directly behind a bare-dot marker on the marker line, where it would read as text (C2-B-043): there the inner list is written with digits, as in `. 1. a`. A decimal list is written with digits, too, when the first paragraph of one of its items starts with a dot and a space on the marker line, as `1. . . x` for the item `. . x`: behind a bare dot that text would leave the dot no marker (C2-B-043), and the escape procedure (C2-W-088) places no backslash before the dot of the text, so the digits are the departure of C2-W-005. A task item keeps the bare dot, since its box stands between the marker and the text (C2-B-229).

Repeated `1.` markers are renumbered to sequential digits (C2-W-044).

Example 32 (unverified)

Input:

```carve
1. a
1. b
```

Written:

```carve
1. a
2. b
```


**C2-W-045** A list whose style is not decimal is written with its letters or numerals in sequence (C2-L-031). Where the first marker so written would read as another style (C2-B-042), which is an alphabetic list that starts at `i` or `I` and a roman list that starts at a one-letter numeral other than `i` or `I`, the list is written from the first value of its style, `a` or `i` in its letter case, under a `start` attribute that carries the real value (C2-B-045). A later single roman letter stays in an open roman list (C2-B-038), and every single letter stays in an open alphabetic list (C2-B-039). Only the first marker carries a value (C2-B-041), so a later marker that the marker grammar cannot hold, a letter past `z` or a numeral of more than nine letters (C2-B-036), is written as the first value of its style, and a first marker of that kind moves its value to the `start` attribute in the same way.

An alphabetic list is written with its letters in sequence (C2-W-045).

Example 33 (unverified)

Input:

```carve
a. x
a. y
```

Written:

```carve
a. x
b. y
```


**C2-W-046** A task item is written with the character in `task.mark` (C2-A-060). The tree holds `x` for an authored `X`, so `[X]` comes back as `[x]`.

The tree holds `x` for `X`, so the task mark comes back as `[x]` (C2-W-046).

Example 34 (unverified)

Input:

```carve
- [X] a
```

Written:

```carve
- [x] a
```


**C2-W-047** The attributes of a block are written as one brace block on one line directly above the block, with no blank line between. Glued blocks, consecutive attribute lines and the attribute blocks of a fence opener in the source are merged into it (C2-B-093, C2-B-102, C2-B-255), so `carve fmt` moves the attributes of an opener to the line above. This is part of requirement W7.

Two attribute lines are merged into one brace block above the paragraph (C2-W-047).

Example 35 (unverified)

Input:

```carve
{.a}
{.b}
para
```

Written:

```carve
{.a .b}
para
```


**C2-W-048** Inside a brace block the parts are written in the order id, classes, language, keys, classes and keys each in tree order, with one space between two parts and none inside the braces. The language is written as `:tag` (C2-I-029, C2-A-037). A class that the `.name` form cannot hold, such as `a.b`, is written as a quoted `class` key at its place among the classes (C2-I-042).

The parts stand in the order id, classes, keys (C2-W-048).

Example 36 (unverified)

Input:

```carve
{k=v #i .c}
para
```

Written:

```carve
{#i .c k=v}
para
```


**C2-W-049** A key whose value is the empty string is written as the bare key: `{kbd}`, not `{kbd=""}`. A key that starts with `_` is written with an empty quoted value, `{_k=""}`, because a bare key does not start with `_` (C2-I-031).

A key with the empty value is written bare (C2-W-049).

Example 37 (unverified)

Input:

```carve
[a]{kbd=""}
```

Written:

```carve
[a]{kbd}
```


**C2-W-050** A value is written unquoted when it has the shape of an unquoted value (C2-I-032), and in double quotes otherwise. A value of a supplied tree that holds a line feed has no spelling, since an attribute block is one line (C2-I-028): its nearest form writes one space in place of each line feed, in double quotes, and the writer reports `field-unspellable` at the path of that value (C2-W-117). The node and its other attributes are kept, as an expansion and a table cell keep theirs (C2-W-055, C2-W-067).

A value with the shape of an unquoted value is written without quotes (C2-W-050).

Example 38 (unverified)

Input:

```carve
[a]{k="v"}
```

Written:

```carve
[a]{k=v}
```


**C2-W-051** The attributes of a list item and of a table cell are written glued to the marker (C2-B-101).

The attributes of the item stay glued to its marker (C2-W-051).

Example 39 (unverified)

Input:

```carve
-{.c} a
```

Written:

```carve
-{.c} a
```


**C2-W-052** Only leading frontmatter without attributes and with format `yaml` is written with the bare opener `---`, also when the source named the format. Every other frontmatter block names its format glued to the opener: `---yaml`, `---toml`, `---json` (C2-B-164, C2-B-232). Its attribute lines are written directly above the opener, with a blank line before them when needed to separate them from the preceding block (C2-B-230). The form with a space before the name, `--- toml`, is read too (C2-B-164) and is written glued. The body is written as it is.

Leading YAML frontmatter without attributes is written with the bare opener (C2-W-052).

Example 40 (unverified)

Input:

```carve
---yaml
a: 1
---
```

Written:

```carve
---
a: 1
---
```


**C2-W-053** A caption is written directly below its block, with no blank line (C2-B-146), as `^`, one space and its content. This is part of requirement W7.

A caption is written as `^`, one space and its content (C2-W-053).

Example 41 (unverified)

Input:

```carve
![a](u)
^   cap
```

Written:

```carve
![a](u)
^ cap
```


**C2-W-055** A definition is written at column 0 at its place among the children of the document (C2-A-052). A footnote definition is `[^key]:`, one space and its first block on the marker line, with its later blocks two columns in, or at the content column when the first block is a description list (C2-W-024, C2-W-027). A key that ends in an odd run of backslashes takes one space behind it, as in a reference (C2-W-075). An abbreviation definition is `*[key]:`, one space and the expansion, whose leading spaces and tabs are written after that space. An expansion of a supplied tree that holds a line break has no spelling: its nearest form writes one space in place of each line break, so the definition stays one line, and the writer reports `field-unspellable` (C2-W-117). The writer does not move definitions to the end and does not sort them, because their order is part of the tree (C2-A-080).

**C2-W-159** A snippet definition is written at column 0 at its place among the children of the document, on one line: `{$`, its name, one space and its attributes as the parts of one attribute block where it has any (C2-W-047), `}: ` and its children as the inline content of that line, so `{$brand .badge}: [Carve](https://example.org)`. A hard break that is the last child of the definition is written as a backslash at the end of the line (C2-W-079, C2-I-102), with no space behind it and no report. Any other line break in its children, such as a soft break, a hard break with content behind it or a break inside another inline node, is written as one space, as for an abbreviation expansion, and reported with `structure-unspellable`. A snippet use is `{{ $name }}`: a block use alone on its line, an inline use where it stands in its inline content. A paragraph whose only child is an inline use has no spelling, since that line reads as a block use (C2-B-237): the writer writes the block use and reports `structure-unspellable` at the paragraph. The writer never expands a use.

A footnote definition has one space between its marker and its first block (C2-W-055).

Example 42 (unverified)

Input:

```carve
x[^a]

[^a]:   note
```

Written:

```carve
x[^a]

[^a]: note
```


A supplied `abbreviation_def` with the key `A` and the expansion `A`, a line feed and `B` is written `*[A]: A B`, and `field-unspellable` reports the expansion. Under `roundtrip` its template holds the same line: `<template data-carve-abbreviations>*[A]: A B</template>` (C2-H-181).

**C2-W-056** A link definition is written as `[label]:`, one space, the destination and, when there is one, one space and the title in double quotes. A key that starts with a caret takes one space before it, since `[^` opens a footnote definition (C2-B-083), and one that ends in an odd run of backslashes takes one space behind it (C2-W-075). Both spaces fold away (C2-I-079). A key that starts with an at-sign takes no space here. A parsed tree has no link definition with an empty destination, because such a line is text (C2-B-083). For a supplied one the writer reports `field-unspellable`.

A link definition has one space before the destination and its title in double quotes (C2-W-056).

Example 43 (unverified)

Input:

```carve
[r]:   /u 't'

[x][r]
```

Written:

```carve
[r]: /u "t"

[x][r]
```


**C2-W-057** There is no sentinel for an empty body. A parsed item, description or term is never empty: the empty spelling is a marker plus a comment (C2-B-145), and the comment is a node. A footnote body is never empty either, because its marker needs content on its line (C2-B-082). An item, a description or a term of a supplied tree that is left with no content is written as its marker and an empty line comment, `- %%`, `2. %%`, `- [x] %%`, `: %%` or `:: %%`. It is left with no content when it has no child, or when nothing it holds is written, such as an empty paragraph, a heading with no content, or a paragraph or a term of soft breaks alone. The comment keeps the marker from being read as text, so the list or the description list around it reads back. The tree does not hold that comment, so the body still has no spelling of its own: the writer reports `structure-unspellable` at the item, the description or the term, and at each block it held. For a paragraph of soft breaks the report stands at the breaks (C2-W-124), and what a term held has no report of its own. A list, a description list or a sibling that reads back is not reported. A heading with no content that stands anywhere else is left out and reported. An empty footnote body in a supplied tree has no spelling, and the writer reports `structure-unspellable` for it. An imported note with no content holds the paragraph of `[^1]: {%%}` instead (C2-M-063).

The empty item is a marker and a comment, and the writer keeps the comment (C2-W-057).

Example 44 (unverified)

Input:

```carve
-  %%
```

Written:

```carve
- %%
```


**C2-W-058** An include writes its decoded `options` in the rank order of `data/include-options.json`: `code`, `lines`, `region`, `rows`, `cols`, `shift`. A range writes its range text, a list of column names writes a quoted comma-separated list with escapes, an integer writes decimal, `auto` writes `auto`, and `code: true` writes `@code` without a value. Original quote and escape spelling comes from the source-layout record (C2-L-055). The entries of `invalid` follow the options, each after one space and as the tree holds it (C2-A-181). An entry that would not read back as the same invalid option, such as `@lines:1-2` with no `lines` before it, has no spelling and is reported (C2-W-117). A path is quoted when its bare form cannot hold it (C2-B-202); a double quote and a backslash in it are escaped with a backslash. A path with a line break is unspellable and reported (C2-W-117). The writer never writes the `children` or the `file` of an expanded include, and reports no loss for them (C2-N-080).

The options are written in rank order, `code` before `lines` (C2-W-058).

Example 45 (unverified)

Input:

```carve
{{ a.crv @code @lines:1-2 }}
```

Written:

```carve
{{ a.crv @code @lines:1-2 }}
```


An include is written as its directive, with no children and no `file` (C2-N-080).

Example 25 (unverified)

Input:

```carve
{{ x.crv }}
```

Written:

```carve
{{ x.crv }}
```


**C2-W-059** A comment is written in its `form` (C2-A-074): `%% text` for a line comment, with the one space the reader removes again (C2-A-074) and with no space when the value is empty, a `%%%` block for a block comment, whose opener and closer are the shortest run of at least three percent signs that is longer than every bare percent run in its body (C2-B-110), `{% text %}` for a braced comment, and `{%%}` when its value is empty. A line comment is one line, so outside a line block each line feed in its value, which only a supplied tree holds, is written as one space, and the writer reports `field-unspellable` at that value (C2-W-117). A space that would then end the line is not written (C2-W-022). A `text` node behind the comment that the comment then takes is reported at its own `value`, and a text that survives is not reported. In a line block a line comment has no spelling, since `%%` is text there (C2-B-135). The writer leaves it out, writes a line that holds nothing else as an empty line, and reports `structure-unspellable` at the comment, whatever its value holds (C2-W-117). Only a comment that ends a line with other content in a container is kept, as a lazy line below that line (C2-B-024), with one space for each line feed and `field-unspellable` at that value. A comment-only line is written at the column of the leaf or container that holds its node (C2-B-138). A comment that a container holds is written after one blank line when the block before it ends in a paragraph, a heading, a term or a caption, because without the blank line the comment would be a lazy line or a child of that leaf and move into it (C2-B-024, C2-B-138), and when the block before it is a table, because the comment would become a child of the table (C2-A-086); a comment that stands between a figure group and its caption is written between the closer of the group and the caption line, and so is a comment that is the sibling after a code block with a caption (C2-A-082); in every other place it stands directly below the block before it. Where a block of the same item follows the comment, that blank line stands inside the item and does not make the list loose (C2-W-030).

**C2-W-060** A term is written as `::`, one space and its content. A description is written as `:`, one space and its first block, and its later blocks at the content column.

## Canonical forms: tables

**C2-W-061** A table row is written as a pipe, its cells, and a closing pipe. Every row ends with a pipe (C2-B-166).

**C2-W-062** A cell is written as its prefix glued to the opening pipe, one space, its content and one space before the next pipe. The prefix is the header mark `=` when the cell is a header cell, then the brace block when the cell has alignment or attributes; in that brace block the alignment marks stand first, the horizontal mark and then the vertical mark, and `?` stands in place of the horizontal mark where the cell has a `valign` other than `baseline` and no `align`: `|={>} Price |`, `|={>^} Price |`, `|{?v} 2 |`. A mark is written from the cell's own `align` and `valign` only; an alignment the cell takes from its column is not written on it (C2-B-213). A `valign` of `baseline` has no mark: the writer leaves it out and reports `field-unspellable` (C2-W-117). The space after the prefix is written also where the content is empty, `|= |`; after a header mark with no brace block it is what keeps the mark a mark before text (C2-B-171). A data cell whose text starts with `=` needs no escape: its padding space keeps the `=` off the pipe, `| =SUM(A1) |`.

Example 16 (generated)

Input:

```carve
|={>^} A |={?v} B |
|{~~ .c} a | b |
```

Written:

```carve
|={>^} A |={?v} B |
|{~~ .c} a | b |
```

**C2-W-063** A span mark is written with the same padding: `| ^ |`, `| < |`. In the head it carries the header mark, `|= ^ |`, so that a row of span marks stays a head row (C2-B-174). A cell whose content is only `^` or `<` and is not a span is written with an escape.

**C2-W-064** A row is written with exactly the cells it has. The writer adds no empty cell to make the rows equally wide.

**C2-W-065** A row attribute is written glued to the closing pipe (C2-B-167).

**C2-W-066** A table is written in the form the sidecar records, pipe or delimited (C2-L-023), when the tree allows it. With no fact it is a pipe table, and a table with no rows is a delimited table (C2-L-036). Where a delimited table is written and no fact names its format, the format is `csv`. A delimited table is written with a `header-rows` attribute, whose value is the number of rows of its head, 0 for a table with rows and no head, where the head is not exactly the first row, the default of the form (C2-B-209), and where the sidecar records `headerRows` with that number (C2-L-057). A table with no rows has an empty head, which is the default, and takes no `header-rows`. A pipe table takes the attribute, the number of rows of its head, 0 included, wherever the rows and keys the writer writes would give, without it, a head other than the tree's. That head is the head of C2-B-178, ended above the foot where the empty `body-rows` of C2-B-187 applies, and it is taken after C2-W-136 has settled which keys are written and which body rows lose their header marks. A head row that holds a data cell is one such case (C2-B-186), a body whose leading rows of header cells keep their marks is another (C2-W-136), and a head of header rows above an empty body and a foot of header rows, which `{header-rows=1 footer-rows=1 body-rows=0}` above `|= a |` and `|= b |` reads, is a third. Where the written rows and keys give the tree's head, no `header-rows` is written: `{header-rows=1}` above `|= a |` and `| 1 |` is written without it. In a delimited table a cell that holds the separator, a double quote or a line break is written in double quotes with each double quote doubled, and so is an empty cell that is the only cell of the last row, which an empty line would drop (C2-B-226); every other cell is written bare. A cell that holds only one space is therefore written as a bare space line inside the delimited table body (C2-W-022).

Example 13 (unverified)

Input:

````carve
{table}
```csv
a
""
```
````

Written:

````carve
{table}
```csv
a
""
```
````

**C2-W-067** Continuation rows are written at the places the sidecar records (C2-L-019, C2-L-020). With no fact a row breaks only behind a hard break, up to the limit of a row (C2-L-035). Since no inline form crosses a row (C2-B-223), a hard break of a `cell_paragraph` inside emphasis, strong, underline, strike, highlight, superscript, subscript, insert, delete, a span or a link closes that form before the break and opens it again behind it, at every depth, and the writer reports `structure-unspellable` at each form it closed, not at the break. A form with nothing to hold on one side of the break is not written on that side, and only the first part keeps an `id`. Inside an inline footnote or an inline extension a hard break of a cell has no spelling and is reported (C2-W-117). A soft break in a cell has none either: the writer writes a space and reports `structure-unspellable` at the break. A cell that holds nothing but soft breaks is written as an empty cell, its prefix and one space, and each break is reported. A node in a pipe table cell whose value holds a line feed, which only a supplied tree gives, has no spelling there: the writer writes a space in place of each line feed and reports `field-unspellable` (C2-W-117). A delimited table writes a cell that holds a line break in double quotes (C2-W-066).

**C2-W-068** The option `alignTables` pads the cells of each column to one display width. It is off by default, the tree is the same with it on, and the two gates hold in that mode too. As in 0.1 (CARVE-P11-071). C2-W-118 and C2-W-119 state the padding and the width.

**C2-W-118** With `alignTables`, each cell of each line of a pipe table is a segment: the cell prefix, one space, the content as the writer spells it on that line, and one space. An empty cell is its prefix and one space. A span mark is the content of its own cell. On a continuation line the leading `+` takes the place of the leading pipe and is outside the first segment. The width of a column is the largest display width (C2-W-119) of its segments over every line of the table, continuation lines included. Each segment is padded with spaces after it, before the next pipe, up to that width; no space is added before the content, also for a right or centered cell. A row attribute behind the last pipe, a caption and the lines around the table count toward no width. A table written with `alignTables` and formatted again in that mode keeps its bytes, and `carve fmt --check` in that mode compares the source with the aligned form.

**C2-W-119** The display width of a segment is the sum of the widths of its extended grapheme clusters, by UAX #29 of Unicode 18.0.0. A cluster has width 2 when any of its code points has the East Asian Width W or F of Unicode 18.0.0 (UAX #11), and width 1 otherwise, an ambiguous-width (A) cluster included. A padding space has width 1. These property values hold whatever Unicode version the host runtime has; the version is the one C2-I-127 pins for every Unicode property of the 0.2 documents.

Example 7 (generated, `--align-tables`)

Input:

```carve
|= Name |={>} 価格 | Note |
| tea | 2 | < |
+ green tea | | |
| café | 12.5 | hot |
```

Written:

```carve
|= Name     |={>} 価格 | Note |
| tea       | 2        | <    |
+ green tea |          |      |
| café      | 12.5     | hot  |
```

**C2-W-135** A `comment` among the rows of a table, or after its last row, is written as a comment-only line at its place (C2-W-059). The trailing line comment of a row reads to the same tree as that line (C2-A-086), so the writer does not write the trailing form: `| 1 | 2 | %% note` is written as `| 1 | 2 |` and, on the next line, `%% note`. A comment that is the last child of the last group is written below the last row and its continuation rows and is followed by the empty continuation row `+ |`, which adds nothing to the row (C2-B-184) and keeps the comment in its group (C2-A-086): the tree of `| a |`, `%% x` and `+ b |` on three lines is written `| a b |`, `%% x` and `+ |`, and `fmt`, which keeps the continuation row of the source (C2-A-094), writes `| a |`, `+ b |`, `%% x` and `+ |`. That last row stands for every continuation row of the source that has only empty fragments, and `fmt` writes none of those again, so its output is formatted to the same bytes (C2-W-003).

Example 11 (unverified)

Input:

```carve
| a |
+ |
%% x
+ |
```

Written:

```carve
| a |
%% x
+ |
```

**C2-W-136** A key `aligns`, `valigns`, `widths`, `header-rows`, `footer-rows`, `body-rows`, `body-header-rows` or `body-header-cols` that a table keeps in `attrs` (C2-B-227) is written once, from `attrs`, at its place among the keys (C2-W-048). The writer makes one of these keys from the table fields, as it makes `header-rows` from the groups (C2-W-066), only where `attrs` holds no key of that name. The keys it makes stand after the keys of `attrs`, in the order this clause lists them. A table of more than one body, or with an empty body, a body that starts with rows of header cells or a `rowHeadColumns`, is written with `body-rows`, the data rows of each body; with `body-header-rows`, the leading rows of header cells of each body, where a body has them; and with `body-header-cols` where a body has `rowHeadColumns`. A body that lacks one of these takes the entry `0` in `body-header-rows` and an empty entry in `body-header-cols` (C2-B-230). A table with a foot and no body whose first foot row has header cells only, with a head or without one, is written with `footer-rows` and an empty `body-rows`, which ends the head above the foot (C2-B-187): the head `|= A |` and the foot `|= F |` are written `{footer-rows=1 body-rows}` above both rows, and a foot of the rows `|= F |` and `| x |` alone is written `{footer-rows=2 body-rows}` above both. The cells of those leading rows are written without header marks: the key makes them header cells, and a leading row of header marks would read as the head (C2-B-178). Where `attrs` keeps any of `body-rows`, `body-header-rows` or `body-header-cols`, the writer makes none of the three: the lists take effect only beside a `body-rows` that does, and where a value breaks a rule none of the three has an effect (C2-B-230), so a made key would give the kept one an effect or lose its own. The leading rows of header cells of a body then keep their header marks, and `header-rows` ends the head above them (C2-W-066): a body of the row `|= a |` under an empty `body-rows` kept in `attrs` is written `{body-rows header-rows=0}` above `|= a |`, and a body of the row `|= h |` under a `body-header-rows=1` kept in `attrs` is written `{body-header-rows=1 header-rows=0}` above `|= h |`. A supplied tree that has no such spelling beside a kept key, with more than one body, an empty body or a `rowHeadColumns`, is written from the table fields, and the kept key is reported as `field-unspellable` (C2-W-117). Where a supplied tree holds both, such as `aligns=x` in `attrs` and an `align` on a column, the two cannot be spelled as two keys of one name (C2-A-035): the writer writes the key from the table fields and reports the key in `attrs` as `field-unspellable` (C2-W-117).

**C2-W-145** A `colspan` or `rowspan` above 1 on a cell that no mark cell of the tree covers, as an import gives it (C2-A-093), is written with the span marks that a parse reads back as that count. A `colspan` of n adds n - 1 cells `| < |` directly behind the cell. A `rowspan` of n adds one cell `| ^ |` in each of the next n - 1 rows of the cell's group, at the place that puts it in the cell's column, counted as a parse counts the columns of a row with spans (C2-B-172). The added cells are written as C2-W-063 writes a mark, and the writer reports no loss for the count. For a cell with both counts above 1, each added cell `| ^ |` has the same number of cells `| < |` directly behind it as the cell itself, so that it joins (C2-B-172). A `colspan` that no mark cell gives has a limit, so that a small tree does not give a source that grows with the count: `written_colspan` of `data/limits.json`, 1,000. The writer writes a table with a cell above the limit as if the `colspan` of that cell were 1,000, so with 999 cells `| < |`, and reports `field-unspellable` at the `colspan` (C2-W-117). Each `| ^ |` of its row span then also has 999 cells `| < |` behind it. The columns of the written table, the places of the `^` cells and the limit of a row (C2-L-035) follow from the written count. The limit applies before any allocation that depends on the count. A `colspan` that `<` mark cells of the tree give has no limit here, since its marks are nodes of the tree.

## Canonical forms: inline

**C2-W-069** Emphasis is written with `/` and strong with `*`. Where the bare delimiter would not open or close at that position (C2-I-047, C2-I-048), or the content holds the same delimiter in a position that would pair, the braced form is written: `{/usr/local/}`.

**C2-W-070** An emphasis or strong node with an ancestor or a descendant of its own kind is written in the braced form.

**C2-W-071** Underline, strike and highlight are written in their braced forms, `{_text_}`, `{~text~}` and `{=text=}`. They have no bare form in 0.2 (C2-I-046).

**C2-W-073** A link title is written in double quotes. Single quotes are rewritten to that form.

**C2-W-074** A link with an empty destination is written as `[text]()`, and an image as `![alt]()`. The writer adds no placeholder.

**C2-W-075** A reference is written with the verbatim text the sidecar records (C2-L-022), including its authored backslashes and without spaces and tabs at the end of a line of it (C2-W-022), when reading that text gives the node the tree holds: the same content, the same `key` and the same form (C2-L-006). Otherwise it is written from the tree: its content, then `[key]` for the form `full` or `[]` for the form `collapsed`, and no label tail for the form `shortcut` (C2-L-040). A key that starts with a caret or an at-sign is written with one space before it inside the label brackets, since a label whose first character is one of them is no reference label (C2-I-078) and the space folds away (C2-I-079). A key that ends in an odd run of backslashes is written with one space behind it, since the last backslash would escape the closing bracket (C2-I-076). The verbatim text goes back after the candidate of C2-W-088, whose bare and verify parses read every reference from the tree: the references that have it take it all together where the block written with them reads back as the tree in the whole output (C2-W-006, C2-W-089); where it does not, each in document order takes it where the block, with the references before it as decided, still reads back, and keeps its spelling from the tree otherwise. A key difference seen only in a temporary C2-W-088 form is not a loss by itself. Loss is judged on the emitted whole output after the reported-opener fallback, this clause's verbatim restoration, and the authored-block fallback and the plain fallback of C2-W-088.

**C2-W-076** An attribute block of an inline host is written glued to the host, as one block in the order of C2-W-048. Glued blocks of the source are merged (C2-I-039).

**C2-W-077** A code span is written with the shortest backtick run that does not occur in its content, and with one space of padding on a side only when that side of the content is a backtick; spaces at either end of the content are written as they are (C2-I-016). A value that starts with a space and a backtick, or ends with a backtick and a space, has no spelling, since C2-I-016 removes that space: the writer writes it without padding on that side and reports `field-unspellable` (C2-W-117). This holds for a literal-text span and a math span too, which are written as a code span with their prefix (C2-W-116).

**C2-W-078** A smart-punctuation node is written as its `source` (C2-A-098). Every arrow is thus written as typed (C2-I-115): `fmt` writes `a --> b <==> c ---> d` unchanged.

**C2-W-116** Every other inline node is written in the one spelling its syntax clause gives: a mention as `@name` and a tag as `#name` (C2-I-090), a symbol as `:name:` (C2-I-093), an unqualified inline extension as `:name[content]` (C2-I-094), superscript as `{^text^}` and subscript as `{,text,}` (C2-I-057), an insertion as `{+text+}` and a deletion as `{-text-}`, an editorial comment as `{#text#}` (C2-I-063), an inline footnote as `^[content]` (C2-I-089), a footnote reference as `[^label]` (C2-I-087), a cross-reference as `</#id>` (C2-I-096), an autolink as its target in angle brackets, which for the email form is its `text` (C2-I-073, C2-A-216), a no-break space as a backslash and a space (C2-I-011), a literal-text span as `!` glued to a code span (C2-I-018), raw inline as a code span with `{=format}` glued to it (C2-I-021), and an `abbreviation` as its `key`, the word as typed. A `caption_number` is written as `#`, the mark of C2-B-207; only its number is a resolution result (C2-A-133, C2-A-162) and is not written. An inline node that needs content and has none in a supplied tree, such as an emphasis, a span or a link text with no children where the syntax needs at least one character, has no spelling: the writer leaves it out and reports `structure-unspellable`. A `cell_paragraph` is written as the content of its cell (C2-W-062).

**C2-W-160** A `leaf_extension` is written as one line: `::`, its name, `[`, its label written as the content of an inline extension (C2-W-116), `]`, and its attributes as one attribute block glued to the bracket, with no attribute line. A label that holds a line break has no spelling on one line, and the writer reports `field-unspellable`.


An email autolink is written as its visible text, and a `mailto:` URL as its URL (C2-W-116, C2-A-216).

Example 10 (unverified)

Input:

```carve
Mail <a@b.org> or <mailto:a@b.org>
```

Written:

```carve
Mail <a@b.org> or <mailto:a@b.org>
```

**C2-W-079** A hard break is written as a backslash at the end of the line.

**Exception C2-W-080** Inside a line block, and inside a hard-break block written with its opener, a hard break is written as the bare line ending where reading that line ending gives the same tree.

**C2-W-081** A div with the class `hardbreaks` is written in the form the sidecar records (C2-L-018) when the tree allows it. With no fact the opener is used when every line break in the div is a hard break, `hardbreaks` is the last of its classes and the classes before it give the div no name (C2-W-039), and the class form otherwise (C2-L-034). The opener adds the class last (C2-A-068), so the opener form on a div with another last class would change the tree. The opener `::: \` has no place for a name, and an extension claims a div by its name and not by its classes (C2-X-008), so a div with a name keeps it on its opener, as `{.hardbreaks}` above `::: details`. Where the opener is written, the class `hardbreaks` is not written on the attribute line: the opener stands for it. The class form is a div whose classes are written as for any div (C2-W-039): where `hardbreaks` is the first class it is the div name, as `{.x}` above `::: hardbreaks`.

**C2-W-082** A quote is written in the form the sidecar records, `>` lines or a quote fence (C2-L-017). With no fact it is written with `>` lines (C2-L-033). A quote with no children is written as one line that holds only `>`, or as a quote fence with no body where the sidecar records that form. A sigil div is written with one space between the colon run and its sigil: `::: >`, `::: |`, and the backslash for a hard-break block (C2-B-196).

The sidecar of the source records the quote fence, so the writer keeps it (C2-W-082, C2-W-083).

Example 18 (unverified)

Input:

```carve
::: >
a
:::
```

Written:

```carve
::: >
a
:::
```


## The sidecar

**C2-W-083** The writer takes six spellings from the sidecar when the fact is present and the tree allows the form (C2-L-042):

| Spelling | Fact | With the fact | Without |
|---|---|---|---|
| ordered numbering | `bare` | bare dot or written numbers, as recorded | bare dot (C2-L-030) |
| quote form | `fenced` | `>` lines or quote fence | `>` lines |
| hard-break block | `hardBreakOpener` | opener or class form | opener when every break is hard, the class is last and the classes before it give no name, else class form |
| table form | `sourceFormat` | pipe or delimited | pipe; delimited when the table has no rows |
| declared head count | `headerRows` | `header-rows` on a delimited table, also where it equals the default | `header-rows` only where the head is not the first row |
| continuation rows | `continuationLines`, `wraps` | rows broken at the recorded places | one line per row, and a continuation row behind each hard break that has content after it (C2-L-035) |

**C2-W-084** The writer also takes `rawRef` (C2-W-075) and `optionSpelling` (C2-W-058).

**C2-W-085** The writer reads no other sidecar fact, except the `source` and the byte ranges that the authored-block fallback of C2-W-088 reads. The heading marker, the thematic break, the fence character and length, the frontmatter opener, the marker columns, the continuation style and the counts of blank lines are written in their canonical form whatever the sidecar records. The spacing of a fence opener (C2-W-040) and the padding of a table cell (C2-W-062) have no sidecar fact and are written in their canonical form too. The other facts of the sidecar are for editors and other tools (C2-L-046).

The heading marker is written in its canonical form whatever the sidecar records (C2-W-085).

Example 19 (unverified)

Input:

```carve
# A
```

Written:

```carve
= A
```


**C2-W-086** The tree wins: a fact that contradicts the tree is ignored (C2-L-006).

**C2-W-087** Both gates hold with and without a sidecar. `fmt` reads the sidecar of its own parse, so C2-W-003 is tested on that path.

**C2-W-127** The option `normalize` makes `fmt` write as if there were no sidecar: every spelling of C2-W-083 takes its form of the column "Without", a reference is written from its key and not from `rawRef`, and an include option from its value and not from `optionSpelling` (C2-W-084). It keeps the reference form, including `shortcut`. So a quote fence becomes `>` lines, a delimited table a pipe table, written numbers the bare dot, and a continuation row joins its row, unless the tree needs the other form. It is off by default. The tree is the same with and without it (C2-W-002), so the authored-block fallback of C2-W-088 still reads the sidecar's `source` and byte ranges under it, and a normalized document is stable under `fmt` with the option and without it (C2-W-003). On the command line it is `carve fmt --normalize`, and it combines with `--check` and `--diff`.

## Escaping

**C2-W-088** Text written from the tree rather than verbatim reference text (C2-W-075) takes one ordered escape procedure. First write it bare and parse the whole block group in its document context, including the document's link definitions. The bare text gives each emphasis and strong its C2-W-069 form: where that parse shows a bare pair's own delimiter in its content pairing, or its content reading on past it, write that pair braced and parse the bare text again, and take that parse as the bare parse where it reads back or still reports a kind or asks for a form; otherwise the pair stays unbraced and the first parse stands. This bare parse reads every reference from the tree, including one whose sidecar records a verbatim spelling. Compare it with the tree and report each construct it holds that the tree does not, including nested constructs at different offsets. A break or a blank that the source cannot hold does not end this comparison. In a pipe table cell a break with no spelling (C2-W-067, C2-W-117) counts as what its source reads as: a space for a soft break and for a hard break whose backslash a line comment takes (C2-W-059), a no-break space for a hard break inside a footnote or another form it does not split. The spaces and tabs that start a line of a cell, and a text of only spaces and tabs that starts a line of a paragraph, count as absent. Each is still reported. This comparison, like the verify comparison, covers the whole group: behind a difference it goes on from the next line of the leaf block where the parse and the tree start the same node again. Where two reported constructs start at one offset, the outer one supplies the kind; nesting alone does not discard the inner kind. Thus a bare footnote containing an emphasis and a code span reports all three kinds when none is on the tree, and their potential openers are escaped together before the verify parse. A construct that opens on a node's own opener is that node, even when it ends elsewhere: C2-W-125 repairs the missing node. The kind is the opener as C2-W-090 escapes it: the character that takes the backslash, with the following mark for a braced opener such as `{^`, and the second hyphen for a hyphen run. A block opener at the start of a line has a line kind: its first character, or the delimiter behind an ordered marker's digits or letters. A block opener behind another block's marker on the same line and a C2-W-125 backslash take their own escape and give no kind. For every kind reported in a leaf block, escape every potential opener of that kind in that block, including those the bare parse did not report. The leaf block directly holds the affected inline content, such as a paragraph, heading, term or table cell; its enclosing list or quote is not the unit. A potential opener is an unescaped place in the bare text where the kind's opener stands: for a line kind, the start of each line with that first character or delimiter; for `/` and `*`, each delimiter whose neighbors let it open (C2-I-047, C2-I-049); for other kinds, the first character of each run of its characters. A hyphen run has at least two hyphens, since a single hyphen opens no dash (C2-I-111): `é- [a]: /u` keeps its single hyphen bare. Pairing, stack state and the depth limit of C2-I-118 do not remove a potential opener from the set. Under a definition of `a`, bare text `[a] and [b]` becomes `\[a] and \[b]`, since the resolved `[a]` reports kind `[`. In the same candidate, apply the nine ordered C2-W-125 repair rows once to tree nodes the bare parse missed or ended early, and to nodes that the proposed bulk escapes would change. For each missing node or overlapping stretch, the first applicable row supplies its backslash; later rows do not replace it. The rows use the bare parse, tree and proposed bulk escapes, without an individual trial parse. A row that relocates an opener escape replaces it in the candidate; another case backslash does not cancel a reported kind. Place all these escapes before the second, verify parse of the complete candidate in document context. Keep it if it reads back as the tree. Otherwise compare the failed verify parse with the tree. Rebuild one reported-openers-only candidate from the bare text: escape only the individual openers reported by either the bare or the failed verify parse, not every potential opener of their kinds, and apply the C2-W-125 repairs that those parses and their proposed escapes require. Thus an escape placed only by the bulk-kind step is absent, while an opener exposed by that step can still take its backslash. Parse this complete fallback candidate once. Keep it if it reads back. This extra fallback parse counts toward the document repair budget (C2-W-010, C2-W-133). If it does not read back, use the authored-block fallback below when source is available; the plain fallback below follows only where that fallback fails too, or at once where no source is available. No successful form loses a backslash after verification. Every candidate, including an authored-source fallback, must read back without an effective plus form (C2-W-161); escape a restored plus or reject the fallback. `data/escape-contexts.json` defines the opener kinds, and `data/writer-repairs.json` gives the ordered row triggers and positions. No other repair order or parse loop chooses canonical bytes. After C2-W-075 restores references, compare the emitted whole output with the tree. If it differs, take in document order each source-backed leaf block whose subtree does not read back in that output. Replace its spelling with its authored source from the sidecar's `source` and byte range (C2-L-007, C2-L-012), keeping every earlier replacement, and take the first cumulative state whose emitted whole output reads back as the tree. If none does, go on the same way, in document order, with each remaining source-backed leaf block whose emitted spelling differs from its authored source slice. A block that reads back keeps its canonical spelling otherwise (C2-W-005, C2-W-035). The authored source is written with each CR directly before an LF dropped (C2-B-010, C2-W-016); a lone CR keeps its treatment under C2-W-016. The authored source also follows C2-W-022: a space or tab at the end of a line that is no content is not written, and the output ends with one LF (C2-W-016). A hard break keeps the canonical spelling of C2-W-079. The read-back test runs on the output after these changes. The fallback applies under `normalize` too (C2-W-127). Do not repeat the bare or verify parse after an authored replacement. A supplied tree without a sidecar has no such fallback and goes on to the plain fallback at once. A leaf block is the block that directly holds the affected inline content (a paragraph, heading, term or table cell), not an enclosing list or quote. An authored block taken by this fallback is exempt from this clause's escape-defect test. The plain fallback comes last, so a form that reads back through its authored source keeps those bytes: it runs for a group that still does not read back after the authored-block fallback, or at once where no authored source is available, as for a supplied tree without a sidecar and every import. It starts from the reported-openers-only candidate. In each leaf block, inline title and caption that does not read back there, escape every ASCII punctuation character of each text node; a leaf block, title or caption that reads back keeps its form, also where it lost only a CR (C2-W-117). Whether a block reads back is decided for the block alone: write it in the form of the candidate without the blocks beside it and parse it with the definitions of the document, so a block that splits or swallows the next one does not take its neighbors along. The block keeps the escapes and forms of the candidate; a spelling that follows from its place, such as that of a hard break (C2-W-079, C2-W-080), is the one of the place it is written in here. Write a block of a list item, a description or a footnote body as a block of a list item, below a paragraph unless it is the first block of an item, since there a marker line opens a list (C2-B-015) and only the first line holds a task box (C2-B-046); the item of a first block keeps its task state, and no container keeps other attributes. Write a block of any other container in a block quote. Write a term or a line in a definition list or line block of its own, in the place of its list or block. Read the title or caption of a container with one plain paragraph for its blocks, and the caption of a table with no row in the table. Write a table cell in a table of its own with one cell, in the place of its table. Add the braced forms (C2-W-069, C2-W-070) that the parse of the reported-openers-only candidate asks for. Where such blocks, titles and captions together hold a text node inside a reference and one outside, escape the texts inside their references first and verify the complete candidate; if it does not read back, escape every text of each block, title or caption that still does not read back, and of no other. Where the first step suffices, a second format takes the reference verbatim (C2-W-075), so the text around it keeps the form it has in the reported-openers-only candidate (C2-W-166). The label of a collapsed or shortcut reference still folds to its key (C2-W-075), so its key takes no backslash from this step. Verify the complete candidate and keep it if it reads back as the tree. Otherwise a cell may fail only through another cell of its row, since a code span holds the `|` between them (C2-B-169). Decide again which blocks read back, now writing each table whole and comparing it cell by cell. In each row with a cell that does not read back, go through the runs of backticks on each of its written lines from the last to the first, and escape every backtick of a run in a text node that a run behind it on that line would close. A hard break or a continuation row starts the next line of its cell (C2-B-223), and the runs of a code, math, literal or raw span close as well, but take no escape. No other backtick counts, such as one in a link destination or an attribute. Here an opener is the part of a run behind an escaped backtick, or the whole run where none is escaped, and a closer has the length of the run as written between backslashes, since a backslash is content inside a code span: an escaped run offers closers of one backtick, and the last backticks of a text join the delimiter of a code span directly behind it. If this adds an escape, verify the complete candidate. If it does not read back, take the following steps in order, each on top of the one before, and verify after each that changes the candidate: escape every text of each block, title or caption that does not read back with its tables written whole; add the braced forms that the failed verify parse asked for; escape every text of the group. Keep the first candidate that reads back. No other round follows. These parses count toward the document repair budget. For the text `</#a> </#b> </#c>` the bare parse reports `<`, the failed verify parse reports `/` and `#`, and the reported-openers-only candidate `\<\/\#a> \</\#b> \</\#c>` pairs the last two slashes; the plain fallback gives `\<\/\#a\> \<\/\#b\> \<\/\#c\>`. An emphasis holding a strong with the text `</#h>a` needs no plain fallback: the bare parse closes the emphasis at the slash of `</`, so row five escapes that slash in the bulk candidate, beside the kinds `<` and `#`, and the strong keeps its bare form: `/*\<\/\#h>a*/ b`. A plain fallback candidate that reads back replaces the spelling of the group, authored replacements included. If the plain fallback does not succeed either, the group keeps the state the authored-block fallback left, and the writer reports the remaining loss (C2-W-117) or refuses the group under C2-W-133. In text written by this procedure, a backslash it does not place is a defect, and so is a missing one; C2-W-125 and C2-W-146 name the few it adds.

**C2-W-089** The bare and verify parses of C2-W-088, in the document context, decide the recommended escape bytes, and C2-W-166 says which other backslashes conform. The ordered repair table, the reported-openers-only fallback and the plain fallback are part of that decision. An engine that finds exactly the same bytes by a table or another exact test follows this clause (C2-W-010). The lists below name the constructs that the test must cover; they do not replace the procedure. This is requirement W2.

**C2-W-090** A text line that would be an effective standalone plus takes `\+` at document column 0; item text `+` that would be an effective marker-line plus takes `\+` behind the item marker and optional task box (C2-W-161). The unit of an escape is the opener: where a construct opens on a run of characters, the escape is placed so that the whole run reads as text. The backslash stands before the first ASCII punctuation character of the construct, with two exceptions. In a hyphen run it stands before the second hyphen (C2-W-099), or before the first when the second starts a dash that the tree holds. In a sigil glued to a bracket or a backtick (`![`, `^[`, `!` or `$` before a backtick) it stands before the bracket or the backtick, or before the sigil when the bracket or backtick opens a construct that the tree holds.

**C2-W-091** The ordered procedure of C2-W-088, including its reported-openers, authored-block and plain fallbacks, gives one form for a tree and its available source-backed layout. A verified candidate keeps its placed backslashes, even when another backslash would have made one unnecessary; the writer does not prune them. For the text `x<a:b>=}` with authored source `x\<a:b\>=}`, the bare parse reports an autolink at `<`. The bulk candidate `x\<a:b>=}` then reads `>=` as a comparison sign (C2-I-117); the failed verify parse reports `>`, so the reported-openers-only fallback rebuilt from bare text gives `x\<a:b\>=}`. The text `x(/u)(/u)/` is written `x(\/u)(\/u)/`: the bare parse reports slash pairing, and both slashes whose neighbors let them open take a backslash in the one candidate; the last cannot open (C2-I-047) and stays bare. An engine may decide the escapes by another test instead of the stated parses, but its output conforms under C2-W-166 and it counts any parse it uses against C2-W-133. For a tree from a parse the procedure preserves the tree or refuses under C2-W-133. For a supplied tree without source-backed layout, the finished form may not read back; the writer reports each missing node as a loss (C2-W-011, C2-W-124).

**C2-W-166** The clauses on escapes give the recommended output, and the conformance cases state it. Every engine writes text that reads back bare exactly as recommended, byte for byte, and adds no backslash there. Text that needs a repair may take other backslashes. Text is taken here as the lines between two blank lines, and each list item starts new text. It reads back bare where the recommended output still parses to its tree without the escapes of these lines, or without any escape; a literal backslash written as two, and a backslash in a code span, a comment line, a link destination or an attribute value, are no escapes of the text. An output with other backslashes conforms where all of these hold:

- it differs from the recommended output only in backslashes before ASCII punctuation;
- it parses to the same tree as the recommended output (C2-W-002);
- a second `fmt` leaves it unchanged (C2-W-003) and reports no loss;
- it reports the same losses, with the same codes and paths.

Lost content, a wrong or missing loss report, a refusal that C2-W-133 does not allow and work beyond C2-W-010 stay defects.

**C2-W-125** A node of the tree may fail to form in the bare parse of C2-W-088 because text that opens nothing there keeps the node from forming or ends it early. The writer applies the nine repairs below in their numbered order, once, to the bare candidate before its verify parse. The same ordered triggers and backslash positions are in `data/writer-repairs.json`. One: a bare opening brace that reads on into a later construct of the tree gets the backslash, `x *\{*` for a strong `{`; of several braces it is the one glued before the construct, or else the last one inside the construct before its own attribute block, or else the nearest before it. Two: where the right neighbor decides the direction of a smart quote of the tree, the neighbor gets it, `x/"\]` for a left double quote before `]`. Three: where a sigil stands before the bracket of a footnote reference of the tree, the sigil gets it, `x\^[^[]`. Four: where a hyphen run starts with a dash of the tree and ends in text, the first hyphen behind the dash gets it, `x--\-` for an en dash and a hyphen. Five: where a closer, a lone bracket or a sigil inside a bracket label keeps a link or a braced span from forming or ends it early, its first character gets the backslash, as the `/}` inside a braced emphasis, a `[` or `]` inside an inline footnote, and the caret of link text `^a` in `[\^a](/u)`. So does the last character of the content of a bare emphasis or strong where it is the pair's own delimiter and forms a run with the closer (C2-I-049): an emphasis of the text `{/` before the text `} c` is written `/\{\//} c`. Six: where a text character directly behind a node would lengthen that node, it gets the backslash, as a backtick behind a code span and a name character behind a mention or a tag: the text of a code span `a` followed by a backtick is written with a backslash before that backtick, and a mention `@a` followed by an underscore as `@a\_`. A text character behind a mention or a tag that would make its sigil start no form (C2-I-092) is such a character too: a tag `#a` followed by the text `-é` is written `#a\-é`. Seven: where the escape of a sigil opener would change the direction of a smart quote of the tree before it, the backslash goes before the bracket of that opener instead: a right single quote before the text `:n[]` is written with the backslash before `[`, not before the colon; where the opener is a run without a bracket, as a comparison sign, its second character takes the backslash, `!\=`. Eight: where the opener a round would escape is a text `^[` whose span is what makes a caret pair of the tree ordinary (C2-I-089), the bare `]` that closed the note early gets the backslash, not the opener: the text `^[ ]} ` before a collapsed reference with the text `^[b]]` is written `^[ \]} [^[b]\]][]`. Nine: where a braced opener reads as the key of a valid attribute block, the first character of its content that makes the block valid gets the backslash: an underline of the text `=.` is written `{_\=._}`. For each missing node or overlapping stretch, use the first applicable case in this order; case six wins only when cases one through five do not apply. If distinct repairs affect distinct stretches, place all their backslashes in the same candidate. Case seven also applies where a proposed bulk escape would change a preceding tree smart quote that the bare parse still holds correctly. A case that moves the escape of a reported opener, as cases seven and eight can, keeps its stated position; another case backslash does not cancel a kind from the same bare parse. The writer does not test the cases one at a time, restart the procedure at a missing node, or remove a placed backslash after verification. The complete candidate and the reported-openers-only fallback are checked as C2-W-088 says. A form with these backslashes is canonical when that check succeeds, and C2-W-088 does not call them defects.

**C2-W-092** A paragraph line is tested for reading as a block opener or as an interrupter. The cases:

- one to six `=` or `#` and a space at the start of a paragraph (C2-B-151, C2-B-152);
- a caret and a space on a line directly below a block that takes a caption, below an image paragraph, and directly after a line of an open quote when the line does not carry the quote's mark (C2-B-017, C2-B-018, C2-B-146); on any other paragraph line, as after a blank line or on a line that carries the quote's mark, a caret and a space stay text that `unattached-caption` reports, and C2-W-146 escapes the caret (C2-B-149);
- a pipe at the start of a line that also ends with a pipe (C2-B-166), and a `+` at the start of such a line below a table row (C2-B-175);
- a fence run: three or more backticks, colons or percent signs (C2-B-014);
- a list marker with content, at the start of a paragraph and on every line inside an item, a description or a footnote body (C2-B-015);
- a description mark or a term mark, at the start of a paragraph and on every line inside a description list (C2-B-016);
- a definition shape at column 0 (C2-B-081);
- a quote mark and a space at the start of a paragraph (C2-B-031);
- a run of three or more stars alone on any line of a paragraph (C2-B-159, C2-B-200);
- a brace block with content alone on a line, which would be an attribute line (C2-B-090, C2-B-193);
- `{{` and `}}` around a whole line (C2-B-156);
- `::`, a name and a bracketed label that fill the first line of a paragraph, which would be a leaf extension line (C2-B-238);
- `---` on line 1 of the document (C2-B-161), and a typed `---` opener after a blank line or pending top-level attribute lines (C2-B-232, C2-B-233);
- `%%` at the start of a line or after whitespace (C2-B-133).

**C2-W-093** A delimiter is tested for pairing: a `/` or `*` that would open or close emphasis or strong, and a delimiter inside a braced span that would close a span opened outside it.

**C2-W-094** A bracket is tested for forming a construct: a pair followed by a link tail, by `[label]` or `[]`, or by a brace block; `![`; `^[`; `[^`; and a bracket pair whose label would resolve as a reference.

**C2-W-095** A sigil is tested for forming: `@` and `#` before a name after a boundary (C2-I-090), `:name:`, `:name[`, `<` before a URL, an email address or `/#`, a backtick run, `$` before a backtick run, and the runs that smart typography replaces where the tree holds text and not a smart-punctuation node.

**C2-W-096** An opening brace is tested for forming an attribute block, a braced comment, an editorial comment or a braced opener (C2-I-043).

**C2-W-097** A backslash in text is written as two when the next character is ASCII punctuation or a space, or when it ends the line (C2-I-010 to C2-I-012). In the alt text of an image a backslash is written as two when the next character is ASCII punctuation or when it ends the alt text, and a bracket that has no partner in the alt text takes a backslash (C2-I-074). At the start of each later line of alt text, a list marker with content takes the escape of a text list marker: the bullet or bare dot takes a backslash before it, and an ordered marker takes one before its delimiter, as `- a` becomes `\- a` and `1. a` becomes `1\. a`. A later line of alt text that would open a table row, a thematic break or a fence takes a backslash before its first punctuation character (C2-W-090, C2-W-092). Include the closing bracket, target and following inline content when testing the last line, so a final `| q |` or `***` stays bare when the image ends the paragraph. A `[` directly followed by `^` opens a footnote label (C2-I-087) and would end the image text early, so the writer escapes the `]` directly after `[^`, and where a later `]` of the alt text has no partner it escapes the `]` that closes the `[^` pair instead, so that the `[` takes the later one: `[^]]` is written `![[^\]]]()` and `[^}]{#]` is written `![[^}\]\{#]]()`. A code span and a braced comment in the alt text are read raw: their brackets take part in no pairing, and the opening run of one that has no closer in the alt text takes a backslash.

**C2-W-098** In a table cell every pipe is written with a backslash, in text, a destination, a title, a label and a quoted attribute value alike, except a pipe between a backtick run and its closing run, as in a code span, which needs none (C2-B-169, C2-B-224). A value of a row attribute that holds a pipe is written in quotes (C2-W-050) with the pipe bare, since a pipe in a quoted value there does not close the row (C2-B-166).

Example 15 (unverified)

Input:

```carve
|{title="a\|b"} x |
```

Written:

```carve
|{title="a\|b"} x |
```

**C2-W-152** A text run that would open a later typed metadata block is repaired under C2-W-088 and C2-W-092. For a literal `---yaml` in that position the canonical repaired spelling is `-\--yaml`, as C2-W-091 keeps the repair after reparsing.

**C2-W-154** A top-level paragraph whose first line would read as a typed opener, as an em dash node with the source `---` followed by a format name does, cannot be kept by an escape, since a backslash would turn the dash into text (C2-W-152). Its first line is written indented by one space, which C2-B-232 leaves as text: the paragraph `---yaml`, `k: v`, `---` after a paragraph `a` is written `a`, a blank line, ` ---yaml`, `k: v`, `---`. After a list, a paragraph with an attribute line keeps that spelling, since the attribute line closes the list. Without one, the indented line below a blank line would be a block of the last item, so the spelling depends on the block the list ends on. Where that block takes no lazy line, as a closed code block, a closed div, a table or a heading, the paragraph is written on the line directly after the list, at column 0 and with no blank line: the opener closes the list and stays text (C2-B-026, C2-B-232). Where it takes a lazy line, as an open paragraph or a quote does, the opener without a blank line is a lazy line of that block (C2-B-232, C2-B-024), so a list is then written under C2-W-155. A footnote or a description follows the same rules as a list, with the block it ends on deciding the spelling. A description list that ends in a block that takes a lazy line is written under C2-W-155; a footnote that ends in one has no spelling there.


A term at the end of a description list takes no lazy line (C2-B-069, C2-B-234). The following typed-opener paragraph therefore uses the direct spelling (C2-W-154).

Example 52 (generated)

Input:

```carve
:: t
---l
```

Written:

```carve
:: t
---l
```

**C2-W-155** Where such a paragraph follows a list whose last block takes a lazy line, every line of the list is written indented by one space, and the paragraph follows it below a blank line with its first line indented by one space, which leaves it outside the item: the list `- b` and the paragraph `---yaml`, `k: v`, `---` are written ` - b`, a blank line, ` ---yaml`, `k: v`, `---`. A description list whose last block takes a lazy line is written the same way: the description list `:: t`, `: d` and that paragraph are written ` :: t`, ` : d`, a blank line, ` ---yaml`, `k: v`, `---`. That spelling holds while the indented list stays top-level. Where the block directly above it is a list, a description list or a footnote, the indented list stands past that container's marker column and, below the blank line, belongs to it, and the paragraph with it (C2-B-025, C2-B-026). A line comment between them changes nothing, since a comment-only line closes no container (C2-B-137). The container is closed only by a comment block between them, whose opener at column 0 it does not own (C2-B-014, C2-B-026), by a region marker line, which is no comment-only line and closes every container that does not own it (C2-B-137, C2-W-034), or by the line comment of C2-W-123, which ends it with its open fence. The writer then takes the smallest departure that keeps the tree (C2-W-005), in this order. Where the written list starts with an attribute line, that line stands at column 0: it closes the container above (C2-B-097) and still applies to the list (C2-B-091), and the other lines stay indented. Otherwise, where the block above is a list or a description list, that block is written indented by one space as well, and the same test applies to it and the block directly above it. Otherwise, as below a footnote, which has no indented spelling, the paragraph has no spelling there, and the writer reports `structure-unspellable` at its path (C2-W-117). The writer adds no attribute the tree lacks. After the footnote `[^n]: x`, the list `- b` with the class `c` and that paragraph are written `{.c}`, ` - b`, a blank line, ` ---yaml`, `k: v`, `---`, while the same list without the class has no spelling. After the description list `:: t`, `: d`, the list `- b` and that paragraph are written ` :: t`, ` : d`, a blank line, ` - b`, a blank line, ` ---yaml`, `k: v`, `---`. A line comment other than a region marker that stands between the blocks, or between a list and the paragraph, and that C2-W-122 does not spell is written at column 0 (C2-W-059), and the writer reports `structure-unspellable` at its path. Its loss changes the spelling of no other block, so the blocks around it are written as without it: after the list `- a`, the line comment `c`, the list `* b` and that paragraph are written ` - a`, a blank line, `%% c`, a blank line, ` * b`, a blank line, ` ---yaml`, `k: v`, `---`, and only the comment is reported. With the class `c` on the list `* b`, the attribute line stands above the comment (C2-W-122) and nothing is lost: `- a`, a blank line, `{.c}`, `%% c`, ` * b`, a blank line, ` ---yaml`, `k: v`, `---`.

**C2-W-099** A text line that holds only underscores, or one hyphen, is written as it is and needs no escape: it is not a thematic break (C2-B-159). A text run of two or more hyphens that would read as dashes is written with every second hyphen escaped, starting with the second, on any line, as in `-\-` and `-\--` (C2-I-111, C2-W-095): that leaves no two bare hyphens side by side and adds no escape that is not needed (C2-W-088). The escape also keeps three hyphens on line 1 from opening frontmatter (C2-B-161). Where the first block of the document would read as another tree on line 1 and reads as itself below a blank line, as a paragraph that holds only an em dash node with the source `---` does (C2-B-161), the output starts with one blank line. Formatting that output again gives the same bytes.

Example 1 (generated)

Input:

```carve
A line.

\# not a heading

\- not a list
```

Written:

```carve
A line.

\# not a heading

\- not a list
```

**C2-W-146** Canonical output passes the lint rules that report a pair of bare marks that stays text. After the test of C2-W-088, the text the procedure writes is tested with the rules `deprecated-bare-underline`, `deprecated-bare-strike`, `deprecated-bare-highlight`, `markdown-strikethrough-double-tilde`, `markdown-strong-double-star`, as lint runs them on the written source (C2-W-107). Where one of them reports a pair whose opening run is text the procedure wrote, each mark of that opening run takes a backslash, and both tests run again. Canonical output also passes `unattached-caption`, which reports a caret line that stays text. The written text is tested with it in the same test: where `unattached-caption` reports a line whose caret is text the procedure wrote, the caret takes a backslash, and both tests run again. The same test includes `bare-html-tag`, `unclosed-inline-emphasis`, `emphasis-marker-before-attributes` (case 1), `block-marker-as-text` and `table-shaped-paragraph`. Where one of these five rules reports a shape whose first mark is text the procedure wrote, that mark takes a backslash at the position of C2-W-090, and both tests run again. Case 2 of `emphasis-marker-before-attributes` reports a closer that forms a span and takes no backslash here. Where the backslashes of a round keep the tree from reading back, the round is taken back and the text keeps its form before it. Where the authored-block fallback of C2-W-088 restores a block, its bytes, also in a caption and in a line of a line block, are not text the procedure wrote: they take no backslash here, for any of these rules, and lint still reports the mark. So `^ \---->` and the caption line `| \---->` stay as authored. The test holds for `fmt` as for `write`, and it reads neither the option `rules` nor a control comment, so lint still changes no output of `fmt` (C2-W-108). The text `~s~` is written `\~s~`, `_u_` is written `\_u_`, `=x=` is written `\=x=`, `~~s~~` is written `\~\~s~~` and `**b**` is written `\*\*b**`. A paragraph `^ second` below a table, its caption and a blank line is written `\^ second`, and the quote paragraph line `^ cap` is written `> \^ cap` (C2-B-149). The literal text `<u>`, `*2024`, `~{v}` and `{v}%%` is written `\<u>`, `\*2024`, `\~{v}` and `\{v}%%`, respectively. A list item whose paragraph is the text `|..%%` is written `- \|..%%`. A form with these backslashes is the canonical one, and C2-W-088 does not call them defects.

## `carve fmt`

**C2-W-100** `carve fmt` writes the canonical form of each file, and with `--normalize` the normalized one (C2-W-127). With `--check` it changes nothing and exits with status 1 when a file would change and 0 when none would. For each file that would change, in the order of the files, it writes three lines on standard output, the product of the command (C2-T-014): the path, a colon and the number of the first line that differs, as `a.crv:2`; then `- ` and that line of the file; then `+ ` and the line `fmt` writes there. Where one side has no such line, its line is the prefix alone, `-` or `+`. Lines are compared with their line endings, so a file that differs only in a line ending, a CRLF or a missing final line feed, names the first line whose ending differs, and both of its lines are written without their endings: `a` with no final line feed gives `a.crv:1`, `- a` and `+ a`. With `--diff` it prints a unified diff under the same exit codes. The path of standard input is `<stdin>`.

**C2-W-101** A command line fails with status 2 for an unknown option or a bad option value, for an input file that is missing or unreadable, for AST JSON that is not valid, and for an HTML input the importer refuses (C2-M-006). The first line on stderr starts with `carve[CATEGORY]:`, where CATEGORY is `usage`, `input-unreadable`, `ast-json-invalid` or `import-input-invalid` for these failures; the table of C2-T-040 holds every category with its status.

**C2-W-102** The writer is also reachable from AST JSON with no source and no sidecar. It then writes the defaults of C2-W-083.

Example 2 (generated)

Input:

`````carve
````js
a
```
b
````
`````

Written:

`````carve
````js
a
```
b
````
`````

Example 3 (generated)

Input:

```carve
1. a
1. b
1. c





1. d
```

Written:

```carve
1. a
2. b
3. c



1. d
```

Example 4 (generated)

Input:

```carve
[a](/u 'T') and [x]{kbd=""}

- [X] done
- [ ] open
   continued
```

Written:

```carve
[a](/u "T") and [x]{kbd}

- [x] done
- [ ] open
  continued
```

In 0.1 the parts of an attribute block kept their written order. The next example shows the 0.2 order and the merge.

Example 5 (unverified)

Input:

```carve
{.a}{k=v}{#b}
# Title

- one

  two
- three
```

Written:

```carve
{#b .a k=v}
= Title

- one

  two
- three
```

Example 6 (unverified)

Input:

````carve
- ```js
  x
  ```

- * inner
````

Written:

````carve
- ```js
  x
  ```

- * inner
````

## Diagnostics and lint

**C2-W-103** A parse, a render, a write and a lint run report into one diagnostics record (C2-A-172). Every entry has a code, a severity, a position, a message and a channel (C2-A-173). The position is a byte range in the source, a path into the tree, or both: a finding of the writer on a supplied tree has the path alone.

**C2-W-158** The writer lists its entries on a supplied tree in document order of their paths, as C2-L-011 orders the entries of the sidecar: each index compares as a number, and at one node its own fields come before the nodes in its slots. A clause case with several such entries compares them position by position. For a `table_body` that carries `attrs` and holds a cell that source cannot spell, `field-unspellable` at `/children/0/children/1/attrs` comes before `structure-unspellable` at `/children/0/children/1/children/1/children/1`.

**C2-W-104** The channel is `parse`, `render-loss`, `lint` or `import-assessment`. A code belongs to one channel. The writer's codes `structure-unspellable`, `field-unspellable`, `image-alt-unknown` and `image-src-unknown` are in the render-loss channel, and so are the codes of the HTML importer (C2-M-080). An `import-assessment` entry records how an importer read one construct of its input, such as a Markdown table carried over unchanged. It reports no loss: `strictLosses`, `allowLosses` and `maxLosses` do not count it, it fails no import, and a loss report (C2-T-028) does not list it. Its `foreignType` names the construct, and it may carry further fields of its engine. Its codes are engine codes outside the catalog (C2-W-106), and a consumer that switches on them keeps a default branch.

**C2-W-105** The severity is one of `hint`, `warning`, `error` and `info`, in lower case. `info` is the severity of an `import-assessment` entry that found nothing to act on, and no other channel uses it; no catalog row has it. The 0.1 engine source writes the first with a capital, `Hint`. The default is `warning`: a rule has that severity unless the catalog names another.

**C2-W-106** Every code is an entry of one catalog, `data/lint-rules.json`. This covers the specified parse, HTML render, write, import and lint operations, and the `migrateTree` diagnostic record (C2-A-180). The directory migration report of C2-T-003 is outside the shared diagnostic record: its file and link fixup codes, including `link-fragment-case-rewritten`, belong to that report's own schema, not to this catalog. Export-only loss codes of the renderers of C2-T-003 are engine codes outside the catalog too, and so are the codes of the `import-assessment` channel (C2-W-104). A catalog code is a contract: it is not renamed and not reused. A single plain message applies to every finding of its code. A row may express that same message as one variant whose `when` is `every finding of this code`; it applies to every finding. When a row has several messages, every variant states a `when` condition, and at least one condition must match every finding; if conditions overlap, the first matching variant in `messages` applies. The `reports` text of a row states what the code reports and the clauses it rests on; for a rule kept from 0.1 it is the trigger of the 0.1 engine with the row's `change`, stated on the 0.2 tokens and tree. A message is the reference wording of C2-T-020: an engine may word it differently, and a conformance case compares only the variant its `when` condition selects (`messageWhen`).

**C2-W-107** Lint is computed by a lint call from the parsed document: its tokens, tree and source ranges assigned by the parse. A render call does not run lint or return lint-channel entries; `unresolved-reference-link` belongs to a lint call, even when C2-H-085 writes the same unresolved reference as text. A source shape counts only where the parse reads it as the construct a catalog row names. A mark that C2-I-010 reads as an escaped character is not the start or end of a source shape that any catalog row reports. Where a rule reports a shape because it stays text, the shape counts only where the parse reads it as text of a paragraph, heading, cell, term, caption or line of a line block. Lint does not search the body of a comment block, a line or braced comment, a code span or block, raw content, an attribute key or value, a link destination or title, frontmatter, math content, or the marks of a braced opener or closer that formed or that C2-I-060 leaves as text, unless the row expressly names that place. The `reports` text cannot extend a trigger beyond a clause it cites: where they give different results for an input, the clause decides and the row must agree.

**C2-W-153** A cross-reference to an id carried by frontmatter reports `frontmatter-crossref` with severity error, at that reference. It renders as literal text because the id creates no HTML target (C2-A-218, C2-H-070); `broken-crossref` does not also report it.

**C2-W-108** Lint never changes the tree and never changes the output of `fmt`.

**C2-W-109** The option `rules` turns single rules on and off, and `platforms` selects the platform rules. A rule can be suppressed in the source by the control comments of 0.1 (C2-B-215, C2-B-216). A rule that is off by default is turned on by its id. The style profile is a rules map enabling `block-opener-overindented`, `fence-closer-indented`, `figure-group-single-panel`, `heading-marker-mixed`, `list-item-block-overindented`, `plus-attach`, `slash-emphasis-across-lines`, `table-column-arity`. The reserved `references-placement-in-container` is off and has no core trigger. There is no named group of rules, except the migration notices that the option `upgrade` turns on (C2-W-156).

**C2-W-110** A rule whose id starts with `deprecated-` reports a spelling that 0.2 removed and that now reads as something else. These rules are migration notices of C2-W-156 through 0.2.x. `deprecated-indented-line-under-heading` reports no removed spelling: it is a migration notice of C2-W-156 and keeps its id. `continuation-reading-changed` reports no removed spelling either: it is the migration notice of C2-W-156 for a line that a definition, a term or a caption reads otherwise than 0.1 did (C2-B-083, C2-B-084, C2-B-234).

`_a_` was underline in 0.1 and is a deprecated spelling in 0.2; a document that declares Carve 0.1 reports it. Djot reads it as emphasis, which `djot-emphasis-underscore` reports only where `rules` turns it on (C2-W-110, C2-W-156).

Example 24 (unverified)

Input:

```carve
---
carve: 0.1
---
_a_
```

Reported: `deprecated-bare-underline`.

An indented title below a link definition is its tail in 0.2 and was a paragraph in 0.1, so a document that declares Carve 0.1 reports the line (C2-W-110, C2-W-156).

Example 47 (unverified)

Input:

```carve
---
carve: 0.1
---
[a]: /url
  "Title"

See [a].
```

Reported: `continuation-reading-changed`.


**C2-W-111** Each `deprecated-` rule states its trigger on the 0.2 tokens and tree. The 0.2 engine holds no 0.1 parsing code for them.

**C2-W-156** A rule whose row in `data/lint-rules.json` has the default `upgrade` is a migration notice: it reports text that is valid 0.2 only because 0.1 read the same text otherwise, or a spelling that 0.2 removed. A valid 0.2 document lints clean of them with the default options. Such a rule is off by default. It is on when the document declares a Carve version below 0.2, or when the lint option `upgrade` is true. A document declares its version with the key `carve` or `carve-version` of its line-1 frontmatter (C2-B-231); the version is below 0.2 when it is dot-separated decimal digits whose first part is 0 and whose second part, 0 when missing, is 0 or 1, so `0.1` and `0.1.13`. The option `rules` turns such a rule on or off by its id, and its setting wins over the declaration and over `upgrade`. `lint --fix` and the command `fix` keep this gate: a migration notice that has a fix rewrites only what it reports (C2-T-049). The migration notices are the `deprecated-` rules (C2-W-110), `comment-fence-closer-with-text`, `sigil-after-letter`, `blank-reference-label`, `tight-list-item-with-blank-line`, `thematic-break-spelling`, `continuation-reading-changed` and `code-span-padding-kept`. A rule that reports a likely mistake or an ambiguity in the 0.2 document itself is no migration notice and keeps its default, even where Markdown or 0.1 read the text otherwise: `setext-heading-underline`, `frontmatter-shaped-thematic-break` and the `markdown-` rules are such rules. The `djot-` rules report text that Djot reads otherwise and have the default `off`: only `rules` turns them on, by id, never the declaration or `upgrade`, so `fix` does not rewrite 0.1 text by its Djot reading (`a_b_c` held an underline in 0.1).

### Rules kept from 0.1

The ids and the messages are copied from the 0.1 reference engine (`src/lint.ts`, `src/djot-migrate.ts`, `src/extension/accessibility.ts`). `${...}` stands for a value the engine fills in. A rule with several messages lists all of them; a message object gives its `when` condition and `text`, and the condition selects the variant for a reported input. A message of a platform rule is put together from parts. The severity of a rule is `warning` (C2-W-105) unless the table "Severities other than warning" names it. A message that names a 0.1 form, such as a leading `#` or a bare delimiter, gets its 0.2 text with the catalog data file.

| Rule | Messages in the source | In 0.2 |
|---|---|---|
| `bare-html-tag` | `This bare HTML tag is escaped as text; use a raw HTML block if markup is intended.` | unchanged |
| `bidi-control-in-source` | `Bidi override/isolate control U+${code} is preserved by canonical Carve but not written to the text and code of presentation output; remove it unless intentional.` | narrowed to text and code (C2-H-172) |
| `block-marker-as-text` | `This line begins like ${what} but parsed as plain text - the block did not open. Check this line's syntax and any unterminated fence above it.` | also a brace line that is not a valid one-line attribute line |
| `block-opener-overindented` | `This ${kind} is indented ${past} ${columns} past the content column of ${owner}, and it still opens a ${kind}, measured from its own line. Remove the indentation to make the structure explicit, or escape the opener to keep the line as text.` `${columns}` is `column` when `${past}` is 1 and `columns` otherwise. | unchanged |
| `blockquote-marker-without-space` | `A blockquote marker must be either bare ">" or followed by a space. This line renders as literal text; write "> ${text}" to quote it.` | unchanged |
| `braced-comment-in-a-template-source` | `This braced comment is a template tag. Liquid, Nunjucks, or Twig source may have reached Carve as text; the tag is parsed as an invisible comment.` | unchanged |
| `broken-crossref` | `Cross-reference </#${target}> matches no id; ${caseOnlyPhrase}, and cross-references are case-sensitive, so it renders as the literal text "</#${target}>".`<br>`Cross-reference </#${target}> names the id "${id}", which is on a ${kind}; a cross-reference reaches only headings and numbered captions, so it renders as the literal text "</#${target}>". Link to it with [text](#${id}).`<br>`Cross-reference </#${target}> has no matching heading id; it renders as the literal text "</#${target}>".` `${caseOnlyPhrase}` is "the ${noun} ${id} differs only in case" or its plural. | unchanged |
| `broken-fragment-link` | `Link to "${href}" matches no id; the id "${caseOnly}" differs only in case, and fragment links are case-sensitive, so the link goes nowhere.`<br>`Link to "${href}" matches no id in this document, so the link goes nowhere.` | unchanged |
| `caption-looking-paragraph` | `This caption-looking paragraph sits next to a table or image; use a ^ caption line.` | only a space or a tab counts as a gap; the 0.1 engines did not agree on other whitespace |
| `carve-version-unsupported` | `document declares Carve ${version}; this engine implements ${SPEC_VERSION}, so constructs added after that version will not render as intended`<br>`document declares an unrecognized Carve version "${version}"; this engine implements ${SPEC_VERSION}` A quote or a backslash in `${version}` of the second message is escaped as in a JSON string. | unchanged: it reads the line-1 frontmatter key `carve-version` of 0.1 and the key `carve`; later blocks never supply either key (C2-B-231) |
| `colon-fence-length-mismatch` | `Bare ${authoredWidth}-colon fence does not close the innermost ${expectedWidth}-colon ${kind} opened at ${line}:${column}; it opens an anonymous div.`<br>`Bare ${authoredWidth}-colon fence does not close the innermost ${expectedWidth}-colon ${kind} opened at ${line}:${column}; it closes an enclosing container and every container inside it.`<br>`Bare ${authoredWidth}-colon fence has a different width from the innermost ${expectedWidth}-colon ${kind} opened at ${line}:${column}; it closes the container.` | new message text: the run closes the innermost open div it is long enough for and every div inside that one, and opens an anonymous div only when it is long enough for none (C2-B-125) |
| `comment-shaped-emphasis` | `This emphasis looks like a C comment; use Carve comment syntax if you meant a comment.` | The message says `This span`. Require a literal star at both inner edges of an emphasis span. In bare emphasis, the first direct child must be text starting with `*` and the last must be text ending with `*`. This includes `/* foo */` and excludes nested strong in `/*both*/` and the mirror form `*/both/*`. |
| `consumed-key-near-miss` | `"${word}" is not a consumed key here; did you mean {${key}}?` | `loose` leaves the list of consumed keys |
| `definition-term-block-folded` | `This block opener is indented under a definition term, which has no content column, so it folds into the term as text (a fence line or a table row does not fold: it closes the description list). Dedent it to the container's content column to open the block, or put it in the term's ": " description.` | a block opener under a term is term text (C2-B-075) |
| `delimited-table-malformed` | `This marked CSV/TSV fence has malformed quoting, so it remains a code block.` | severity error; new message text: the block stays a table (C2-B-181) |
| `delimited-table-wide-row` | `A CSV/TSV record has more fields than the first record; the table keeps the extra columns.` | unchanged |
| `deprecated-cell-alignment` | `The table cell alignment prefix "${prefix}" is the deprecated 0.1.13 spelling, removed in 0.2.0. Alignment symbols now lead the cell's attribute block: write "${braced}". In 0.2 the old prefix is cell text, so the formatter leaves it; the upgrade tool rewrites it.` | the glued alignment marker is cut; a migration notice (C2-W-156) |
| `description-separator-below-content-column` | `This ${name} starts at column ${column}, below the column ${host.column} of the definition list above, so it adds no entry to that list. Indent it to column ${host.column} to continue the list.` | unchanged |
| `duplicate-footnote-definition` | `Duplicate footnote definition [^${label}] is ignored; the first definition for a label wins.` | unchanged |
| `duplicate-id` | `Duplicate id "${explicit}": the repeated HTML id is invalid, and cross-references to it resolve to the first occurrence.`<br>`Heading slug "${base}" collides with another heading or an explicit id; its auto id becomes "${id}", and ambiguous references to "${base}" resolve to the first occurrence.` | renamed from `duplicate-heading-id`; covers a duplicate authored id on every node (C2-A-039) |
| `duplicate-reference-url` | `This reference definition repeats an earlier URL.` | unchanged |
| `emphasis-as-heading` | `This emphasized paragraph looks like a heading.` | unchanged |
| `emphasis-marker-before-attributes` | `This ${ch} closes no span, so it and the attribute block after it stay text. Brace the span you mean ({${ch}text${ch}}{…}) to attach the block, or escape the ${ch} to keep both as text.`<br>`This ${marker} closes the ${name} span that opens at line ${line}, column ${column}, so the attribute block after it attaches to that whole span, which also holds a literal ${marker}. Brace the span you mean ({${marker}text${marker}}{…}) or escape the inner ${marker} to make the pairing explicit.` | unchanged |
| `empty-include-path` | `This "${text}" looks like an include directive with no path, so it renders as literal text. Add a path (for example {{ chapter.crv }}) or remove the braces.` | unchanged |
| `empty-link-destination` | `This link has an empty destination.` | unchanged |
| `empty-reference-definition` | `This line is a label and a colon with nothing after it, so it is text and defines nothing. Add a destination, or remove the line.` | re-scoped: a line of the shape `[label]:` with nothing after it, which is text in 0.2 (C2-B-083); new message text |
| `fence-opener-fallback` | `A raw fence opener takes no attributes, so "${attributes}" after its format is not attached. The block opens without them. Put "${attributes}" on its own line directly above "${opener}".` | The valid glued attribute block is not attached (C2-B-105). | severity error for a valid attribute block glued to a raw fence format; on any other opener the block is applied or starts further words (C2-B-254) |
| `fence-title-syntax` | `These words are not part of the anonymous div opener; it opens without them. Remove the words or use a named div.`<br>`These words follow a valid title and are not part of the code fence opener. Remove them or put them in the block body.`<br>`The title after "${type}" uses typographic quotes. Check whether a smart quote filter changed the source; a fence title needs straight double quotes: ${fence} ${type} "${title}"${label}.`<br>`Text after "${type}" must be a quoted title, a [label] or attributes that end the line; it is not read as a title. Write ${fence} ${type} "${title}"${label}.`<br>`These further words are not read as a title, label or attributes. The block opens without them. Use "${correctedOpener}" for the same block with only valid opener parts; put attributes on their own line above it.`<br>`The whitespace in this fence opener is invalid: at most one space follows the fence, and info-string parts use spaces, never tabs. The block opens with no language; write "${respaced}".`<br>`The tab does not separate valid info-string parts; the block keeps its language, but does not keep the later title or label. Use "${respaced}" with spaces between parts.` | Conditions select the first matching variant (C2-W-106). |
| `figure-group-empty` | `This "::: figure" group holds no captionable panel; the panels wrapper renders around the preserved content only.` | unchanged |
| `figure-group-nested` | `A "::: figure" inside a composite figure does not nest; it renders as a generic container. Move it out of the enclosing group.` | unchanged |
| `figure-group-opener-metadata` | `A "::: figure" opener carrying a quoted title or [label] is not a figure group; it is a plain container with the class "figure" (C2-B-127). Drop the title or label to open a figure group, and use a caption line below it.` | new message text |
| `figure-group-panel-number` | `A "#" placeholder in a panel caption stays literal: panels are not numbering units, the group caption carries the number (and panel ids resolve with its letter).` | unchanged |
| `figure-group-single-panel` | `This "::: figure" group holds a single panel; a plain captioned figure renders the same content without the group wrapper.` | unchanged |
| `footnote-labels-differ-only-in-whitespace` | `Footnote definition [^${label}] normalizes to the same key as [^${twin}]; the first definition wins. Normalized key: "${key}".` A quote or a backslash in `${key}` is escaped as in a JSON string. | unchanged |
| `footnotes-placement-in-container` | `This "::: footnotes" marker is inside a container, where it does not place: it renders as a plain typed div and the endnotes section goes where it would without the marker. Move the marker to document level, or delete it to accept the default position.` | unchanged |
| `github-alert-marker` | `This github alert marker stays literal in a Carve quote; use an admonition fence.` | unchanged |
| `glob-shaped-strong` | `This strong span looks like a file glob; escape the asterisk if you meant a glob.` | unchanged |
| `heading-closing-hashes` | `The closing "${run}" run is heading text in Carve, not a closing marker. Delete it.` | unchanged |
| `heading-level-skip` | `This heading skips from level ${previous} to ${level}; use the next heading level for a continuous outline.` | unchanged |
| `heading-trailing-attribute` | `Trailing "${block}" on a heading is literal text in Carve, not an attribute block. Move it to a "${block}" line directly above the heading.` | unchanged |
| `html-comment-renders-as-text` | `This HTML comment renders as visible text. Use %% for one line or %%% for a comment block.` | unchanged |
| `indented-code-block` | ```` Four-space indentation does not make a code block in Carve; this renders as a paragraph. Use a ``` fence. ```` | unchanged |
| `link-gap-before-destination` | `The gap after this link label keeps the link as text; write ]( with no space.` | unchanged |
| `list-item-block-overindented` | `This block opener is past the list item's canonical content column ${contentColumn}; it now parses structurally and the formatter will canonicalize it. Dedent it to column ${contentColumn} for an explicit structural spelling, or escape the opener to preserve the literal meaning used by older readers.` With an attributed item the message starts "This line uses the attributed item's former full-prefix column." | unchanged |
| `list-marker-below-content-column` | `This list marker starts at column ${column}, between the columns of two open lists, so it is read at the column of the deeper list. Start it at column ${contentColumn} to make that explicit, or at column ${baseColumn} to put it in the outer list.` | new message: the marker is read at the column of the deeper list (C2-B-055) |
| `list-marker-without-blank-line` | `This list marker is part of the preceding paragraph; add a blank line before the list.` | also a list marker directly after term or description text (C2-B-022), with a second message |
| `markdown-definition-paragraph` | `This markdown definition remains paragraph text; use a :: term line before the definition.` | unchanged |
| `non-descriptive-link-text` | `Use descriptive link text or a specific aria-label.` | unchanged |
| `platform-issue-reference` | `${host} re-linkifies a hash-number in published output, so "${text}" becomes a link that notifies or references something unrelated; move the example into a fenced code block, or rewrite it as "item 1" / "point 1".` | unchanged |
| `platform-mention-token` | `${host} re-linkifies an at-prefixed word in published output, so "${text}" becomes a link that notifies or references something unrelated; move the example into a fenced code block, or strip the sigil and rephrase.` | unchanged |
| `quote-fence-ends-the-quote-above` | `A "::: >" opener ENDS that quote and opens a sibling one; the two render as adjacent blockquotes, not one nested in the other. Write "> ::: >" to nest it, or leave a blank line to make two quotes deliberate.` | the 0.2 message omits the unsupported column claim |
| `references-placement-in-container` | `This "::: references" marker is inside a container and does not place the reference list. Move it to document level, or remove it if no placement is needed.` | unchanged |
| `region-marker-renders-as-text` | `This line renders as text and is not a region marker for a Carve include. Use "%% #region name".` | unchanged |
| `semantic-attribute-outside-span` | `"${name}" is a semantic span attribute (PART 9 §10) and only applies to an ordinary [content]{attrs} span; on ${type} it stays a raw attribute and is subject to HTML attribute filtering.` | unchanged: it fires for each of the keys `abbr`, `time` and `kbd` (C2-H-075) on a node that is not a span |
| `semantic-attribute-value-ignored` | `Value on the semantic attribute "${name}" is discarded: it selects the <${name}> element and reaches no output. Only abbr and time carry a value (as title or datetime).` | new message text: `dfn` is no semantic key (C2-H-075) |
| `setext-heading-underline` | ``Carve has no underline heading: this run of hyphens is text. Write the heading with a leading `=`.`` | new message: a hyphen run under text is text |
| `table-column-arity` | `${key} supplies ${count} column entries for a ${widest}-column table; the unset tail is valid but may be accidental.` | unchanged |
| `table-column-overlap` | `Column ${n} supplies the same alignment axis both in the table and in a table attribute; the in-table marker wins.` | unchanged |
| `table-marker-run-padding` | `"${spelling}" attaches the cell attribute block, but the following "${marker}" is text and does not align the cell. Write "${correctedPrefix}" with the marker inside the first brace block to align it, or "${block} ${marker}" to keep the mark as text.` | unchanged |
| `table-row-cell-count` | `This table row has ${cells} cells; the header has ${width}. Add or remove a cell to match the table.` | unchanged |
| `table-shaped-paragraph` | `This table-shaped line lacks a closing pipe and stays as ${owner} text. If a table row was intended, write a complete row where a table can start.` | stays: a line that starts with a pipe and does not end with one is text (C2-B-168) |
| `table-span-marker-blocked` | `The "<" span marker cannot extend a cell. There is no cell to its left in its row. It is a cell that holds "<" as text; escape it as "\<" to say so, or remove it.`<br>`The "<" span marker cannot extend a cell. The cell to its left is covered by a row span from above. It is a cell that holds "<" as text; escape it as "\<" to say so, or remove it.`<br>`The "^" span marker cannot extend a cell. It stands in the first row of its group: head, body or foot. It is a cell that holds "^" as text; escape it as "\^" to say so, or remove it.`<br>`The "^" span marker cannot extend a cell. The cell above it spans more than one column. It is a cell that holds "^" as text; escape it as "\^" to say so, or remove it.` | a mark that joins nothing is now the text of its cell, also at a group boundary: head, body or foot (C2-B-173, C2-B-174) |
| `table-width-total` | `The specified table column widths total more than 100%.` | unchanged |
| `thematic-break-spelling` | `This line of "${raw}" is text in Carve 0.2. Write "***" for a thematic break.` | new trigger: a run of hyphens or underscores alone on a line, which is text in 0.2; migration notice (C2-W-156) |
| `unattached-block-attribute` | `This attribute line reaches no block: a blank line or the end of its container follows, so the line is text (C2-B-192). Move it directly above the block it describes, or delete it.` | new message text; also an attribute line separated from its block by a blank line |
| `unclosed-code-fence` | `The ${marker} fence opened here has no closing fence; ${ending}. Add a closing ${marker} where the code should stop.` `${ending}` is "it runs to the end of the document", "a continuation marker on line ${line} ends it" or "it ends at the end of its container on line ${line}". | severity error; the block ends with its container (C2-B-111) or at a plus (C2-B-256) |
| `unclosed-comment-fence` | `The ${opener} comment fence opened here has no closing fence and hides everything to the end of its container (or: the document). Add a closing ${opener} where the comment should stop.` or, where a plus ends the block (C2-B-256), `The ${opener} comment fence opened here has no closing fence; a continuation marker on line ${line} ends it. Add a closing ${opener} where the comment should stop.` | severity error; the block ends with its container (C2-B-111) or at a plus (C2-B-256) |
| `unclosed-container-fence` | `This ${width}-colon ${kind} has no closer; it runs to the end of its container. Add a bare fence of ${width} colons to close it.`<br>`This ${width}-colon container has no closer; add a bare fence of ${width} colons to close it.` | severity error; the block ends with its container (C2-B-111) |
| `unclosed-inline-emphasis` | `This ${span} opener is unclosed in its paragraph; add a closer.` `${span}` is `strong` for `*` and `emphasis` for `/`. | unchanged |
| `unresolved-footnote` | `Footnote reference [^${id}] has no matching definition; it renders as literal text.` | unchanged |
| `unresolved-reference-link` | `Reference link ${rawRef} matches no link definition or heading; ${caseOnlyPhrase}, and reference labels are case-sensitive, so it renders as literal text.`<br>`Reference link ${rawRef} has no matching link definition or heading; it renders as literal text.`<br>`Reference image ${rawRef} matches no link definition; ${caseOnlyPhrase}, and reference labels are case-sensitive, so it renders as literal text.`<br>`Reference image ${rawRef} has no matching link definition; it renders as literal text.` | the full form and a wrapped label now reach the heading lookup (C2-I-080, C2-I-081) |
| `unused-footnote-definition` | `Footnote definition [^${label}] is never referenced, so it is omitted from the rendered document.` | unchanged |
| `unused-link-reference-definition` | `This link reference definition is unused.` | unchanged |
| `markdown-strong-double-star` | `` Djot/Markdown `**strong**` is not Carve bold — Carve bold is a single `*`, so this renders with literal asterisks. `` | new message text |
| `markdown-strikethrough-double-tilde` | `` Markdown `~~strikethrough~~` is literal text in Carve. Carve strikethrough is the braced `{~x~}`. `` | new message text |
| `djot-subscript-tilde-braced` | `` Djot subscript `{~x~}` renders as *strikethrough* in Carve. `` | opt-in Djot check (C2-W-156) |
| `djot-subscript-tilde` | `` Djot subscript `~x~` is literal text in Carve. Carve subscript is the braced `{,x,}`. `` | opt-in Djot check; new message text (C2-W-156) |
| `djot-superscript-caret` | `` Djot superscript `^x^` is literal text in Carve — Carve superscript is the braced `{^x^}` only. `` | opt-in Djot check (C2-W-156) |
| `djot-emphasis-underscore` | `` Djot emphasis `_x_` is literal text in Carve. Carve emphasis is `/x/`. `` | opt-in Djot check; new message text (C2-W-156) |
| `djot-intraword-underscore` | `` Djot emphasizes this intraword `_x_`; the migration leaves it literal, so the emphasis is lost. Brace it as `{/x/}` if it was meant. `` | opt-in Djot check (C2-W-156) |
| `djot-highlight-braces` | `` Djot highlight `{=x=}` is also Carve highlight (`{=x=}`). `` | opt-in Djot check; new message text |
| `djot-plus-bullet` | `` Djot/Markdown `+` bullet is not a Carve bullet, so this line is a paragraph. Write `-` or `*`. `` | opt-in Djot check (C2-W-156) |
| `djot-heading-continuation` | `` Djot folds the line(s) below a heading INTO it (a plain line, or one with the same number of `#`); Carve takes only lines indented past the heading marker into the heading (C2-B-154), so a line at the marker column is a separate block and the heading id changes. `` | opt-in Djot check (C2-W-156) |
| `a11y/image-alt` | `image has empty alternative text and is not marked decorative` | accessibility extension; severity warning, where the 0.1 source sets error |

84 rules are kept, one of them under a new id.

Three ids stand in `docs/validation.md` on `main` and were not found in the engine source:

| Rule | In 0.2 |
|---|---|
| `gfm-delimiter-row` | not found in the engine; replaced by `markdown-table-separator-row`, or `deprecated-separator-row` where a cell has fewer than three hyphens |
| `fence-delimiter-indentation` | not found in the engine; not in the catalog |
| `bibliography-placement-in-container` | not found in the engine; not in the catalog |

The `include-` rules are defined by the Includes document (`includes.md`): the causes that leave an include unexpanded report in the parse channel (C2-N-061), and the table of the parse and render-loss channels below lists them. `empty-include-path`, which reads the shape of the directive, is an include rule of this catalog, and `include-option-invalid`, which reads its options, moved to the parse channel when expansion was defined.

### Severities other than warning

| Severity | Rules and codes |
|---|---|
| error | `unclosed-code-fence`, `unclosed-container-fence`, `unclosed-comment-fence`, `unclosed-frontmatter`, `delimited-table-malformed`, `fence-opener-fallback`, and the render-loss code `destination-denied` |
| hint | `comment-shaped-emphasis`, `glob-shaped-strong`, `thematic-break-spelling`, `comment-splits-table-row`, `table-row-count-clamped`, the new rules marked hint in the next table, and the render-loss code `import-whitespace-normalized` |

`unclosed-container-fence` is an error also for a stray closer that opens a div running to the end. The `deprecated-` rules are warnings.

### New rules

The 29 rules of the migrate and lint design and one rule added since, with the rulings since applied. Severity and message are those of the design unless the last column says otherwise.

| Rule | Severity | Reports | After the rulings |
|---|---|---|---|
| `block-opener-without-blank-line` | warning | a line inside a paragraph or a caption that would open a block after a blank line: a heading, a quote line, an attribute line, a term or description mark, a definition | a table row is no trigger, because a row interrupts (C2-B-019) |
| `unattached-caption` | warning | a caption line that is not directly below one of the six caption targets, a caption after a blank line among them | the target list has six kinds, the figure group included |
| `deprecated-continuation-marker` | warning, migration notice (C2-W-156) | a line that holds only `+` outside a table and a fence, and an item whose first line is `+` | unchanged |
| `definition-in-container` | warning | a definition shape inside a container or indented at the top level | unchanged |
| `list-item-body-below-content-column` | hint | a block of an item that is indented past the marker and short of the content column | unchanged |
| `ordered-marker-right-aligned` | warning | an ordered marker left of its list that ends at the column where the list's markers end | unchanged |
| `tight-list-item-with-blank-line` | hint, migration notice (C2-W-156) | a tight list in which an item holds a blank line and a paragraph | unchanged |
| `deprecated-loose-attribute` | warning, migration notice (C2-W-156) | a list that carries the key `loose` | unchanged |
| `heading-marker-mixed` | hint | a document with `=` headings and `#` headings, counted by the marker behind any attribute lines, once, at its first heading | unchanged |
| `comment-line-in-line-block` | hint | a line of a line block that starts with `%%` and opens no comment block | unchanged |
| `fence-closer-indented` | hint | a closer whose indent differs from its opener's | an opener on the marker line of an item, a description or a footnote body counts from that container's content, so a closer at or left of its content column is not reported (C2-B-027) |
| `ordered-list-kind-split` | warning | a one-item list whose marker is one of the seven roman letters, directly followed by an ordered list of the other letter style in the same case, with fewer than three blank lines between them | the first marker fixes its style (C2-B-042) |
| `duplicate-link-reference-definition` | warning | a link definition whose key was defined before | unchanged |
| `duplicate-abbreviation-definition` | warning | an abbreviation definition whose key was defined before | unchanged |
| `deprecated-spaced-thematic-break` | warning, migration notice (C2-W-156) | a line of three or more stars, hyphens or underscores with spaces between them | unchanged; `- - -` is this case |
| `deprecated-indented-line-under-heading` | warning, migration notice (C2-W-156) | a line directly below a heading line, or below it across comment-only lines, that is indented past the heading marker and so continues the heading, where 0.1 started a paragraph (C2-B-137, C2-B-154) | added with the heading continuation rule |
| `description-term-multi-line` | hint | a line indented past a term mark that continues the term and starts with a description mark `:` and a space or a tab (C2-B-016, C2-B-234) | narrowed to that line by the ruling of 24 November (#6508); an unindented line below a term ends it |
| `table-row-without-closing-pipe` | hint | a row with no closing pipe | void: such a line is text (C2-B-168) and `table-shaped-paragraph` reports it |
| `table-row-attribute-as-cell` | warning | a row whose last cell holds only an attribute block | the half about a row without a closing pipe is void |
| `deprecated-separator-row` | warning, migration notice (C2-W-156) | a second row of a table in which every cell is a hyphen run with an optional colon at either end and at least one run has fewer than three hyphens | a row with three or more hyphens in every cell is left to `markdown-table-separator-row` (#8881) |
| `deprecated-table-attribute` | warning, migration notice (C2-W-156) | `header-rows` on a pipe table, whose head cells 0.1 made header cells | only `header-rows`; `aligns`, `valigns`, `widths` and `footer-rows` stay as in 0.1, and `header-cols` has no effect in 0.2.0 |
| `deprecated-bare-underline` | warning, migration notice (C2-W-156) | an underscore pair that 0.1 read as underline | unchanged |
| `deprecated-bare-strike` | warning, migration notice (C2-W-156) | a tilde pair that 0.1 read as strike | unchanged |
| `deprecated-bare-highlight` | warning, migration notice (C2-W-156) | an equals pair that 0.1 read as highlight | unchanged |
| `deprecated-substitution-arrow` | warning, migration notice (C2-W-156) | a braced strike span that holds `~>` | unchanged |
| `braced-span-opener-as-text` | warning | a braced opener left as text because a bare delimiter inside it closed an outer span | unchanged |
| `unattached-inline-attribute` | hint | an attribute block in an inline content that is glued to no host | unchanged |
| `inline-attribute-as-text` | warning | an invalid one-line brace block glued to a formed inline host or a host candidate that stays text after the braced forms are tried; report the complete brace block (C2-I-028 to C2-I-043) | new; no automatic fix |
| `slash-emphasis-across-lines` | hint | a formed bare slash emphasis span containing a soft line break; report the whole span (C2-I-046, C2-I-048) | new; no automatic fix |
| `sigil-after-letter` | hint, migration notice (C2-W-156) | a mention or tag shape directly after a letter or number outside ASCII | unchanged |
| `unclosed-frontmatter` | error | frontmatter with no closer | unchanged (C2-B-163) |
| `frontmatter-shaped-thematic-break` | warning | frontmatter whose first line is blank or that holds no key line | unchanged |

Of the 29, 28 stay and one is void.

### Rules added for findings the syntax chapters promise

Nine findings of the syntax chapters, one of the tree and writer chapters, three differences to 0.1 that stay (U-340, the continuation rulings of 24 November and the code span padding ruling of 24 November, U-441), five Djot constructs that Carve 0.2 reads otherwise with no other finding (the ruling on #6522 of 24 November), the shape reserved by C2-N-089, the snippet findings (the rulings on #6395 of 25 and 26 November), the separator row of a pasted Markdown table (the ruling on #8881) and the 0.1 spelling `:name[...]` of the semantic names (#7779) had no rule. Their ids are new in this document. The five `djot-` rules have no fix.

| Rule | Severity | Reports |
|---|---|---|
| `unclosed-braced-comment` | warning | a braced comment whose closer stands behind an interrupter line, so that it is unclosed and stays text (C2-B-141) |
| `comment-in-reference-label` | warning | a line comment that starts inside a reference label and takes the rest of the line, so that the brackets are text (C2-I-077) |
| `comment-fence-closer-with-text` | warning, migration notice (C2-W-156) | a line inside a comment block that starts with a `%` run of at least the opener's length and holds other text: it is content in 0.2 and closed the block in 0.1 (C2-B-110, C2-B-195) |
| `uneven-list-indent` | warning | a marker left of every open list that continues the list above it (C2-B-054) |
| `table-attribute-invalid` | warning | an invalid value of `aligns`, `valigns`, `widths`, `header-rows`, `footer-rows` or the body keys of C2-B-230 that a table keeps in `attrs` and that has no effect (C2-B-227) |
| `comment-splits-table-row` | hint | a comment-only line, or the trailing comment of a row, between a table row and its continuation row (C2-W-137) |
| `table-row-count-clamped` | hint | a valid `header-rows` or `footer-rows` count larger than the rows it can take, which the table clamps (C2-B-187, C2-B-209) |
| `include-attributes-unused` | warning | an attribute line on an include without `code`, which applies to nothing (C2-N-072) |
| `table-span-marker-attribute` | warning | a brace block in the cell prefix of a span mark that joins a cell, which is kept nowhere (C2-B-174) |
| `blank-reference-label` | warning, migration notice (C2-W-156) | a footnote or link reference or definition whose label holds only spaces, tabs or a line break, `[^ ]: x` and `a[^ ]`: it is no label and stays text, where 0.1 read it as a label (C2-I-079, U-340) |
| `link-definition-indented-line` | hint | the line directly below a link definition or its tail that is indented past column 0 and holds neither a title nor an attribute block, so it is the next block and no part of a destination (C2-B-083) |
| `continuation-reading-changed` | warning, migration notice (C2-W-156) | a line that 0.2 reads otherwise than 0.1: the first indented line a link or abbreviation definition takes, the first indented line a term takes, and an unindented text line directly below a caption, which 0.1 took into the caption (C2-B-083, C2-B-084, C2-B-234) |
| `djot-emphasis-underscore-braced` | hint, opt-in Djot check (C2-W-156) | a braced underline `{_x_}`, which Djot reads as emphasis (C2-I-043, C2-I-055) |
| `djot-typography-sign` | hint, opt-in Djot check (C2-W-156) | a replaced run that is an arrow, a comparison sign, `+-` or `(tm)`, which Djot keeps as typed; quotes, dashes and the ellipsis are replaced in both (C2-I-115, C2-I-117) |
| `djot-definition-list` | hint, opt-in Djot check (C2-W-156) | the first line of a paragraph that starts with `:` and a space or a tab, which Djot reads as the term of a definition list; a later line is left to `markdown-definition-paragraph` (C2-B-067, C2-B-074) |
| `djot-ordered-marker` | hint, opt-in Djot check (C2-W-156) | the first line of a paragraph, or a lazy line at or left of the marker column of the list item that holds it, that starts with an ordered marker Djot reads and Carve does not: a marker in parentheses such as `(1)`, or an uppercase marker with a dot and one space such as `A. x` (C2-B-036, C2-B-040) |
| `djot-tag-mention` | hint, opt-in Djot check (C2-W-156) | a tag `#word` or a mention `@word`, which Djot reads as text (C2-I-090 to C2-I-092) |
| `code-span-padding-kept` | warning, migration notice (C2-W-156) | a code, literal-text, math or raw inline span whose value differs from the 0.1 value: 0.1 removed one space from each end when both ends held one, and 0.2 removes only a space between a backtick and the run (C2-I-016, U-441) |
| `deprecated-semantic-name-form` | warning, migration notice (C2-W-156) | an unqualified inline extension named `abbr`, `time`, `kbd`, `samp`, `var` or `dfn`, which the 0.1 semantic span extension read as that element and 0.2 writes as a span with the class `ext-NAME`; the fix writes `[...]{NAME}` (C2-A-124, C2-X-066) |
| `markdown-table-separator-row` | warning | a second row of a table in which every cell is a run of three or more hyphens with an optional colon at either end: the separator row of a Markdown table, which is an ordinary body row; never the same row as `deprecated-separator-row` (C2-B-166) |
| `reserved-syntax` | warning | a directive with a section and no path, `{{ #id }}`, inside a sentence or on its own line, which stays text (C2-N-089) |
| `snippet-definition-id` | warning | a snippet definition line whose marker holds an id, which makes the line text (C2-B-236) |
| `snippet-in-heading-id` | warning | a heading with no authored id whose text holds a snippet use (C2-N-097) |
| `unused-snippet` | hint | a winning snippet definition that no use names (C2-N-096) |

A glued attribute run is no finding: glued blocks merge (C2-B-093), `fmt` writes one block, and the tree is the same.

### The codes of the parse channel and of the render-loss channel

**C2-W-113** A finding that a syntax chapter calls a diagnostic or a warning is reported by the parser, in the parse channel. A finding that a chapter calls lint, and every other rule of this catalog, is reported in the lint channel. A code keeps its one channel in every tool.

| Code | Channel | Severity | Reports |
|---|---|---|---|
| `unclosed-frontmatter` | parse | error | frontmatter with no closer (C2-B-163) |
| `delimited-table-malformed` | parse | error | an unclosed quote in a delimited table (C2-B-181) |
| `unclosed-code-fence` | parse | error | a code fence that runs to the end of its container (C2-B-111) or to a plus (C2-B-256) |
| `unclosed-comment-fence` | parse | error | a comment block that runs to the end of its container (C2-B-111) or to a plus (C2-B-256) |
| `unclosed-container-fence` | parse | error | a div that runs to the end of its container (C2-B-111, C2-B-125) |
| `fence-opener-fallback` | parse | error | a valid attribute block glued to a raw fence format |
| `fence-title-syntax` | parse | warning | an unquoted title or further words in an info string (C2-B-117) |
| `duplicate-footnote-definition` | parse | warning | a second footnote definition for a key (C2-B-085) |
| `duplicate-link-reference-definition` | parse | warning | a second link definition for a key (C2-B-085) |
| `duplicate-abbreviation-definition` | parse | warning | a second abbreviation definition for a key (C2-B-085) |
| `duplicate-id` | parse | warning | a second node with one authored id (C2-A-039) |
| `raw-format-dropped` | render-loss | warning | raw content in a format the target does not write (C2-H-054) |
| `destination-denied` | render-loss | error | a destination that `urlPolicy` blanked (C2-H-082) |
| `carrier-attribute-dropped` | render-loss | warning | an authored attribute with a reserved carrier name (C2-H-116) |
| `include-unresolved` | render-loss | warning | an include directive that was not expanded, whatever the cause (C2-H-133, C2-N-070) |
| `include-expanded-roundtrip` | render-loss | warning | an expanded include under `roundtrip`, whose directive an import cannot recover (C2-N-079) |
| `include-option-invalid` | parse | warning | an include option with an unknown key, a value outside its shape, a missing value or a repeated key, which keeps the include from being expanded (C2-B-206, C2-N-025) |
| `include-no-resolver`, `include-not-found`, `include-outside-root`, `include-unreadable`, `include-non-text`, `include-cycle`, `include-depth`, `include-budget`, `include-selection-conflict`, `include-section`, `include-region-invalid`, `include-lines-out-of-range`, `include-rows-out-of-range`, `include-cols-invalid`, `include-cols-duplicate` | parse | warning | the cause that left an include unexpanded, one code per cause (C2-N-061, `data/includes.json`) |
| `include-heading-clamp` | parse | warning | a shifted heading level clamped to 1 or 6 (C2-N-048) |
| `structure-unspellable` | render-loss | warning | a node or wrapper the writer could not write (C2-W-011) |
| `field-unspellable` | render-loss | warning | a field the writer could not write (C2-W-011) |
| `image-alt-unknown` | render-loss | warning | an image whose alt text is unknown, written with empty brackets (C2-W-011) |
| `image-src-unknown` | render-loss | warning | an image with neither `src` nor `key`, written with an empty destination (C2-W-011) |
| `migration-loss` | render-loss | warning | a stored fact other than spelling that AST migration could not preserve (C2-A-180) |
| `writer-refused` | render-loss | warning | the writer reached a repeated repair state or its repair limit (C2-W-133) |
| `extension-fallback-rendered` | render-loss | warning | an extension node written through its fallback because no renderer matches it in the selected channel, whether or not its definition is registered (C2-X-035, C2-X-004, C2-H-076); also an extension node whose transform returned an invalid result, so the core source node was retained; also a table that `carve.tableChart` cannot draw and writes as the core does, at the cell, row or table that prevents the chart (C2-X-091) |
| `extension-transform-failed` | render-loss | warning | a claim source could not be prepared, a host transform threw or the claims in its result reached the limit of C2-X-089, and the core node was retained (C2-X-050, C2-X-051, C2-X-089) |
| `extension-renderer-failed` | render-loss | warning | a host renderer threw or returned output that failed the check of C2-X-084 (C2-X-050), or its call would nest deeper than the limit `extension_renders` (C2-X-092) |
| `profile-construct-degraded` | render-loss | warning | a construct outside the active `profile` (C2-H-129) |
| `duplicate-snippet` | parse | warning | a second snippet definition for a name (C2-N-090) |
| `snippet-unresolved`, `snippet-cycle`, `snippet-depth`, `snippet-node-budget` | render-loss | warning | a snippet use that was not expanded, written as its source spelling (C2-N-093) |
| `snippet-unexpanded-transform` | render-loss | warning | a snippet node a document transform inserted (C2-N-095) |
| `snippet-scope-loss` | render-loss | warning | an imported snippet carrier whose include scope is gone (C2-H-217) |
| `derived-text-budget` | render-loss | warning | the first abbreviation or cross-reference of a render whose derived text no longer fits the budget (C2-H-201) |
| `heading-shift-above-6` | render-loss | warning | the first heading shifted above level 6 by `headingShift` (C2-H-208, C2-H-209) |
| `import-attribute-dropped`, `import-carrier-ignored`, `import-destination-denied`, `import-element-dropped`, `import-element-mapped`, `import-structure-repaired` | render-loss | warning | a fact of the HTML input that an import dropped or changed (C2-M-080, C2-M-083) |
| `import-whitespace-normalized` | render-loss | hint | whitespace that an import removed or turned into a space (C2-M-020, C2-M-083) |

### Rules of 0.1 that become obsolete

| Rule | Why | Replaced by |
|---|---|---|
| `refused-continuation-marker` | there is no list continuation marker | `deprecated-continuation-marker` |
| `continuation-marker-refused` | the same | `deprecated-continuation-marker` |
| `table-separator-near-miss` | every separator row is a row of cells | `markdown-table-separator-row`, or `deprecated-separator-row` where a cell has fewer than three hyphens |
| `markdown-italic-underline` | a bare underscore pair is text, not underline | `deprecated-bare-underline` |
| `list-item-body-detached` | a line past the marker column stays in the item | `list-item-body-below-content-column` |
| `ordered-list-split-by-indent` | lists with markers at different columns are one list (C2-B-054) | `uneven-list-indent` |
| `include-block-in-inline` | there is no inline include (C2-N-002) | none |
| `include-id-rename` | ids are not renamed across files (C2-N-057) | `duplicate-id` |
| `include-footnote-rename` | footnote labels resolve per file (C2-N-055) | none |
| `include-call-limit` | the cap on the number of includes reports the code of the size cap (C2-N-067) | `include-budget` |
| `include-unknown-option`, `include-duplicate-option`, `include-lines-invalid`, `include-rows-invalid` | each is an invalid option (C2-B-206); `rows` outside a table code include is a conflict (C2-N-024) | `include-option-invalid`, `include-selection-conflict` |

The design also listed `table-shaped-paragraph` as obsolete. It stays, because a row has to end with a pipe again.

### The lint topics of the rulings

Each topic the rulings name, with the rule that reports it. No id is new here.

| Topic | Rule |
|---|---|
| the list continuation marker | `deprecated-continuation-marker` |
| the separator row | `markdown-table-separator-row` with three or more hyphens in every cell, otherwise `deprecated-separator-row` |
| bare underline, strike and highlight | `deprecated-bare-underline`, `deprecated-bare-strike`, `deprecated-bare-highlight` |
| the substitution arrow | `deprecated-substitution-arrow` |
| a caption after a blank line | `unattached-caption` |
| a hyphen run or an underscore run meant as a thematic break | `thematic-break-spelling`, and `setext-heading-underline` directly under text |
| a spaced run meant as a thematic break | `deprecated-spaced-thematic-break` |
| right-aligned ordered markers | `ordered-marker-right-aligned` |
| uneven nested indent | `list-marker-below-content-column` |
| a marker left of every open list | `uneven-list-indent` |
| a `%%%` line with other text inside a comment block | `comment-fence-closer-with-text` |
| a list marker directly after term or description text | `list-marker-without-blank-line` |
| a definition inside a container | `definition-in-container` |
| `{{ #id }}`, reserved | `reserved-syntax` |
| a snippet definition with an id, a heading id that changes with a snippet, an unused snippet | `snippet-definition-id`, `snippet-in-heading-id`, `unused-snippet` |
| an attribute line after a paragraph line | `block-opener-without-blank-line` |
| an unclosed fence, div or comment block | `unclosed-code-fence`, `unclosed-container-fence`, `unclosed-comment-fence` |
| unclosed frontmatter | `unclosed-frontmatter` |
| a stray `:::` that opens an anonymous div running to the end | `unclosed-container-fence`, with severity error |
| a braced comment left unclosed by an interrupter line | `unclosed-braced-comment` |
| a line comment inside a reference label | `comment-in-reference-label` |
| a duplicate label | `duplicate-footnote-definition`, `duplicate-link-reference-definition`, `duplicate-abbreviation-definition` |
| an unquoted fence title | `fence-title-syntax` |
| a valid attribute block glued to a raw fence format | `fence-opener-fallback`, with severity error |
| `header-rows` on a pipe table | `deprecated-table-attribute` |
| an invalid `aligns`, `valigns`, `widths`, `header-rows`, `footer-rows`, `body-rows`, `body-header-rows` or `body-header-cols` value | `table-attribute-invalid` |
| a `header-rows` or `footer-rows` count past the rows | `table-row-count-clamped` |
| an include option that is invalid | `include-option-invalid` |
| a comment between a table row and its continuation row | `comment-splits-table-row` |
| `**bold**` | `markdown-strong-double-star` |
| a row without a closing pipe | `table-shaped-paragraph` |

**C2-W-137** `comment-splits-table-row` reports a comment between a table row and its continuation row (C2-B-175), as a comment-only line or as the trailing comment of the row, at the comment. The comment belongs to the row's group after the whole row (C2-A-086), so it does not stay where it was written, and where it ends the last group the writer keeps it there only with an empty continuation row behind it (C2-W-135). The message suggests moving the comment above the row or below its last continuation row. The rule is a hint and changes neither the tree nor `fmt` (C2-W-108).

Example 8 (unverified)

Input:

```carve
| a |
%% x
+ b |
```

Reported: `comment-splits-table-row`, severity hint, on line 2, offsets 6 to 10.

**C2-W-138** The range of an entry is the source span of the construct that the catalog row of its code names, in `reports` or `channel_reports`, unless that row states a `range` or names a range in `reports`, or the clause of the rule names another place, as C2-W-137 and C2-M-081 do. A stated catalog range takes precedence over the general extents below. Where that construct is a part of a node, such as an attribute, an option, a destination, a delimiter or a quote, the range is that part and not the node. Where the row states no range, an attribute range is its whole key and value as written, without the enclosing braces; a block opener range is the opening mark only, without indentation or following content. An entry of a run on source carries that range, in the render-loss channel too, and its path, where it has one, names the node that holds the construct. An entry on a supplied tree has the path alone (C2-W-103); where its construct is a field, the path names the field, as `/children/1/href`. A finding about a whole document starts where the document starts.

**C2-W-143** For lint, a line is blank for the rules inside its containers when it holds only spaces and tabs after the prefixes of those containers (C2-B-027). Every rule that tests for a blank line tests this. A line `>` inside a quote is blank for the rules inside the quote, although the parse does not read it as a blank line that ends the quote (C2-B-009, C2-B-032). A mark that is no container prefix is not blank: `>>` at column 1 is text (C2-B-031). The term *blank line* keeps its meaning for the parse.

**C2-W-164** A lint call lists the entries of its record in source order, so every engine gives them in one sequence. Each entry has a key: the start of the range of each include node of its `includedBy` chain, from the input inward (C2-N-063), then the start of its own range in its file. Keys compare start by start, as byte offsets; where one key is the beginning of another, the shorter comes first, so the entries of an include node come before the entries of the file it reads. Entries with the same key are ordered by code, in code-point order, then by the end of their range, the earlier first. An entry without a range comes after those with one, and entries alike in all of this keep the order of the run. So for `::: note Title`, `body`, `:::`, a blank line, `{#x}` and `{{ missing.txt }}` with no include resolver, `fence-title-syntax` at 1:10 comes first, then `include-attributes-unused` and `include-no-resolver`, both at 5:1 (C2-N-003, C2-N-085).

**C2-W-165** `formatWithDiagnostics` lists the findings of the parse first, by the key and the tie order that C2-W-164 gives the entries of a lint record, then the losses of the writer, in source order as well. So a `duplicate-id` at line 4 comes before a `fence-title-syntax` at line 7, and a `field-unspellable` at line 1 comes after both. The rule covers this call only: it does not state the order in which `parseWithDiagnostics` lists its entries.

### Rules stated as data

**C2-W-139** A row of `data/lint-rules.json` that `data/lint-model.json` lists states its trigger, its range and the choice of its message as data over one shared line model, and an engine runs it from that file, by an interpreter or by code generated from it. The data row and the catalog row say the same. Where they give different results for an input, the catalog row and the clauses it cites decide (C2-W-106, C2-W-107), and the data row is a defect. A row the file does not list keeps its engine code, and where its catalog row has `hand_written`, that field names the fact the rule needs that the line model does not give.

**C2-W-140** The line model has one record for each source line, one for each block of the tree, one for each inline node of a type that an inline rule names, and, where an inline rule names the type `text_run`, one for each text run: the text and soft break children that stand next to each other among the children of one node with inline content, read as one record from the start of the first to the end of the last. The fields of a line record are those of `line_fields`, those of a block record are those of `block_fields`, and those of an inline record are those of `inline_fields`; each field states what it holds and the clauses that define it. Among them are where the text of a line starts behind its container prefixes (C2-B-027), the leaf block that holds the line, the line shape of `data/line-shapes.json` its text has, the containers open at the line, and whether it is a lazy line (C2-B-024). The empty rest after the last line terminator is no line (C2-B-010). The field `blank` follows C2-W-143. A block or inline record gives its node of the tree as `node`; its fields are those of the AST document (C2-A-001), read by name with a dotted path, and a field the node does not have is absent. An engine computes the fields from its parse; the clause cases pin them.

**C2-W-141** A data rule runs over the line, block or inline records that its `over` and `types` name. A line rule does not see a line of a leaf of `verbatim_leaves` unless its `verbatim` names that leaf (C2-W-107). On each record the rule tests its `when`, then the entries of its `report` in order: the first entry whose `when` holds gives the one finding of the rule on that record, with the message of the catalog row that its `message` names, the range from `start` to `end` as character offsets of the source, and the values its message fills in. A rule reports at most once per record. A rule with `each` runs its `report` entries once per match of its pattern in its text instead, left to right and without overlap, each with the named groups of that match, and reports at most once per match. With `each` written `pairs`, the entries run once per pair of the pair scan of C2-W-147. The value `count` gives the number of items of a list for which its `where` holds, as the test `some` tells whether one does. The value `lookup` reads the records of the document that its `over` and `types` name, in document order: it gives the field named by its `field` of the first of them whose `key` equals its `value`, or, with `before`, of the last of them that starts before the record being tested, or, with `after`, of the first of them that starts after it, and it is absent where there is none. The value `index_of` gives the offset of the first occurrence of a text in a text, counted from its start, or -1. The value `len` of a list is the number of its items, and `json_escape` writes a text as it stands inside a JSON string. In a dotted path, a negative index counts from the end of a list: `node.children.-1` is the last child. A comparison of order reads a text of digits as its number. A comparison with an absent value does not hold. In a `some` or `count` inside the `where` of another, `item` is the item of the innermost one.

**C2-W-142** A pattern of the test `matches` uses the part of regular expression syntax that JavaScript, PCRE and the Rust `regex` crate read alike: no lookaround and no backreference, named groups written `(?<name>...)`, and no flag but `i`. A pattern may name a code point as `\u{H}`, with H hexadecimal, and may use the property classes `\p{L}`, `\p{N}`, `\p{M}` and `\p{Zs}`; a pattern that does reads code points, and an engine whose syntax spells them otherwise translates them. A named group gives offsets in the text it matched; the offset of that text in the source is `body_start` for `body` and `raw_body`, `start` for `text` and `template_text`, `opener_start` for `opener_text`, and the given offset for `text_from`.

**C2-W-147** The pair scan of a text and a mark finds the pairs that the bare pair rules of the catalog test (C2-I-046 to C2-I-050). It starts at the beginning of the text and repeats: the opener is the next occurrence of the mark. A strict scan passes an opener that cannot open a bare pair and repeats behind it: one that a combining mark, a variation selector or a zero-width joiner follows (C2-I-050), one behind an odd run of backslashes, one directly after the mark's character, one with no character behind it or with a `Zs` space, a tab, a line feed, a carriage return, a form feed, a vertical tab or the mark's character behind it, and, for a one-character mark, one directly after a letter or a number (C2-I-047). The closer is the first later occurrence of the mark that starts at least one character after the opener ends, that does not follow a `Zs` space, a tab, a line feed or a carriage return, that does not stand behind an odd run of backslashes, and, in a strict scan, that no combining mark, variation selector or zero-width joiner follows. The `highlight` scan option is a strict scan for `=` that also passes an opener or closer touching `<`, `>`, `=` or `!` on either side; it then continues to the next candidate, so a code operator cannot consume a later bare highlight pair. With no closer the scan ends. Each pair gives the named groups `open` and `close` (the two marks), `inner` (the text between them), `before` (the character before the opener, empty at the start of the text), `backslashes` (the run of backslashes directly before the opener, empty where there is none) and `after` (the character after the closer, empty at the end), and the scan goes on behind the closer, whether or not a report entry holds for the pair.

**C2-W-148** An attribute record is one part of an attribute block (C2-I-029) that a node took: an id, a class, a language or a key. A block takes the blocks of its attribute lines (C2-B-090, C2-B-091) and those of its fence opener (C2-B-254), an item or a cell also the run of glued blocks that abuts its marker (C2-B-101, C2-B-171), with the alignment marks of a cell prefix none of its parts (C2-B-182), and an inline node the run of glued blocks at its end (C2-I-036). The records of a node stand in source order, and the node is their owner. Their fields are those of `attribute_fields`, the fields of the owner those of `attribute_owner_fields`. A data rule whose `over` is `attribute` runs over the attribute records whose owner has a type its `types` names, and over every attribute record when it names none, as C2-W-141 says for the other records; such a rule reports at most once per record. Since a later key replaces an earlier one of the same name (C2-I-039, C2-B-093, C2-B-102), a rule about the value a node keeps tests `last_key`, and its range is that part.

**C2-W-149** The table fields of `table_fields` give layout facts of a table that its tree does not hold (C2-A-095). A `table`, `table_row` or `table_cell` record has `source_format`, the source format of the table: `pipe` for a pipe table, `csv` or `tsv` for a delimited table (C2-B-180). A `table_row` or `table_cell` record has `group`, the type of the group that holds the row, and `row_index`, the position of the row among the rows of that group, from 0. A line record of a line in the source of a pipe table, from its first line to its last, has `table_above` and `table_below`: the nearest line above and below it in that source whose `raw_body` does not start with `%%`, absent where there is none (C2-B-175). A line outside a pipe table has neither. The rows `comment-splits-table-row`, `delimited-table-wide-row`, `deprecated-separator-row`, `markdown-table-separator-row`, `table-span-marker-attribute` and `table-span-marker-blocked` read them.

**C2-W-150** An id record is one id that the tree carries or that the rendered HTML of the document carries under the options of the run: an authored id (C2-A-032), a generated heading id (C2-A-134), a footnote or note-mark id (C2-H-088, C2-H-089), or an id or name of a raw HTML anchor. A document has one id record per distinct id, in document order, a node's own id before a generated one; an id that also appears later has one record. Its fields are those of `id_fields`; `owner` names the first node that carries the id, `rendered` says whether any occurrence of it is present in the rendered HTML, `xref` says whether it is a cross-reference target on a heading or a numbered caption owner, including a numbered panel, and `heading_text` is the plain text of the first heading with the id read as C2-I-084 reads it, absent where there is none. A `lookup` whose `over` is `id` reads the id records and names no `types`. A `lookup` with `all` gives the list of the field of every record whose key equals its value, in document order, and an empty list where there is none. The value `lower` writes a text in Unicode lower case (the default lower-case mapping, independent of locale). The value `nfc` normalizes text to NFC without changing case. The value `fold` normalizes text to NFC, applies Unicode full default case folding, and normalizes the result to NFC; it changes comparison keys, never the source spelling in a message. The value `fold_space` folds each run of spaces, tabs and a line break to one space and trims the ends as C2-I-079 requires, without changing letter case; it is applied to heading plain text and reference-key plain text before case comparison. `join` writes the items of a list in order, the given text between two of them. `quoted_list` writes the items as quoted source spellings: `"X"` for one, `"X" and "Y"` for two, and `"X", "Y", and "Z"` for three, extending the comma-separated list in source order with `and` before the last. `plain_list` has the same conjunction and source order without the quotation marks: `X`, `X and Y`, and `X, Y, and Z`. `find` gives the first item of a list for which its `where` holds, read there as `item`, and is absent where there is none; with `field` it gives the field of that item at a dotted path, as a `lookup` with `field` does, absent where the item or the field is. `percent_decode` reads each `%` followed by two hexadecimal digits as the byte they name and the bytes as UTF-8; where a `%` is not followed by two hexadecimal digits, or the bytes are not UTF-8, it gives the text as written. The value `run` names a fact of the lint run: `extensions` is the list of the extensions registered for the run, and `id_extensions` the list of those among them that generate ids (C2-X-079). The inline field `raw_ref` gives the reference of a link or an image with a key as C2-L-022 bounds it, read without the container prefixes of the lines it crosses. The block field `identity` gives the identity of the block that `ancestor_ids` gives for it in the records of the blocks it holds, and `layout` gives its entry in the source layout (C2-L-009), whose facts are read by name as the fields of `node` are; a fact the entry does not have is absent (C2-L-014). A block that omits `pos` (C2-A-158) still has a record where the source layout gives it an entry, as a row that a continuation row joined has; its `start` and `end` are those of the entry. A `lookup` that names no `types` reads every block record, or every inline record of a node, a text run left out. A `lookup` with `from` compares `before` and `after` with that offset instead of the start of the record being tested, and a `lookup` with `all` and no `field` gives the records themselves. The `in` of `some` and `count` is a field path or a value that gives a list. A row of the catalog may be stated by several rules, at most one per kind of record that `over` names; they stand together in the order block, inline, attribute, line, and each runs as C2-W-141 says. The test `attribute_line` holds for a text that is a valid attribute line (C2-B-090); a brace block with no part is none (C2-B-193). A `lookup` whose `over` is `line` reads the line records, and names no `types`. The line field `ancestor_ids` gives the identities of the blocks of `ancestors`, item by item. `index_of` of a list gives the index of the first item equal to the value, or -1, `nth` gives the item of a list at an index, absent where there is none, and `column` gives the column of an offset, counted with tab stops after as many quote marks of its line as its second value says (C2-B-004).

**C2-W-157** The path of a finding of a data rule names the node that holds its construct (C2-W-138), by the kind of record the rule reported on, as `paths` of `data/lint-model.json` states. A block or inline record names its node. A text run has no node (C2-W-140), so it names the node whose children make the run, never a text or soft break child. An attribute record names its owner (C2-W-148). A line record names the leaf block of the line: the block with inline content that holds it, which for a caption is the paragraph inside it (C2-A-081), a verbatim leaf, or the `table_row` of a line of a pipe table. A line that no leaf block holds names the innermost block whose source holds it, such as a div at its closer, and the document `""` where none does. A rule with `each` names the path of its record for every match, a `lookup` does not move the path to the record it reads, and a row stated by several rules takes the kind of the rule that reported. No data row names another node. For `a **b** c` the finding of `markdown-strong-double-star` names `/children/0`, the paragraph.

## Plus attachment

**C2-W-161** The writer emits no effective plus form (C2-B-240 to C2-B-245). It escapes a plus that would attach a block at column 0 or behind an item marker, using C2-W-090. A candidate and an authored-source fallback of C2-W-088 both have to read back without such a form. For a parsed plus form, `fmt` writes its plus-free reading of C2-B-252.

**C2-W-162** `plus-attach` reports each effective plus form with severity hint and default off. Its fix range starts at the plus line, or at the marker line of a marker-line plus, and ends after the last region line. The replacement is the matching exact slice of `D'` (C2-B-252, C2-T-049). Only an enabled rule supplies this fix. The formatter always writes the plus-free form.

**C2-W-163** `plus-refused` reports a plus refused by C2-B-242 or C2-B-244 in or directly after a list item or quote, with the reason. It has severity hint and default on. `deprecated-continuation-marker` remains an upgrade rule under C2-W-156 and reports only spellings whose 0.2 reading differs from 0.1. An effective plus form receives only `plus-attach` when enabled.

## Out of scope

Every engine offers Markdown, plain-text and ANSI export renderers, whose output is engine behavior outside this specification (C2-T-003). The importers other than the HTML importer, which the HTML document defines (C2-H-120), are outside it as well. These 0.1 clauses define only those targets and are not ported. Nobody should port them into the canonical writer.

- The 24 of the PART 11 review: CARVE-P11-022, 023, 024, 025, 026, 028, 031, 032, 033, 034, 035, 038, 044, 045, 047, 049, 060, 062, 063, 067, 068, 069, 075 and 082.
- Sixteen more, found while porting. Each states a rule of the Markdown target, the plain-text target or the HTML importer in its own text: CARVE-P11-017 (HTML import), 048, 050, 051, 052, 053, 054, 055, 056, 057, 058, 059, 061, 064 and 065 (Markdown target), and 072 (plain-text target).

The render-loss codes of those targets leave the catalog with them.

## The clauses of PART 11

Fates: *ported* (the rule holds, restated in 0.2 terms), *simplified* (one of the eight the review named), *removed*, *out of scope* (section above).

| 0.1 clause | Subject | Fate | 0.2 |
|---|---|---|---|
| CARVE-P11-001 | equality is modulo escaping | ported | C2-W-008 |
| CARVE-P11-002 | the invariant outranks the per-construct rules | ported | C2-W-005, C2-W-006 |
| CARVE-P11-003 | a flatten preserves the boundary | ported | C2-W-012 |
| CARVE-P11-004 | a wrapper its own content spells away | ported | C2-W-013 |
| CARVE-P11-005 | wrapper loss is the only carve-out | ported | C2-W-014 |
| CARVE-P11-006 | the escaping rule | ported | C2-W-088, C2-W-090 |
| CARVE-P11-007 | minimality inside an escalated unit | simplified | C2-W-091 |
| CARVE-P11-008 | no substitution of constructs | ported | C2-W-007 |
| CARVE-P11-009 | the scope of an escalation | simplified | C2-W-091 |
| CARVE-P11-010 | search cost belongs to the strategy | simplified | C2-W-010 |
| CARVE-P11-011 | the frontmatter opener | ported, reversed: bare `---` for YAML | C2-W-052 |
| CARVE-P11-012 | an empty-string attribute is a bare key | ported | C2-W-049 |
| CARVE-P11-013 | fence opener glued to its info string | ported | C2-W-040 |
| CARVE-P11-014 | cell padding | ported | C2-W-062 |
| CARVE-P11-015 | padding of a span cell | ported | C2-W-063 |
| CARVE-P11-016 | no whitespace-only line | ported | C2-W-021 |
| CARVE-P11-017 | what an HTML import keeps | out of scope | none |
| CARVE-P11-018 | an empty colon fence body | ported | C2-W-032 |
| CARVE-P11-019 | a footnote definition with no blocks | removed: 0.2 has no sentinel, and an empty supplied body is unspellable | C2-W-057 |
| CARVE-P11-020 | a hard break in a line block | ported | C2-W-080 |
| CARVE-P11-021 | a line whose last node is a comment | ported | C2-W-022 |
| CARVE-P11-022 to 026 | Markdown escaping and hard break | out of scope | none |
| CARVE-P11-027 | continuation lines of an item | simplified | C2-W-024, C2-W-026 |
| CARVE-P11-028 | an unused definition in the other targets | out of scope | none |
| CARVE-P11-029 | a row keeps its cell count | ported | C2-W-064 |
| CARVE-P11-030 | the continuation marker between blocks that would merge | removed: 0.2 has no list continuation marker | none |
| CARVE-P11-031 to 035 | Markdown and plain-text targets | out of scope | none |
| CARVE-P11-036 | three blank lines at a hard list boundary | ported | C2-W-028 |
| CARVE-P11-037 | an unspellable block between two lists | ported | C2-W-029 |
| CARVE-P11-038 | Markdown heading links | out of scope | none |
| CARVE-P11-039 | `role: "image"` is not content | ported | C2-W-015 |
| CARVE-P11-040 | an empty description body | simplified: written as the marker and an empty line comment, and reported | C2-W-057 |
| CARVE-P11-041 | the task marker | simplified | C2-W-046 |
| CARVE-P11-042 | a block that opens a tight item, after a continuation marker | removed: 0.2 has no list continuation marker; the marker-line rule is C2-W-027 | none |
| CARVE-P11-043 | the round-trip comparison list | removed: the gate compares trees (C2-W-002); the case of its third entry is C2-W-112 | none |
| CARVE-P11-044, 045 | Markdown escaping and delimiters | out of scope | none |
| CARVE-P11-046 | the conversion-diagnostics channel | ported into the one record | C2-W-011, C2-W-104 |
| CARVE-P11-047 | Markdown list tightness | out of scope | none |
| CARVE-P11-048 | Markdown hard break in a cell | out of scope | none |
| CARVE-P11-049 | Markdown fragment links | out of scope | none |
| CARVE-P11-050 to 056 | Markdown escaping, edge whitespace, headerless tables | out of scope | none |
| CARVE-P11-057 | adjacent lists alternate their marker, in Markdown | out of scope | none; the Carve rule is C2-W-028 |
| CARVE-P11-058, 059 | Markdown description lists and list tables | out of scope | none |
| CARVE-P11-060 | Markdown autolink escaping | out of scope | none |
| CARVE-P11-061 | Markdown soft break in a cell | out of scope | none |
| CARVE-P11-062, 063 | Markdown frontmatter and carrier comments | out of scope | none |
| CARVE-P11-064, 065 | Markdown inline code and hard breaks | out of scope | none |
| CARVE-P11-066 | native headers; the separator row under roundtrip | removed: the separator row is cut | none; header cells are C2-W-062 |
| CARVE-P11-067 to 069 | Markdown carrier mode and autolinks | out of scope | none |
| CARVE-P11-070 | empty destinations | ported for a link and an image; an empty link definition has no spelling in 0.2 | C2-W-074, C2-W-056 |
| CARVE-P11-071 | optional table alignment | ported | C2-W-068 |
| CARVE-P11-072 | plain-text continuation blocks | out of scope | none |
| CARVE-P11-073 | a region marker keeps its line | ported | C2-W-034 |
| CARVE-P11-074 | a fence that a dedent ended is written closed | ported | C2-W-033 |
| CARVE-P11-075 | Markdown destinations | out of scope | none |
| CARVE-P11-076 | repeated emphasis kinds are braced | ported | C2-W-070 |
| CARVE-P11-077 | a paragraph line of dashes alone | simplified | C2-W-099 |
| CARVE-P11-078 | a verbatim value line that opens a block | simplified | C2-W-016 |
| CARVE-P11-079 | layout of a collected definition, a comment and a block below a body | simplified | C2-W-055, C2-W-059 |
| CARVE-P11-080 | CLI errors exit with status 2 | ported | C2-W-101 |
| CARVE-P11-081 | the formatter check | ported | C2-W-100 |
| CARVE-P11-082 | plain-text covered cells | out of scope | none |

Totals over the 82 clauses: 28 ported, 8 simplified, 6 removed, 40 out of scope. The PART 11 review counted 24 out of scope and 3 removed. The difference is the 16 clauses of the section "Out of scope", CARVE-P11-043, and the two sentinel clauses CARVE-P11-019 and CARVE-P11-040.

## Counts

| Section | Clauses | Exceptions | Examples generated | Examples unverified |
|---|---|---|---|---|
| The writer and its two gates | 13 | 2 | 0 | 6 |
| What the writer cannot spell | 12 | 0 | 0 | 2 |
| Layout | 23 | 3 | 0 | 4 |
| Canonical forms: blocks | 25 | 0 | 0 | 22 |
| Canonical forms: tables | 13 | 0 | 2 | 2 |
| Canonical forms: inline | 15 | 1 | 0 | 2 |
| The sidecar | 6 | 0 | 0 | 1 |
| Escaping | 18 | 0 | 2 | 1 |
| `carve fmt` | 3 | 0 | 3 | 2 |
| Diagnostics and lint | 27 | 0 | 0 | 3 |
| Plus attachment | 3 | 0 | 0 | 0 |
| **Total** | **158** | **6** | **7** | **45** |

The document has 158 clauses, 6 of them marked with the word "Exception", and 52 examples, 7 generated and 45 unverified. The clause count includes the exceptions. Clauses added after the first draft carry the next free number and stand at the end of their section, so the ids are not in document order everywhere. Freeze candidate 5 deleted Exception C2-W-019, C2-W-042, C2-W-043, C2-W-054, C2-W-072, C2-W-121 and Exception C2-W-132, whose general rules give the same result; their ids are not reused. The reduction of 17 November 2026 deleted C2-W-126, whose rule other clauses state or give; its id is not reused.
