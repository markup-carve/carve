# Carve 0.1 runtime recorder

This tool records actual public API outputs while the tagged carve-js 0.1.17 tests run unchanged, replays those calls on the built 0.2.1 public API, and writes a proposed data-driven test and ledger patch. It never writes the live ledger.

For a repeatable comparison across ledger revisions, pass `--files path/to/files.json`. This file is a JSON array of distinct `test/*.test.ts` paths. Without it, `--top 20` selects the largest currently open files.

## Setup

1. Check out carve-js tag `0.1.17` in a separate worktree, initialize its pinned `spec` submodule, and run `npm ci` and `npm run build` in that worktree. Its packaging tests need the built distribution.
2. Build the current carve-js `main` checkout with `npm ci` and `npm run build`.
3. From the carve checkout, run:

```sh
node scripts/compat-01-runtime.mjs \
  --old ../carve-js-01 --current ../carve-js \
  --out ../carve-js/test/_compat-trial20 --top 20
```

Use a new empty output directory for each run. The tool copies two temporary Vitest files into the tagged worktree; their `_` prefix keeps them out of commits. The test source is not edited. The tagged suite must pass. If it does not, the tool retains the raw capture and exits without proposing a ledger patch.

## Output

`summary.json` reports the selected open rows, captured assertions and calls, call-level and row-level outcomes, and recording/replay time. `call-results.json` replays every captured public call, including calls whose assertions cannot map to a ledger row. `results.json` includes the old complete output and the 0.2 output for each mapped row. `capture-*.jsonl` holds each observed assertion, its source line, ordinal, value kind, stable serialized value, call index, and public calls. The generated `compat-01-recorder-fixtures.json` uses **only recorded 0.1 outputs** as expectations, with documented AST migration and diagnostic code changes applied before comparison. `compat-01-recorder.test.ts` checks every operation recorded for a row. `carve-js.json` is a proposed ledger patch for rows whose every replay call matches exactly.

For replay, the tool translates the old HTML `listTableForBlockCells` option to `listTable` and lifts the seven supported Markdown `dialect` flags to the 0.2 importer options. Generated fixtures keep both the translated options and the recorded 0.1 options. Unknown dialect flags stay not replayable.

When a separate ledger lane adopts the proposal, it copies the generated test and fixture together into `carve-js/test/` and applies the proposed ledger patch in carve. The generated test has literal case names that match every proposed ledger reference. Its source imports resolve from the output directory; adjust them if you move the test into `carve-js/test/`. Until both files are copied, the patch is only a dry-run artifact and cannot pass the live reference checker.

A row is unmapped if its file, test name, assertion line or input hash does not identify a unique result, or if its identity appears more than once anywhere in the ledger. A matching input hash never substitutes for the test name. A nonstring assertion needs provenance from the exact returned public object; a direct scalar assertion needs a statically identified property of `selectIncludeRegion`. Supported structured routes are migrated AST trees, diagnostics through the documented API mapping, and include-region fields. Diagnostics compare code, message and range; retired 0.1 lint codes use the replacements listed in the 0.2 validation guide. A pure string helper built from `trim`, `split`, `join`, `replace`, `replaceAll`, `map(trim)` and `filter(Boolean)` is replayed only when the transform identifies the old asserted value and a unique public call. A formatter-to-renderer call chain is replayed only when the first input has the ledger hash, its output is exactly the second input, and that second output gives the asserted value. Other helpers, snapshots, copied diagnostic arrays and ambiguous calls stay open. Calls whose 0.1 argument is a tree are recorded but cannot be replayed as source text; they stay open for a separate AST migration check. A `different` result is a measurement, not an automatic ruling: consult the 0.2 upgrade guide and clause cases before labeling it an intended change or a regression.

`removed-proposals.json` gives each `different` row its own ledger anchor, or `null`. `difference.mjs` explains a row from its own 0.1 output, its 0.2 output and its input, never from its test name, and checks every rule against the 0.2 engine: a writer output must read as its input does and must not be refused as unspellable, and a Djot import must read as the djot.js 0.3.2 HTML of its input. A row that no rule explains keeps `null` and stays open. To re-explain an existing recording, or to apply the anchors to the live ledger and lower its open baseline, run:

```sh
node scripts/compat-01-explain.mjs --results ../carve-js/test/_compat-trial20/results.json \
  --current ../carve-js [--write]
```

Review a random sample of the proposals against their clauses before applying them.

To measure the CI cost of the proposed test when the output directory is under the current carve-js `test/` directory, run `npx vitest run test/_compat-trial20/compat-01-recorder.test.ts --maxWorkers=4 --minWorkers=4` from that checkout.
