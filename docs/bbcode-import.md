---
description: Import forum BBCode through the shared Carve 2.0 document result.
---

# BBCode import

The staged 0.2 contract requires every engine to accept `importDocument(input, { from: 'bbcode' })` (or its language's spelling) and `carve import --from bbcode`. The engine ports and pins have not yet completed this contract, so current releases may differ from the behavior below. The required result contains a validated 2.0 `document`, canonical Carve `source`, importer and writer `diagnostics`, and an optional suppressed count. Rust will use `import_document`; it has no separate `bbcode_to_carve` adapter.

Balanced `b`, `i`, `u`, `s`, link, image, code, quote, list and table tags map to 2.0 nodes. `code`, `c`, `icode` and `noparse` keep nested tag-looking text literal. Styling wrappers preserve visible content and report dropped styling. An unknown tag keeps visible content and reports its mapping loss. A stray closer or unclosed known opener stays literal, brackets included; void `hr` and list-item `[*]` are the exceptions. The mapping table lists the supported names.

The importer accepts up to 262,144 UTF-8 bytes and does not return a partial tree on refusal. It normalizes line endings and NUL text under the foreign-input rules. `strictLosses`, `allowLosses` and `maxLosses` have their common meanings. For a loss-free result, parsing `source` reads back as `document` under the writer's tree equality. A reported writer loss may change readback: an image without known alt becomes empty alt in source and reports `image-alt-unknown`. That loss alone does not fail import with strict losses off (C2-T-034). A writer refusal returns no source-only success.

**Specification (external):** [C2-T-076 to C2-T-079](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md#library), [writer losses](https://github.com/markup-carve/carve/blob/main/spec/0.2/writer.md), [BBCode mapping](https://github.com/markup-carve/carve/blob/main/spec/0.2/data/bbcode-import.json), [staged cases](https://github.com/markup-carve/carve/blob/main/spec/0.2/conformance/restore-capabilities.json), [shared import fixtures](https://github.com/markup-carve/carve/tree/main/spec/0.2/conformance/import/bbcode).
