---
description: Current implementation choices for Carve 0.2.
---

# Compare implementations

Carve has reference implementations for JavaScript, Rust and PHP, plus a WebAssembly package for browsers and other runtimes. They share the core syntax and expected output, so choose mainly by where your application runs and which integration it needs.

Carve 0.2.0 was released on 4 December 2026. [`carve-js`](https://github.com/markup-carve/carve-js) is the reference implementation. The dated 0.1 conformance and speed measurements below describe 0.1 only.

For exact test runs, corpus accounting, timing method and maintainer commands, see the [comparison methodology](./implementation-comparison-methodology).

## Quick choice

| Implementation | Best fit | Install and API |
|---|---|---|
| **carve-js** | JavaScript and TypeScript applications, Node-based tooling and browser bundlers | [carve-js documentation](https://github.com/markup-carve/carve-js) |
| **carve-rs** | Rust applications, native command-line tools and performance-sensitive services | [carve-rs documentation](https://github.com/markup-carve/carve-rs) |
| **carve-php** | PHP applications, server rendering and PHP editor integrations | [carve-php documentation](https://github.com/markup-carve/carve-php) |
| **carve-wasm** | Browser or non-Rust runtimes that can host WebAssembly, built on carve-rs | [carve-wasm documentation](https://github.com/markup-carve/carve-wasm) |

Start with [Get Started](./get-started) for installation examples. The [ecosystem page](./ecosystem) lists bindings, editors and conversion tools.

## Which version to use today

| Need | Current path |
|---|---|
| Parse, render, format or lint 0.2 | The latest 0.2.x release of your engine and its `carve` command |
| Implement another language | Pin the [0.2 spec](./grammar) and run its [shared corpus](./conformance) |
| Migrate 0.1 documents | Read [Upgrading from 0.1](./upgrade-0-2) and test the reference engine's `upgrade` command |
| Read the older 0.1 documentation | Use the [0.1 site](https://markup-carve.github.io/carve/0.1/) |

## Shared capabilities

Every 0.2 engine offers the library calls and the `carve` commands of the specification, with the same flags, exit codes and reports. An engine may add its own: `carve upgrade` and `carve diff` exist only in carve-js. Their common surface includes:

- parsing Carve and rendering HTML;
- canonical formatting back to Carve with `carve fmt`, and writing Carve from a tree;
- lint, with the same rule ids, severities and meanings;
- AST 3.0 JSON (Carve 0.2.0 writes 2.0), reading and writing, and `carve migrate-ast` for stored 1.x and 2.x trees;
- HTML and BBCode import with `carve import --from html` and `--from bbcode`;
- includes, with `carve flatten` to expand them;
- the built-in URL policy and rendering profiles;
- diagnostics for refused, lossy or degraded operations.

A shared language contract does not require identical package names or framework adapters. Each engine spells a call, a result field and an error by the conventions of its language. Consult an implementation's own documentation for its language-native API.

## Output formats

The 0.2 specification requires HTML, canonical Carve source and AST 3.0. Every engine also offers Markdown, plain text and ANSI export through its library and `carve render --to markdown`, `--to plain` and `--to ansi`, but their output is engine behavior outside the specification. Do not rely on two engines writing the same Markdown or plain text.

If an output cannot express a Carve feature, the renderer follows the [graceful-degradation rules](./graceful-degradation) and reports the loss where the API provides diagnostics.

For importing, the common 0.2 contract is HTML and BBCode import. All three engines also import Markdown, GFM and Djot outside the specification. PHP requires optional packages for these formats. For DOCX, LaTeX, Typst, EPUB and other publishing formats, use a tool described in [Format conversion](./format-bridges).

## Optional features

Standard extensions are designed to behave the same in every engine when enabled, but registration uses each language's normal API style. The extension interface has been frozen since 0.2.1. A 0.2.x release may add standard extensions or host options. Application extensions may exist in only one ecosystem. Check [Optional features and extensions](./extensions) before assuming that a host-specific feature is portable.

## Compatibility expectations

Use the latest compatible release of your chosen implementation. A release may trail a newly accepted language rule even when its development branch has already caught up. For a feature near a release boundary:

1. check the implementation's release notes;
2. test a representative document in your deployment version; and
3. consult the [comparison methodology](./implementation-comparison-methodology) if exact cross-engine status matters.

### Measured 0.2 readiness

The [Carve 0.2 readiness workflow](https://github.com/markup-carve/carve/actions/workflows/next2-readiness.yml) replays the 0.2 conformance corpus, staged files aside, through the `main` heads of carve-js, carve-php and carve-rs on every push to the specification's `main` and every night. Its latest run is the current readiness evidence; an engine regression on these runs shows as a warning in the report, and a red run usually means that the specification data or the runner regressed.

The last per-engine case counts published here were measured on November 20, 2026, against the engines' former `next2` branches. The corpus has grown since, so those counts are dated; the status page of the specification keeps that record under "Engine readiness, 20 November 2026" (linked below).

### Measured on 0.1 engines

On October 25, 2026, the pinned 0.1 engines each passed 3,249 scored core fixtures from 3,056 documents and 69 optional cases of the 0.1 corpus. These count-only runs checked expected output on scored targets; they did not compare unscored targets. They are 0.1 results and say nothing about 0.2.

## Performance

Runtime startup, process invocation and embedding strategy often matter more than parser throughput for small documents. Compare implementations inside your own application rather than treating CLI timings from another machine as a benchmark. See [Performance](./performance) for the measurements Carve publishes and how to read them.

**Specification (external):** [Tooling](https://github.com/markup-carve/carve/blob/main/spec/0.2/tooling.md) (C2-T-001 to C2-T-005), [Writer, out of scope](https://github.com/markup-carve/carve/blob/main/spec/0.2/writer.md#out-of-scope), [Extensions](https://github.com/markup-carve/carve/blob/main/spec/0.2/extensions.md), [Status, engine readiness](https://github.com/markup-carve/carve/blob/main/spec/0.2/STATUS.md#engine-readiness-20-november-2026).
