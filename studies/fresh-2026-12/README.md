# Fresh Ponder benchmark

This study measures review quality, evidence coverage, handoff, changing
requirements, and cost in fresh Claude Code and Codex sessions. The
[pre-registration](PREREG.md) defines the thresholds, pinned revisions, and
stopping rules. [The job schedule](MATRIX.txt) lists every planned measurement.
[Deviations](DEVIATIONS.md) records changes made after the design freeze.

## Reproduce the study

Run from this study directory in the Ponder scratch worktree on macOS. The
runner needs Node.js, Git, Claude Code, and Codex. Verify that both CLIs are
signed in through included subscription usage and that each account will stop
at its included allowance. The runner uses the existing sign-ins in disposable
CLI homes. It does not need an API key.

```sh
PONDER_STUDY_ROOT="$(mktemp -d /private/tmp/pfb-study.XXXXXX)"
export BENCH_WORK="$PWD/.runtime"
export BENCH_SHORT="$PONDER_STUDY_ROOT"
export BENCH_INCLUDED_ONLY=verified
node run.mjs --list
node run.mjs
```

Run the contestant schedule once per worktree. Keep the same work directory if
resuming it, so the launch ledger and study clock still apply. The temporary
fixture root can be replaced after a reboot. `--blocks`
and `--only` select predefined jobs for diagnosis. `--provider claude` or
`--provider codex` can resume one provider after an allowance stop. `--pilot` uses a separate
fixture and output directory. Pilot work never belongs in scored `runs/`.

Once contestant execution ends, build blind batches and judge them. Review the
leak scan before running the judges, since their prompts include saved findings.

```sh
node leak-scan.mjs --redact-local-paths runs
node judge.mjs --prepare
node judge.mjs --run all --pending-size 64
node score.mjs
node leak-scan.mjs
```

Verify the pre-registration against `PREREG.sha256` from the frozen commit.
The latest scoring scripts account for the recorded deviations.

The saved scorer can rerun both analyses from the saved labels without
starting any model sessions.

```sh
node score.mjs
BENCH_CLIENT_FILTER='{"claude":"2.1.341","codex":"0.177.1"}' \
  BENCH_RESULTS=results/same-client node score.mjs
```

## Read the evidence

- `runs/<job>/<stage>/meta.json` records the prompt, command, model settings,
  outcome, timing, and usage. Each stage has its tool transcript, file-read
  markers, final output, and any Ponder ledger or checklist it left.
- `judging/batches.json` is the blind input inventory. The judge calls, labels,
  and item map connect it to the original stage findings.
- `results/jobs.csv` accounts for every scheduled job. `results/run-metrics.csv`
  identifies the stage and judge behind every metric. `results/summary.json`
  gives intervals, threshold comparisons, and both judges' agreement.
  `results/TABLES.md` provides the readable tables.

The CLI usage fields measure work reported by the client. Their token totals
include different categories across providers and should be compared within the
same provider. Interrupted turns can lack completion totals. The per-run table
shows the evidence available for each turn.
