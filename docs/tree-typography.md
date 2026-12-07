# Typography for editor trees (staged)

carve-js, carve-php and carve-rs ship this call (Rust: `smart_typography_tree`). Its shared conformance cases for C2-T-061 are still staged.

`smartTypographyTree` applies smart quotes, dashes and ellipses to prose already held in a document tree. Call it when an editor supplies text directly rather than Carve source. It returns a new tree; the input stays unchanged.

```ts
import { smartTypographyTree, write } from '@markup-carve/carve'

const transformed = smartTypographyTree(document, { locale: 'de' })
const source = write(transformed)
```

A paragraph containing `"Hallo" -- sagte er...` becomes `„Hallo“ – sagte er…`. Annotation-range sidecars are separate from the tree; recalculate their offsets after transformed text changes them. The returned tree holds literal glyphs, so `write` and exports retain them even when the render option `smartTypography` is false. Repeating the call does not change its result.

The transform reads prose text in nested blocks and inline slots. It leaves code, raw content, math, autolinks, link destinations, URLs and attributes alone. It does not insert spaces before units; `45 kW` stays as typed. A locale first takes its exact row, then its language row, then English, as `carve.smartQuotes` does. Pass `extensions` when a tree needs registered extension definitions for validation.
