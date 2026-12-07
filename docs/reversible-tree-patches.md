---
description: Create and replay an offline undo patch over complete AST 3.0 trees.
---

# Reversible tree patches

carve-js, carve-php and carve-rs ship these calls on their main branches; the released carve-js 0.2.0 does not. The shared conformance cases are still staged.

`createReversibleTreePatch(before, after)` returns a version 2 patch with `forward` and `inverse` RFC 6902 lists and SHA-256 fingerprints of both complete encoded trees. The inverse is stored in the patch, so an editor can undo after it has discarded the original tree. The lists may differ between engines; their replayed trees are the contract.

Call `applyReversibleTreePatch(tree, patch, 'forward')` on the before tree or use `'inverse'` on the after tree. The direction is required. The call checks the input fingerprint before replay and the result fingerprint afterward. A stale input, malformed operation or wrong endpoint refuses atomically with `CarveReversiblePatchError` and a JSON pointer. It never gives a partially patched tree. Fingerprints include positions and host identity supplied in the tree.

`summary = summarizeTreeChanges(before, after)` gives typed `added`, `removed`, `moved` and `changed` records with paths and fields. Positions alone create no summary entry. A move without host identity must be unambiguous; duplicate siblings are not guessed. The summary describes the trees, independently of how the JSON Patch operations are grouped. An application can format these records for people in its own language.

For an edit to original Carve bytes, use [source-preserving patches](/source-patches). A reversible tree patch changes a tree, not the source-layout sidecar or authored spelling. The 0.1 AST and FNV patch formats do not replay as version 2 patches.

**Specification (external):** [C2-T-070 to C2-T-073](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/restore-capabilities.json).
