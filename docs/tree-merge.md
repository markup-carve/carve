---
description: Three-way merge of AST 3.0 trees and the carve merge command.
---

# Three-way tree merge

`mergeTree(base, ours, theirs)` combines two edits of one valid AST 3.0 tree. It returns a typed result. A merge result contains a complete valid tree; a conflict result contains ordered structural conflicts and no partial tree. The inputs are unchanged.

This is separate from `diffTree` and `applyPatch`: JSON Patch transports a change from one tree to another, while three-way merge compares both revisions with their common base. Tree equality follows C2-A-161. A soft break in the tree is a change; a source spelling absent from the tree is not.

## Results and matching

A success has `status: "merged"`, a 3.0 `tree`, and `conflicts: []`. The returned tree has no `pos`, `segments`, `srcByteLength`, source-layout sidecar or annotation-range sidecar, because offsets from either revision would be stale. Surviving host-supplied node `id` values remain in the tree, though they do not appear in written source.

A conflict has `status: "conflicted"`, `tree: null` and a nonempty `conflicts` list. Each conflict has a base-relative RFC 6901 `path`, a typed `reason`, and optional `baseNodeId`, `oursPath` and `theirsPath`. The revision paths locate surviving nodes. The base path for an insertion is the base sibling gap; the final gap uses the base list length. Conflicts follow base structural walk, schema field and insertion-gap order.

Shared, unique node `id` values match nodes across moves. Without those ids, the engine uses only unambiguous exact subtrees and monotone sibling anchors. It does not infer identity from text, an authored `attrs.id`, a generated heading id, a source offset or a path alone. Ambiguous duplicate siblings produce a sequence conflict.

| Change | Outcome |
| --- | --- |
| One side changes a field; the other leaves it alone | Keep the change |
| Both sides make the same change | Keep one copy |
| Different fields change | Combine them |
| Both sides insert different nodes in one gap | Ours, then theirs |
| One side deletes a node the other edits or moves | `delete-edit` |
| Both sides choose different values for one field | `both-changed` |
| One side moves a node away from the gap the other side inserted into | `concurrent-sequence-edit` at the insertion gap |
| Moves or duplicate matching cannot be reconciled | `concurrent-sequence-edit` |
| One host id is reused with incompatible type or parent | `identity-collision` |
| Independent changes make a jointly invalid tree | `result-invalid` at the reader's first failing path |

A resolver callback and conflict markers are outside this first contract. A caller can inspect the conflicts, edit a tree and call `mergeTree` again. The merge does not choose a winner.

## Command line

`carve merge [--json | --keep-layout] BASE OURS THEIRS` reads exactly three source files. A clean merge writes canonical 0.2 Carve to stdout and exits 0. Without `--keep-layout` it does not preserve the spelling of `ours`. `--json` writes the complete merge result as one JSON value followed by a line feed.

`--keep-layout` keeps the spelling of `ours` for every block the merge left alone. The command builds a [source patch](./source-patches) from `ours` to the merged tree and writes `ours` with that patch applied, so padded table cells, comments, line endings and other layout outside the changed blocks stay as they were. Only the changed blocks, and the context the planner needs around them, come out in canonical form:

```sh
carve merge --keep-layout base.crv ours.crv theirs.crv > merged.crv
```

When no safe patch exists, the command writes the canonical merge output as without the switch, still exits 0, and prints one warning line on stderr. Conflicts and errors are reported as without the switch. `--keep-layout` cannot be combined with `--json`, which returns a tree rather than source. The exact bytes of a changed block may differ between engines; every engine's output reads back to the same merged tree.

A library caller gets the same result from `mergeTree`, then `createSourcePatch` with a `parseWithLayout` snapshot of `ours`, then `applySourcePatch`.

A structural conflict exits 1 and starts stderr with `carve[merge-conflict]:`. Plain mode writes no stdout; JSON mode writes the conflict object to stdout. A valid merged tree that the writer cannot spell exits 1 with `carve[writer-refused]:` in plain mode, while JSON mode can return the tree. Unreadable or invalid input and bad flags use status 2. The command accepts neither stdin shorthand nor `--write`.

The staged merge cases cover one-sided and independent edits, insertion order, moves, identity collisions, duplicate siblings, soft breaks, writer refusal, command errors and `--keep-layout` output. All three engines ship `mergeTree` and `carve merge` since 0.2.1; the shared cases are not yet part of the readiness gate.

**Specification (external):** [C2-T-063 to C2-T-065](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [node identity](https://github.com/markup-carve/carve/blob/main/spec/0.2/ast.md#node-identity), [command categories](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#exit-codes), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/merge-source-patch.json).
