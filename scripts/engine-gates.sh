#!/usr/bin/env bash
# Steps of .github/workflows/engine-gates.yml for one engine ($ENGINE, checked out at $ENGINE_DIR).
#   build            build or install the engine
#   replay <stem>    readiness replay of the engine: <stem>.json (per-case outcomes), <stem>.md, <stem>-report.json
#   sweep sample|all replay the frozen sweep corpus (fixed sample or all of it) and check it: $GATES/sweep.md and sweep.json
set -euo pipefail
carve=$(cd "$(dirname "$0")/.." && pwd)
: "${ENGINE:?}" "${ENGINE_DIR:?}" "${GATES:?}"
case "${1:-}" in
  build)
    case "$ENGINE" in
      js) (cd "$ENGINE_DIR" && npm ci --no-audit --no-fund && npm run build) ;;
      # Dev dependencies carry the Markdown and Djot libraries the importers need. `update`, since the lock file is
      # untracked and a second build may be of a commit with other constraints.
      php) (cd "$ENGINE_DIR" && composer update --no-interaction --no-progress) ;;
      rs) cargo build --manifest-path "$ENGINE_DIR/Cargo.toml" --bin carve
          cargo build --manifest-path "$carve/scripts/next2-readiness-rs/Cargo.toml" ;;
    esac ;;
  replay)
    stem=${2:?}
    start=$SECONDS
    if ! node "$carve/scripts/next2-readiness.mjs" --engines="$ENGINE" --skip-upgrade --skip-import-fixtures --no-baseline --report-only \
      --json="$stem-report.json" --markdown="$stem.md" --baseline-out="$stem.json" > "$stem.log" 2>&1; then
      tail -n 60 "$stem.log"; exit 1
    fi
    echo "readiness replay of $ENGINE: $((SECONDS - start)) s" ;;
  sweep)
    # The full corpus runs in parts: one batch process per part keeps each engine call short.
    sample=--sample=2000 parts=1
    if test "${2:-sample}" = all; then sample= parts=12; fi
    start=$SECONDS
    node "$carve/scripts/sweep-corpus.mjs" cases $sample --parts=$parts --out="$GATES/sweep-cases"
    reports=
    for ((i = 0; i < parts; i++)); do
      if ! node "$carve/scripts/next2-readiness.mjs" --corpus="$GATES/sweep-cases-$i.json" --engines="$ENGINE" --report-only \
        --json="$GATES/sweep-report-$i.json" > "$GATES/sweep-$i.log" 2>&1; then
        tail -n 60 "$GATES/sweep-$i.log"; exit 1
      fi
      reports+=${reports:+,}$GATES/sweep-report-$i.json
    done
    echo "sweep corpus replay of $ENGINE: $((SECONDS - start)) s"
    node "$carve/scripts/sweep-corpus.mjs" check $sample --report="$reports" --engine="$ENGINE" --markdown="$GATES/sweep.md" --json="$GATES/sweep.json" ;;
  *) echo "usage: engine-gates.sh build | replay <stem> | sweep sample|all" >&2; exit 2 ;;
esac
