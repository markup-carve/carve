# 0.1 test assertions

One file per repo that shipped 0.1 tests. Each row is one assertion group of
the 0.1 release tag (`carve-js` 0.1.17, `carve-php` 0.1.18, `carve-rs` 0.1.14,
`carve` 0.1.14; `satellites.json` holds the other repos, keyed `<repo>:<path>`).

| Field    | Meaning                                                                     |
|----------|-----------------------------------------------------------------------------|
| `file`   | The 0.1 test file. A name in parentheses is a ledger section with no file.  |
| `test`   | The test, case or provider row. `*` stands for the whole file.              |
| `input`  | The first 16 hex digits of the SHA-256 of the 0.1 input, or `null`.         |
| `status` | `ported`, `removed` or `open`.                                              |
| `ref`    | What the status rests on; see below.                                        |

- `ported`: the 0.2 test that pins the assertion, `<repo>:<path>::<test name>`,
  or a case id, `<repo>:<path>#<id>`.
- `removed`: the upgrade-guide line that documents the change,
  `carve:spec/0.2/UPGRADING.md#U-123`, `<repo>:<doc>#<text>` for an engine
  migration guide, or the 0.2 clause that decides the new output when the
  assertion pinned a literal, `carve:spec/0.2/syntax-blocks.md#C2-B-024`.
- `open`: a ticket URL, or one of `not-audited` (no audit yet), `unpinned`
  (holds on 0.2, but no 0.2 test pins it), `undocumented` (changed on purpose,
  no guide line), `unclear` or `unfiled` (a regression without a ticket).

`npm run compat:01` checks that every `ported` and `removed` reference exists,
reading engine files from sibling checkouts (`--engines <dir>` to point
elsewhere, `--no-engines` to skip them). It fails when a file has more `open`
rows than its `baseline.open`. With `--base <ref>` (CI passes the PR base) it
also fails when a row was deleted since that ref, or the open count or a
baseline is higher than there: rows change status, they never disappear, and
the open count only goes down. Lower `baseline.open` in the same
PR that closes rows.

The release workflow runs `--release --version <version>`, which picks its mode
from the version being tagged (default: `package.json`):

- **0.2.3 and earlier: ratchet.** The checks above, with `--base` defaulting to
  the latest tag, or to the commit that added this directory when that tag
  predates it. Open rows pass as long as no file has more than its
  `baseline.open`, no row was deleted and every reference resolves.
- **0.2.4 and later: hard.** Any `open` row fails the release.

The maintainer extended the ratchet through 0.2.3 on 2026-12-18, superseding
[PR #8238](https://github.com/markup-carve/carve/pull/8238). The threshold
is `HARD_FROM` in `scripts/compat-01.mjs`. Prereleases use their base version.

Every confirmed regression requires a separate release decision, even if the
ratchet passes. Publish weekly counts of unpinned assertions, unaudited entries
and unresolved migration failures. On **2027-01-01**, review closure rates and
the remaining satellite inventory to reassess the 0.2.4 gate.

The rows were seeded by `scripts/compat01-seed.mjs` from the 0.1 test-port
audit ledgers. Do not reseed over hand-maintained rows.

## Conservative mechanical resolution

Run `node scripts/compat-01-resolve.mjs` to preview matches, then add `--write`
to apply them and lower the open baselines. The resolver reads 0.1 release-tag
tests from the sibling engine checkouts and current 0.2 tests and conformance
cases. It moves a row only when it can identify a named 0.1 assertion with a
literal input and an exact output assertion, and a named 0.2 pin with the same
input, operation, and output. It does not infer a match from a shared test name,
input hash alone, substring assertion, dynamic value, or another row's status.
Rows without enough evidence stay open for manual audit or a new pin.
