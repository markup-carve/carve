# Tree builders (staged)

A host that generates documents, such as a report export or a server-built page, can build the tree with twelve small functions instead of the typed node constructors. The builders are the same in carve-js, carve-php and carve-rs, spelled in each language's casing (C2-T-082). They ship since 0.2.2. In PHP they are methods of `MarkupCarve\Carve\Ast\TreeBuilder`. They return the engine's ordinary typed nodes, so the result goes straight into `write`, `render` or any other call that takes a tree.

```ts
import { bulletList, codeBlock, emphasis, heading, link, listItem, paragraph, strong, table, write } from '@markup-carve/carve'

const source = write({
  type: 'document',
  astVersion: '3.0',
  children: [
    heading(1, 'Monthly report'),
    paragraph(['Totals for ', strong('November'), ', see ', link('https://example.com/r', 'details'), '.']),
    bulletList([listItem('Revenue up'), listItem('Costs flat')]),
    table([['Region', 'Sales'], ['North', '12'], ['South', '9']], { header: true }),
    codeBlock('total = 21', 'py'),
  ],
})
```

`source` is then:

````crv
= Monthly report

Totals for *November*, see [details](https://example.com/r).

- Revenue up
- Costs flat

|= Region |= Sales |
| North | 12 |
| South | 9 |

```py
total = 21
```
````

## The builders

| JavaScript and PHP | Rust | Takes | Builds |
|---|---|---|---|
| `text` | `text` | a string | a text node |
| `emphasis` | `emphasis` | inline children | emphasis |
| `strong` | `strong` | inline children | strong |
| `code` | `code` | a string | a code span |
| `link` | `link` | a URL and inline children | a link |
| `paragraph` | `paragraph` | inline children | a paragraph |
| `heading` | `heading` | a level from 1 to 6 and inline children | a heading |
| `listItem` | `list_item` | block children | a list item |
| `bulletList` | `bullet_list` | list items, optionally `spacing` | a `-` list |
| `orderedList` | `ordered_list` | list items, optionally `start` and `spacing` | a numbered list |
| `table` | `table` | rows of cells, optionally `header` | a table |
| `codeBlock` | `code_block` | the code text, optionally a language | a code block |

Inline children are a list of inline nodes and strings, or one string; a string becomes a text node. A list item takes block nodes and strings, and a string there becomes a paragraph. `spacing` is `tight` (the default) or `loose`. A table with `header: true` puts its first row in the table head. A code block gets a final line feed when its text has none.

A builder checks only the types of its arguments. The writer escapes text that would otherwise read as markup, so `paragraph('- not a list')` is written `\- not a list`. Validation happens where the tree is used: `write`, `render` and `validateTree` refuse an invalid tree as they would any other.

## Conformance

The shared cases are in `spec/0.2/conformance/builders.json`: each gives the builder calls, the tree they build and the source `write` gives for it (C2-T-083). They are staged until every engine passes them.
