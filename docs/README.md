# Carve documentation source

This directory contains the VitePress documentation for the Carve site. These pages describe Carve 0.2. The normative text of a release is `spec/0.2/` at its tag, such as `0.2.3`; [current source](https://github.com/markup-carve/carve/tree/main/spec/0.2) and [STATUS.md](https://github.com/markup-carve/carve/blob/main/spec/0.2/STATUS.md) are available on `main`. The status page records the release and candidate history. The published site root serves 0.2; the [0.1 site](https://markup-carve.github.io/carve/0.1/) remains available at `/carve/0.1/`.

## Build locally

Use the Node version in `.nvmrc` and run:

```bash
npm ci
npm run docs:build
```

The site uses VitePress frontmatter, containers and components, so some source pages do not render fully on GitHub. `docs/experiments/` and `docs/case-study/` are historical. The 0.1 grammar and generated corpus remain on the `0.1` branch; [grammar.md](grammar.md) maps the 0.2 documents.

## Writing pages

Use plain language for authors. Define a term at first use, distinguish parsing, formatting, rendering and importing, and link a 0.2 rule to `spec/0.2/` on `main`. Check Carve examples with the reference engine's `carve` lint, format check and render commands. Keep measured results tied to a version, commit and method. This README is excluded from the VitePress build.
