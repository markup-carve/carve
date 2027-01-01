---
description: Assess which table structure survives HTML and text export.
---

# Table preservation reports

carve-js, carve-php and carve-rs ship these calls since 0.2.1. The shared conformance cases are still staged.

`assessTablePreservation(tree, target)` checks a valid AST 3.0 tree for table fields that a target can carry. The targets are `html`, `markdown`, `plain` and `ansi`. The report lists checked and unchecked features, a count of all findings, and bounded details with JSON pointers into the tree. `complete` is always `false`: the report does not promise to assess non-table content, assets, renderer extensions or host processing.

The shared matrix checks caption association and short captions, table groups, row order, header roles, spans, attributes, widths, alignment, block content in cells and accessibility associations. HTML carries most of these under its table clauses but omits `caption.short`. Markdown can carry some shapes conditionally. Plain and ANSI flatten table structure. An assessment of a conditional feature uses the renderer's behavior on the same tree and options. A feature outside the matrix stays unchecked.

A pipe table can spell a cell with both a `colspan` and a `rowspan` (C2-B-172). Each row below the cell holds one `^` in its first column and one `<` for each other column, so HTML such as `<td rowspan="2" colspan="2">` survives the way to Carve and back:

<!-- carve-sample {"lint":"the engines up to 0.2.5 read the row span mark below a wider cell as text","fmtSkip":"the engines up to 0.2.5 escape the mark"} -->
```crv
| North | < | 1 |
| ^ | < | 2 |
```

```txt
<table>
  <tbody>
    <tr><td rowspan="2" colspan="2">North</td><td>1</td></tr>
    <tr><td>2</td></tr>
  </tbody>
</table>
```

The engines up to 0.2.5 do not read this shape yet. There the `^` is text, and the writer drops the `rowspan` of such a cell and reports it as `field-unspellable`. A list table still has no form for it: the import with `listTable` keeps the `colspan` and reports the lost `rowspan`.

`maxDiagnostics` defaults to 100 and limits the retained details, not the total count. `strictPreservation` refuses with `CarvePreservationError` when the total is positive, even with zero details retained. `renderWithTablePreservation(sourceOrTree, target, options)` returns `{output, diagnostics, preservation}` from one tree. Its output and render diagnostics are those of the target's existing renderer; table findings are additional. A strict refusal returns no output.

This replaces the 0.1 `assessTablePreservation` shape and `carveToPreservationReport` workflow with typed 3.0 paths. The old flat row paths and a claim of full document fidelity do not carry over.

**Specification (external):** [C2-T-074 to C2-T-075](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/restore-capabilities.json).
