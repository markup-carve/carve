# Closed bug replay seeds

`inputs.json` contains 2,525 distinct source inputs extracted on November 13, 2026 from 3,903 closed bug tickets in the Carve repositories. Each row has a stable content ID, source text, and the tickets that supplied it. The original extraction logic is in `scripts/bug-replay-extract.py`; it accepts an already collected JSON array of tickets and writes the seed manifest. The nightly job does not query GitHub.

`bug-replay-nightly.mjs` adds the 15,100 sources under `tests/upgrade-replay/`, then runs parse, render, format, and lint on all three current engine heads. It checks repeatability, format idempotence, and semantic tree equality after formatting. The check fails on any violation absent from `known-failures.json`. Every known failure row must identify its engine, source ID, check, and cause ticket.

Run locally with built engine checkouts in `engines/`:

```sh
node scripts/bug-replay-nightly.mjs --report=/tmp/bug-replay.json
```
