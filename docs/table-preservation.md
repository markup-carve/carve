---
description: Assess which table structure survives HTML and text export.
---

# Table preservation reports

carve-js, carve-php and carve-rs ship these calls on their main branches; the released carve-js 0.2.0 does not. The shared conformance cases are still staged.

`assessTablePreservation(tree, target)` checks a valid AST 3.0 tree for table fields that a target can carry. The targets are `html`, `markdown`, `plain` and `ansi`. The report lists checked and unchecked features, a count of all findings, and bounded details with JSON pointers into the tree. `complete` is always `false`: the report does not promise to assess non-table content, assets, renderer extensions or host processing.

The shared matrix checks caption association and short captions, table groups, row order, header roles, spans, attributes, widths, alignment, block content in cells and accessibility associations. HTML carries most of these under its table clauses but omits `caption.short`. Markdown can carry some shapes conditionally. Plain and ANSI flatten table structure. An assessment of a conditional feature uses the renderer's behavior on the same tree and options. A feature outside the matrix stays unchecked.

`maxDiagnostics` defaults to 100 and limits the retained details, not the total count. `strictPreservation` refuses with `CarvePreservationError` when the total is positive, even with zero details retained. `renderWithTablePreservation(sourceOrTree, target, options)` returns `{output, diagnostics, preservation}` from one tree. Its output and render diagnostics are those of the target's existing renderer; table findings are additional. A strict refusal returns no output.

This replaces the 0.1 `assessTablePreservation` shape and `carveToPreservationReport` workflow with typed 3.0 paths. The old flat row paths and a claim of full document fidelity do not carry over.

**Specification (external):** [C2-T-074 to C2-T-075](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/restore-capabilities.json).
