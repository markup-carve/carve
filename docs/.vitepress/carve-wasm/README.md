# carve-wasm (vendored)

Browser build of the Carve 0.2 Rust engine, wrapped by
[carve-wasm](https://github.com/markup-carve/carve-wasm). The Playground loads
this copy only when a visitor selects Rust (WASM). Rendering and formatting
stay in the browser.

To refresh from a carve-wasm checkout at `../carve-wasm`, run:

```bash
npm run sync-carve-wasm
```

The sync script runs the source repository's `npm run build` and copies its
full web entry and shared WASM payload. The root entry forwards to the web
entry so existing Playground imports stay stable. The Playground calls
`toHtmlWithOptions` for the preview and `format` for Format.

## Provenance

This copy was built from the published carve-wasm `v0.2.0` tag at
`fda277b72094be933e41f19761cca63dff1698d8`, with no local source patches.
The source checkout pins the published `carve-lang` 0.2.0 crate. The
11,848,832-byte `carve_wasm_bg.wasm` is 3,925,215 bytes with gzip (3.74 MiB).
The released binding's `version()` API still returns `0.2 development`.

The sync script remaps source paths in panic locations, so the binary contains
synthetic `/cargo` and `/carve-wasm` paths instead of local build paths.
