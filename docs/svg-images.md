---
description: "The img fence: rendering a sanitized inline SVG from a source block, and the bypasses it blocks."
---

# SVG Images

The standard `imgFence` extension renders an SVG image from SVG source written in a fenced block. The extension sanitizes the SVG and writes it as a sandboxed `<img>`, so the source block becomes a picture instead of a listing. It is the safe way to put SVG on a page without raw HTML, which 0.2 escapes by default.

`imgFence` is an extension: it is off by default, and the site or tool that renders your page decides whether to turn it on. If your page shows the SVG source as a code block instead of a picture, the feature is not turned on there. See [Enabling](#enabling).

<!-- carve-example {"extensions":["imgFence"]} -->
::: compare
````crv
{alt="Check mark"}
```img
<svg viewBox="0 0 24 24" width="48" height="48"><path d="M4 12l6 6 10-12" fill="none" stroke="#3c8772" stroke-width="3"/></svg>
```
````

```html
<img src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20width%3D%2248%22%20height%3D%2248%22%3E%3Cpath%20d%3D%22M4%2012l6%206%2010-12%22%20fill%3D%22none%22%20stroke%3D%22%233c8772%22%20stroke-width%3D%223%22%2F%3E%3C%2Fsvg%3E" alt="Check mark">
```
:::

The fence names are `img` and `image`. `svg` and `xml` are deliberately not claimed, so you can still show and highlight SVG source with those names.

## Linking an SVG file instead

When the SVG is a trusted file of its own, an ordinary image reference is simpler and needs no extension:

```crv
![Diagram of the process](process.svg)
```

The site's URL rules decide which image addresses are allowed, and the file is delivered like any other image.

## How the image is written

The extension percent-encodes the sanitized SVG into a `data:image/svg+xml` URL on the `src` of one `<img>`. It always adds the standard SVG namespace to the root element.

The browser sandboxes an SVG loaded through `<img>`: no script runs, no external resource is fetched, and the image cannot touch the surrounding page. This holds whatever the sanitizer lets through, which makes the sandbox the strong boundary for untrusted input.

Put the attributes on the line above the fence:

- `alt` supplies the image's alternative text. Without it the image writes `alt=""`, which marks it as decorative, even when the SVG has a `<title>`.
- An id, classes and other attributes are written on the `<img>`.

<!-- carve-example {"extensions":["imgFence"]} -->
::: compare
````crv
{#ok .icon}
```img
<svg viewBox="0 0 24 24" width="32" height="32"><circle cx="12" cy="12" r="10" fill="#e8a33d"/></svg>
```
````

```html
<img src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%2024%2024%22%20width%3D%2232%22%20height%3D%2232%22%3E%3Ccircle%20cx%3D%2212%22%20cy%3D%2212%22%20r%3D%2210%22%20fill%3D%22%23e8a33d%22%2F%3E%3C%2Fsvg%3E" alt="" id="ok" class="icon">
```
:::

## No inline SVG

By default the image is a sandboxed `<img>`, so page CSS such as `currentColor` or dark mode does not reach inside it. An `{inline}` flag on the attribute line does not change that: it is written on the `<img>` as an ordinary attribute and has no effect, unless a carve-js host turns on `allowInline` (see below).

<!-- carve-example {"extensions":["imgFence"]} -->
::: compare
````crv
{inline}
```img
<svg viewBox="0 0 4 4"><rect width="4" height="4"/></svg>
```
````

```html
<img src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20viewBox%3D%220%200%204%204%22%3E%3Crect%20width%3D%224%22%20height%3D%224%22%2F%3E%3C%2Fsvg%3E" alt="" inline="">
```
:::

An `<img>` never takes the page's colors or dark mode, whatever its source. For icons that must follow them, use separate light and dark image files, a CSS mask, or ask the site owner for a dedicated extension.

::: info Changed in 0.2
In 0.1 the extension also had an opt-in inline mode (`allowInline` plus `{inline}`) that wrote a live `<svg>` into the page. In 0.2 it is an optional library setting that an engine may offer, off by default. carve-js has it: `imgFence({ allowInline: true })` writes the sanitized SVG of an `{inline}` fence into the page without the `<img>` sandbox. The page's CSS then reaches the SVG, and its ids can clash with others on the page, so use it only for trusted documents. After 0.2.3, carve-js writes an `alt` text as `role="img"` and an `aria-label` on the `<svg>`; 0.2.3 leaves it out.
:::

## Security

The sanitizer is part of the extension, and it is trusted. It removes unsafe elements together with their content, and removes unsafe attributes. It then accepts only a single well-formed SVG root that it can reduce to a bounded image with no scripts, no event attributes, no active or external references, and no foreign content.

<!-- carve-example {"extensions":["imgFence"]} -->
::: compare no-render
````crv
```img
<svg><script>alert(1)</script><foreignObject><p>x</p></foreignObject><a href="javascript:x"><rect width="4" height="4" onclick="y()"/></a></svg>
```
````

```html
<img src="data:image/svg+xml,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%2F%3E" alt="">
```
:::

The script, the foreign HTML content and the `javascript:` link are gone, and what is left is an empty image. The encoded URL may be at most 8 MiB long.

::: info For integrators
Only the extension's own sanitized result may use a `data:` URL, and only on that one `<img>`. A `data:` URL you write in an ordinary image or link is still checked by the site's URL rules, and content profiles and attribute filters still apply. See [Security](./security).
:::

## When the SVG cannot be used

A body that is not a single well-formed SVG element, or one the sanitizer cannot make safe, becomes the plain code block. It is never blank and never written as raw HTML. The render reports `extension-renderer-failed`, so the site's tools can find the block.

<!-- carve-example {"extensions":["imgFence"]} -->
::: compare no-render
````crv
```img
not an SVG image
```
````

```html
<pre><code class="language-img">not an SVG image
</code></pre>
```
:::

Without the extension, every `img` fence is that code block. Because the image is a self-contained `data:` URL, it needs no network and works offline and in static renders.

## Enabling

On the command line, name the extension for each fence name you want, `carve.imgFence.img` and `carve.imgFence.image`:

```sh
carve render --extensions '["carve.imgFence.img", "carve.imgFence.image"]' page.crv > page.html
```

In JavaScript, register the `imgFence` factory from `@markup-carve/carve/extensions`:

```js
import { render } from '@markup-carve/carve'
import { imgFence } from '@markup-carve/carve/extensions'

const html = render(source, imgFence())
```

Combine it with other extensions through `withExtensions(imgFence(), ...)`. For other engines, see their extension documentation and [Optional Features and Extensions](./extensions).

**Specification (external):** [Extensions](https://github.com/markup-carve/carve/blob/main/spec/0.2/extensions.md) (the `imgFence` extension, C2-X-059, C2-X-060 and C2-X-090), [HTML output](https://github.com/markup-carve/carve/blob/main/spec/0.2/html.md) (URL sinks, C2-H-159) and [links and images](https://github.com/markup-carve/carve/blob/main/spec/0.2/syntax-inline.md#links-and-images).
