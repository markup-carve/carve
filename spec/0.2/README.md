# Carve 0.2 specification

For existing documents and integrations, see [Upgrading from Carve 0.1](UPGRADING.md) and its [machine-readable upgrade map](data/upgrade-map.json).

This tree holds the specification of Carve 0.2, written fresh from the 0.2 rule set instead of edited from the 0.1 text.
Carve 0.2.0 was released on 4 December 2026. The text of this directory at tag `0.2.0` is normative and changes only by a recorded ruling. [`STATUS.md`](STATUS.md) records its status, provisional parts and freeze candidate history. The reference engine is `carve-js`.
Documents: Syntax blocks (`syntax-blocks.md`, which includes tables), Syntax inline, HTML rendering, AST 2.0, extensions (`extensions.md`), the source-layout sidecar, Writer and fmt, and Includes (`includes.md`, prefix `C2-N-`), which defines include expansion.
The HTML import mapping (`import-html.md`, prefix `C2-M-`) defines how HTML without carriers becomes a tree.
Tooling (`tooling.md`, prefix `C2-T-`) defines the library calls and the command line every engine offers, with its flags, exit codes and reports.
Clause ids in this tree use a new prefix per document, starting with `C2-B-` for the block chapter, so that no 0.1 id is reused with a new meaning.
Every example of the ten documents is also an entry of the [conformance corpus](conformance/README.md), with the clause cases and the refused trees that engines test against; an example marked "unverified" has hand-written expected output.
