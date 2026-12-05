# Typography for editor trees

`smartTypographyTree` applies smart quotes, dashes and ellipses to prose already held in a document tree. Call it when an editor supplies text directly rather than Carve source. It returns a new tree; the input stays unchanged.

```ts
import { smartTypographyTree, write } from '@markup-carve/carve'

const transformed = smartTypographyTree(document, { locale: 'de' })
const source = write(transformed)
```

A paragraph containing `"Hallo" -- sagte er...` becomes `„Hallo“ – sagte er…`. The returned tree holds literal glyphs, so `write` and exports retain them even when the render option `smartTypography` is false. Repeating the call does not change its result.

The transform reads prose text in nested blocks and inline slots. It leaves code, raw content, math, autolinks, link destinations, URLs and attributes alone. It does not insert spaces before units; `45 kW` stays as typed. Unknown locales fall back to English, following the `carve.smartQuotes` locale rule.
