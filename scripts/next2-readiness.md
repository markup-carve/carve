# Carve 0.2 engine readiness gate

`next2-readiness.mjs` replays the 0.2 clause cases, examples and tree fixtures through the JavaScript, PHP and Rust 0.2 engines, and the 0.1 conformance pack and examples through the JavaScript upgrade path. It compares the outcome with `next2-readiness-baseline.json`.

## What fails the job

The baseline stores, for every case key (`area/kind/id`), a fingerprint of everything the runner feeds an engine and compares against: the case without its prose fields (`why`, `summary`, `clauses`, ...) plus the message templates of the lint rules the case expects. It also stores each engine's non-passing cases.

Each case falls in one class:

- **Regression**: the key and fingerprint match the baseline and the case now does worse (pass to fail, pass or fail to unsupported). This fails the job.
- **Expected gap**: the case is new, or its fingerprint changed (the PR changed its input or expected output), and it does not pass. Reported, never failing.
- **Known failure**: unchanged and still failing as in the baseline. Reported.
- **Newly passing**: unchanged and better than the baseline. Reported; advance the baseline to keep it.

Expected gaps are split into those listed in the "Engine gaps" sections of `spec/0.2/STATUS.md` (by case id, or by a clause id the case cites) and unlisted ones. An unlisted gap is a prompt to add the case to STATUS.md or to fix the case.

Upgrade replay sources are grouped by file. A newly blocked source is a regression only when its file is unchanged since the baseline.

Each blocked upgrade source gets a class (carve#6163, carve#6164):

- **(b) tool defect**: the upgrade threw, or a `rewrite` or `escape` row of `spec/0.2/data/upgrade-map.json` is cited on the line of the residual mismatch.
- **(d) unmapped**: no row explains the difference.
- **(a) report row**: only `report` or `none` rows are cited on the mismatch line; a person decides.
- **(c) malformed 0.1 source**: the frozen 0.1 lint reports a rule from `next2-readiness-malformed.json` on the mismatch line, on a cited `rewrite` or `escape` row line, or anywhere in a source with no mapped row.

Only real example sources (`tests/upgrade-replay/examples/`) in (b) or (d) count against the carve-js upgrade bar. The report splits example and generated-pack sources by all four classes. Every source stays in the regression gate: a blocked source of an unchanged file that moves from (a) or (c) to (b) or (d) is a regression too.

The gate also imports every case that `spec/0.2/conformance/import/manifest.json` lists under `expectedFails` and compares it as the import fixtures' README states. An entry that its engine passes fails the job in every mode, `--report-only` included; remove it from the manifest. An entry that carve-php needs only on older PHP or `league/commonmark` versions is named in `next2-readiness-import-fixtures.mjs`. A fixture that fails without an entry is left to the engine's own runner.

Aggregate counts, per-rule catalog percentages and lint agreement are reported in the summary but do not fail the job: adding a case moves them without anything regressing.

Catalog rows with status `obsolete` or `void` remain in the historical data but are excluded from the shared trigger denominator. The report counts them separately as "Excluded: obsolete/void". The job fails if an engine emits either kind on a clause case. A rule with status `engine-local`, such as the C2-W-133 `writer-refused` repair guard, is counted separately and verified by engine implementation tests; the shared document budget of C2-W-133 also has the clause cases CC-1492 and CC-1493. A clause case with `engineLocal` (`spec/0.2/conformance/README.md`) is replayed like any other; a pass counts as a pass, any other outcome goes to the engine-local column, never to the gaps, the known failures or the regressions. CC-1493 expects no refusal when a writer reparses each quote once per C2-W-088 round and escapes every opener of each reported kind in that round; C2-W-133 permits other repair strategies to spend a different amount of the budget.

## Extensions

The report ends with a section "Extensions": the standard extension corpus `spec/0.2/conformance/extensions.json` and runner regression cases, pass, fail and unsupported per engine and extension, and the cases each engine does not pass. Extension cases count toward Engine ready and are gated per case against the baseline like every other case: an unchanged extension case that does worse is a regression, a new or changed one that does not pass is an expected gap. A change to the message template of a rule an extension case expects changes that case. Without a baseline comparison (`--extensions-only`, or no baseline file) any failing or unsupported extension case fails the job. The JSON report keeps the HTML an engine wrote for each failing case. `--extensions-only` replays those extension cases, without the baseline comparison and the upgrade replay.

## Which engines are replayed

- **Pull requests** (`baseline` mode) replay the engine commits named in `engineHeads` of the baseline, so a red run means this PR regressed spec data, a generator or the runner.
- **Pushes to next2** run `baseline` mode and also `heads` mode on the engine next2 heads. In `heads` mode a regression is an engine regression; on pushes and the daily schedule it is reported as a warning, not a failure.
- **Manual runs** (`workflow_dispatch`) replay the given engine refs, for example `refs/pull/N/head` of an engine PR, and fail on any regression.

Every run uploads `_readiness-baseline.json`, the baseline it would write.
The report header names the exact JavaScript, PHP and Rust commits used for replay.

For a locally prepared run, use `npm --prefix scripts run readiness:next2 -- --prepared` after building the engines. The runner checks that each engine HEAD contains the commit recorded in the baseline before replay. It deepens a shallow checkout when needed, then stops with the engine and both commits if the checkout is older or its history still cannot prove ancestry. Check out `next2` or run without `--prepared` to fetch and build fresh engines. The same check applies when running `node scripts/next2-readiness.mjs --prepared` directly.

## Advancing the baseline

```sh
npm --prefix scripts run readiness:next2 -- --write-baseline
```

This fetches and builds the engine next2 heads, replays them and writes the baseline. It refuses to write over a regression; `--force` overrides that, with the reason in the commit message. A spec PR that adds or changes cases may advance the baseline in the same PR, so the new expectations become the comparison point. `--baseline-heads` replays the engine commits the baseline names instead of next2.

## Published per-area numbers

The JSON report holds `kindCounts`: pass, fail and unsupported per engine and `area/kind`. `conformance-numbers.yml` replays the engine main heads each day (and on pushes to main that change the runner or the corpus), turns that report into per-area pass rates with `conformance-publish.mjs`, and pushes `conformance.json` and the badge JSON to the `conformance-data` branch. The docs deploy copies them into `docs/public/` and the table of `docs/conformance.md`. A runner kind `conformance-publish.mjs` does not map to an area stops the publish, so a new kind is placed on purpose.

`node scripts/conformance-areas.mjs` prints the table from the latest published `conformance.json`; `--file=<path>` reads a local copy.

## Engine CI options

`.github/workflows/engine-gates.yml` (see `docs/conformance.md`, "Engine CI gates") runs this script for one engine:

- `--engines=php` replays only the named engines. The JavaScript modules load only when `js` is named. `--write-baseline` needs all three.
- `--skip-upgrade` leaves out the upgrade replay.
- `--skip-import-fixtures` leaves out the check of the listed import failures, since an engine pull request cannot edit the manifest. `conformance-numbers.yml` passes it too, so a listed case that passes does not stop the published numbers.
- `--no-baseline` skips the comparison with `next2-readiness-baseline.json`; `conformance-ratchet.mjs` compares two replays instead.
- `--corpus=<file>` replays a case list, such as the sample `scripts/sweep-corpus.mjs cases` writes, and writes only the non-passing cases with their output.

Case fingerprints are taken before the replay, so they do not depend on which engines ran.
