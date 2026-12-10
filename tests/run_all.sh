#!/usr/bin/env bash
# Runs the tests from the repo root. Needs: python3, playwright + chromium (see test_pages.py). The grouping lives in tests/gruppen.json only.
#   bash tests/run_all.sh              core run (default): lib/, hub, server, chat, dashboard, models, configurations, backup, handbook, help, rules; not the function tests of the single tools
#   bash tests/run_all.sh tool <id>    only the tests of one tool (ids: python3 tests/gruppen.py ids), for example: tool inciheinz
#   bash tests/run_all.sh all          everything (required before milestones and after changes to the foundation)
#   bash tests/run_all.sh <word>       only tests whose name contains <word> (while working, for example: update, mode, speed)
# Before a push: the core run and the tests of every touched tool; if the foundation is touched: all (docs/agent/UEBERGABE.md).
# HEINZ_SHARDS=<n> sets the number of parallel shards for the page tests (default: number of processor cores, at most 4).
# HEINZ_JOBS=<n> limits how many test files run at the same time (default: all at once; on 2 cores a run of "all" needs HEINZ_JOBS=3, otherwise timeouts show up as false failures).
cd "$(dirname "$0")/.."

GRUPPE=kern
case "$1" in
    "") ;;
    kern|all) GRUPPE="$1" ;;
    tool)
        GRUPPE="$2"
        if [ -z "$GRUPPE" ] || ! python3 tests/gruppen.py ids | grep -qx "$GRUPPE"; then
            echo "usage: bash tests/run_all.sh tool <id>   ids: $(python3 tests/gruppen.py ids | tr '\n' ' ')"; exit 2
        fi ;;
    *)
        python3 -m unittest discover -s tests -p "test_*.py" -k "$1"
        exit $? ;;
esac
echo "Test group: $GRUPPE"

SHARDS="${HEINZ_SHARDS:-$(nproc 2>/dev/null || echo 2)}"
[ "$SHARDS" -gt 4 ] && SHARDS=4
[ "$SHARDS" -lt 1 ] && SHARDS=1
[ "$GRUPPE" != kern ] && [ "$GRUPPE" != all ] && SHARDS=1   # a tool has only a few page tests
LOG="$(mktemp -d)"
pids=(); names=()
start() {
    name="$1"; shift
    while [ "$(jobs -rp | wc -l)" -ge "${HEINZ_JOBS:-9999}" ]; do sleep 1; done
    ( "$@" > "$LOG/$name.log" 2>&1 ) & pids+=($!); names+=("$name")
}

for f in $(python3 tests/gruppen.py dateien "$GRUPPE" | grep -vx test_pages); do start "$f" python3 "tests/$f.py"; done
if [ "$(python3 tests/gruppen.py seiten "$GRUPPE")" = 1 ]; then
    for i in $(seq 0 $((SHARDS - 1))); do HEINZ_GRUPPE="$GRUPPE" HEINZ_SHARD="$i/$SHARDS" start "test_pages-$((i + 1))-of-$SHARDS" python3 tests/test_pages.py; done
fi

fail=0
for k in "${!pids[@]}"; do
    if wait "${pids[$k]}"; then
        echo "OK     ${names[$k]}: $(grep -E '^Ran ' "$LOG/${names[$k]}.log" | tail -1)"
    else
        fail=1
        echo "FAILED ${names[$k]}"; grep -E '^(FAIL|ERROR):|Error' "$LOG/${names[$k]}.log" | head -40
    fi
done
[ "$fail" -eq 0 ] && echo "ALL OK (logs: $LOG)" || { echo "SOME TESTS FAILED (logs: $LOG)"; exit 1; }
