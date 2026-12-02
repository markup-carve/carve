---
title: Playground
description: Live Carve 0.1 preview and exports in your browser.
aside: false
sidebar: false
pageClass: playground-page
---

# Playground

<div class="playground-intro">

Type Carve on the left. The rendered result appears beside the editor. Choose an output tab below the preview to inspect HTML source, Tree JSON, lint findings, formatted source, Markdown, plain text, or ANSI. Processing happens in your browser; the document is not sent to a server.

<div class="playground-notes">

::: details Formatting the source
**Format** rewrites the source with the selected Carve 0.1 engine's canonical writer. **Align tables** pads table columns. The **Formatted source** tab shows added and removed lines before you apply the result. Format and Apply each take one undo step. If the bundled Rust build has no writer, formatting uses the JavaScript engine and says so.
:::

::: details Sharing a document as a link
The share button copies a URL containing the document, selected engine, active output tab, and render options. The fragment is encoded in the browser and is not sent to the site server. Very large documents are refused rather than truncated.

A received link always keeps raw HTML off, even if the sender enabled it. If the bundled Rust engine cannot disable raw HTML or fails to load, a Rust link opens with the JavaScript engine.
:::

::: details Drafts
The playground saves your document in browser storage and restores it on the next visit. A share link in the URL takes precedence over the draft. A draft restored from a link keeps raw HTML off. **Reset to demo** discards the draft and reloads the demo document.
:::

</div>

</div>

<Playground />

## Output tabs and options

**HTML source** shows the generated markup. **Tree JSON** shows the parsed document. **Lint** lists each finding's severity, rule, message, and line and column; click one to select its text in the editor. **Formatted source** shows a line diff and an **Apply** button. **Markdown**, **Plain text**, and **ANSI** export the document. Their headers show the number of constructs the target cannot represent. The ANSI tab displays escape codes as styles.

The **Options** panel controls the feature profile, heading ID style, heading shift, sections, smart typography, and raw HTML. Raw HTML is on for your own documents and off for a received link, where it cannot be turned on. Heading shift uses the JavaScript renderer when Rust is selected because the bundled Rust renderer does not expose that option. The output pane names the engine used for its current tab.

Copy and download buttons in the pane headers save the source as `document.crv` or the active output in its matching format.

## Tools and engines

**Examples** loads a short Carve 0.1 document. **Import** converts Markdown (including GFM), Djot, BBCode, or HTML to Carve; the dialog shows the result and the import diagnostics before you replace the document, and one undo restores the previous text. **Clear** empties the editor; one undo restores it. On narrow screens, these tools and **Reset to demo** move into the **More** menu.

The JS and Rust (WASM) buttons select the in-page engine for HTML and formatting. Tree JSON, lint, Markdown, plain text, and ANSI use the pinned Carve 0.1 JavaScript API. The PHP sandbox link opens a separate site.

## Visual editor

The [Carve visual editor](https://markup-carve.github.io/carve-wysiwyg/) supports direct visual editing while keeping the source available.

## Build-time example

This `.crv` example is rendered during the docs build by `@markup-carve/vite-plugin-carve`.

<DogfoodCarve />

## Engine revision

The playground and documentation examples use [`@markup-carve/carve`](https://github.com/markup-carve/carve-js) at the source revision pinned in `package.json`.
