# carve-wasm (vendored)

Browser build of the Carve 0.2 Rust engine, wrapped by
[carve-wasm](https://github.com/markup-carve/carve-wasm). The Playground loads
this copy only when a visitor selects Rust (WASM). Rendering and formatting
stay in the browser.

To refresh from a carve-wasm checkout at `../carve-wasm`, run:

```bash
npm run sync-carve-wasm
```

The build uses `--no-default-features --features other-renderers` and exports
`toHtmlWithOptions` for the preview and `format` for Format.
The AST JSON, import, lint, report and patch surfaces are omitted.

## Provenance

This copy was built from carve-wasm `release/0.2.0` at
`b7680f40cb05f82ab5e084db85b68ecb68a08a69`, with a local API
compatibility patch and a fix to the slim profile's `other-renderers` feature
gate. The `v0.2.0` release is still a draft. Replace this bundle with one built
from the published tag before the Playground PR is merged.

The source checkout pins carve-rs `9c94a72608331979cb4ffff1c620d5b1db95ab08`.
The 10,927,372-byte `carve_wasm_bg.wasm` is 3,648,368 bytes with gzip (3.48 MiB).
The branch build's `version()` stamp says `0.2 development`; check the tag
build's stamp when replacing this copy.

The sync script remaps source paths in panic locations, so the binary contains
synthetic `/cargo` and `/carve-wasm` paths instead of local build paths.
