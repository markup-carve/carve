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

This copy was built from the published carve-wasm `v0.2.3` tag at
`25e70003064b4b02b67bd8f5f4f591f954ab97c8`, with no local source patches.
The source checkout pins the published `carve-lang` 0.2.3 crate. The
binding reports its package version through `version()`.

The sync script remaps source paths in panic locations, so the binary contains
synthetic `/cargo` and `/carve-wasm` paths instead of local build paths.
