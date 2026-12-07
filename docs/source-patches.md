---
description: Version 2 source patches for safe, narrow edits to Carve source.
---

# Source-preserving patches

A tree edit often needs a small source edit. Carve 0.2 specifies `createSourcePatch`, `applySourcePatch` and `formatSourcePatch` for that job. They use a version 2 patch guarded by SHA-256, with UTF-8 byte ranges. They do not reuse the 0.1 FNV patch format.

## Create a patch from a tree edit

`createSourcePatch(snapshot, targetTree)` takes a `SourceSnapshot` containing the source, tree and layout from one `parseWithLayout` run. The layout and tree must belong to those exact bytes. A host may add a valid optional `carve.identity` declaration and ids to the parsed tree before making the snapshot, without changing its layout or any other tree field. The target is a valid 2.0 tree.

The result is `Ready` with a patch, or `Unresolved` with ordered diagnostics and no applicable patch. A ready patch is returned only after its complete edited source parses back as the target under the snapshot's parse and extension context. Readback carries host identity from the snapshot under C2-A-227 and compares the trees under C2-A-162; that equality skips source geometry. A writer loss such as `field-unspellable` or `structure-unspellable` refuses the patch atomically.

The planner uses host identity and unambiguous structure to find changed nodes, then source positions and layout ranges to locate safe edit islands. It copies bytes outside those islands exactly, including BOM, CRLF, comments, tabs and noncanonical spelling. If a local edit would change parsing elsewhere, the island can expand to a parent. It checks the whole candidate after the writer's ordered escape repair. This is safe minimality, not a promise of the globally shortest diff or identical edit boundaries in every engine. A failed narrow plan does not silently become a full-document rewrite.

## Version 2 patch

The version 2 JSON schema describes the wire shape. A patch has `version: 2`, `sourceFingerprint`, `sourceBytes`, `targetTreeFingerprint` and ordered `edits`. Fingerprints have the `sha256:` form of C2-T-046. Each edit is a half-open range in the original UTF-8 bytes with `startByte`, `endByte` and a UTF-8 text `replacement`. Separate safe changes can be separate edits. An unchanged result has an empty list.

`applySourcePatch(source, patch)` checks the version, original byte count and source fingerprint before any edit. It then checks order, overlap, bounds and UTF-8 boundaries. Two insertions at one offset are refused as ambiguous. A stale or malformed patch throws `CarveSourcePatchError` with a stable `reason` and a `path` into the patch, empty for stale source. No partial source is returned.

Untouched bytes are copied exactly, including ill-formed bytes in byte input. Text input returns text; byte input returns bytes. Applying a patch does not parse the result or normalize line endings. `targetTreeFingerprint` identifies the requested target tree exactly as supplied, including identity and source geometry. A caller with the snapshot verifies readback by reparsing with identity carried from the snapshot and comparing under C2-A-162. The exact fingerprint of a plain reparse is not this equality check.

## Patch the formatter's output

`formatSourcePatch(source, options)` makes a version 2 patch whose application gives `format(source, options)` byte for byte. It uses the same `alignTables`, `normalize` and extension behavior as `format`. When the writer refuses to preserve structure, it returns `Unresolved` with the formatter's diagnostics and no applicable edits. This is the 0.2 path for a reviewable formatter change; it is not the 0.1 upgrade tool.

## Related tools

`diffTree` and `applyPatch` exchange RFC 6902 JSON Patch over trees, not source bytes. `mergeTree` combines concurrent trees with a common base; see [Three-way tree merge](/tree-merge). A source-layout sidecar is valid only for the tree it came from. After a structural edit, `createSourcePatch` uses the original snapshot and the new target instead of passing the old sidecar to `write`.

The reference engine's editor session has UTF-16 UI ranges and stable session identities. Version 2 source patch ranges use UTF-8 bytes. Hosts convert offsets explicitly when bridging the two.

The 74 staged clause cases include narrow edits, separated edits, multibyte offsets, CRLF, BOM, tables, stale fingerprints, invalid boundaries and formatter refusal. Engine ports materialize and run these cases before they join the shared readiness gate.

## From 0.1

| 0.1 | 0.2 |
| --- | --- |
| `createSourcePatch(source, replacement, kind, code)` | `createSourcePatch(snapshot, targetTree)` with verified tree readback |
| FNV-1a version 1 patch | SHA-256 version 2 patch; rebuild against the current source |
| `applySourcePatch` with old wire shape | `applySourcePatch` with version 2 ranges and atomic precondition checks |
| `carveToCarvePatch` | `formatSourcePatch`, with the 0.2 formatter's loss diagnostics |
| Optional partial suggestions | `Unresolved` diagnostics, never applicable partial edits |

**Specification (external):** [C2-T-066 to C2-T-069](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [source layout](https://github.com/markup-carve/carve/blob/main/spec/0.2/source-layout.md), [writer refusal](https://github.com/markup-carve/carve/blob/main/spec/0.2/writer.md), [version 2 patch schema](https://github.com/markup-carve/carve/blob/main/spec/0.2/data/source-patch.schema.json), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/merge-source-patch.json).
