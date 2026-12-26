---
description: Map Carve code block attributes to a syntax highlighter, and highlight instructional diffs with Shiki.
---

# Code highlighting

Carve writes a code block as `<pre><code class="language-…">` and leaves highlighting to the site. Authors set line numbers, highlighted lines and diff marks as attributes on the line above the fence; [Blocks and Attributes](./blocks-and-attributes#code-blocks) shows the source side. This page is for the people who wire a highlighter to that output.

## Line options

The renderer writes `.line-numbers`, `data-line-start` and `data-highlight` onto the `<pre>` as it writes any attribute, and does not check them. On a block with a caption they stay on the `<pre>`, while its other attributes go on the `<figure>` around it. A `data-line-start` that is not a whole number, such as `auto`, reaches the `<pre>` as written; treat it as a start of 1.

Common highlighters name these options differently. An adapter in your site maps them:

| Highlighter | Reads |
| --- | --- |
| Prism | `data-start` and `data-line` on `<pre>` |
| reveal.js | `data-line-numbers` on `<code>` |
| Pygments, pymdownx | `linenums` and `hl_lines` |
| Torchlight | `lineNumbersStart` |
| Shiki | `lineOptionsTransformer(node.attrs)` from `@markup-carve/carve-grammars/shiki/line-options`; create one per block |

A site that highlights through the `codeBlockRenderer` render option finds them in the node's `attrs`, also for a block with a caption. [Static output recipes](./static-rendering-recipes#highlight-code-blocks) shows a complete `codeBlockRenderer`.

How highlighting, diff and focus marks look is up to the site, not Carve syntax. Torchlight reads annotations inside the code, so the signal lives in the code body and the fence line stays `lang "header" [label]`:

````crv
```php
$safe = clean($in);   // [tl! highlight]
$old  = legacy();     // [tl! --]
$new  = modern();     // [tl! ++]
```
````

## Instructional diffs with Shiki

A `{.diff}` class above a language fence asks for each line's leading `+`, `-` or space to be drawn as a diff marker while the code keeps its language highlighting. Carve writes `<pre class="diff"><code class="language-js">`, or, when the fence has a caption, `<figure class="diff">` around a plain `<pre>`. A site has to check both shapes.

Sites using Shiki can use the browser-safe transformer and baseline CSS from [`@markup-carve/carve-grammars`](https://github.com/markup-carve/carve-grammars):

```js
import { diffCodeTransformer } from '@markup-carve/carve-grammars/shiki/diff'
import '@markup-carve/carve-grammars/shiki/carve.css'
```

For each code block whose `<pre>`, or the `<figure>` directly around it, has the `diff` class, create a fresh transformer and pass it with the fence language:

```js
const language = [...code.classList]
  .find((name) => name.startsWith('language-'))
  ?.slice('language-'.length)

const isDiff = pre.classList.contains('diff')
  || pre.parentElement?.matches('figure.diff')

const transformers = isDiff
  ? [diffCodeTransformer()]
  : []

const highlighted = highlighter.codeToHtml(code.textContent, {
  lang: language,
  theme: 'github-light',
  transformers,
})
```

The transformer removes the first marker character before language tokenization, then restores it as a `.diff-marker` span and gives added and removed lines the classes `diff add` and `diff remove`. The baseline CSS colors that span and the line background; it does not draw a second marker.

**Specification (external):** [code and raw content](https://github.com/markup-carve/carve/blob/main/spec/0.2/html.md#code-and-raw-content).
