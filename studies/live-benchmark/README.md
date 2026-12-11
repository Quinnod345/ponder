# Live model benchmark (2026-12-10)

**Result: Ponder was not a meaningful improvement** over one review, or over an
unstructured four-turn "review it again" loop, on this corpus. The bar was written down
before the runs ([`PREREG.md`](PREREG.md)).

Engine and skill: `main` at `fe3a5b5`.

## Averages across the 6 models that finished all three arms

| Arm | Planted found (of 14) | Precision | Real findings | Bogus findings | Traps | Seconds | Output tokens |
|---|---:|---:|---:|---:|---:|---:|---:|
| One review | 11.82 | 0.962 | 16.8 | 0.7 | 0.22 | 102 | 12,188 |
| Four turns, no structure | 12.03 | 0.948 | 17.9 | 1.0 | 0.00 | 310 | 52,812 |
| Ponder | 11.86 | 0.946 | 18.8 | 1.1 | 0.00 | 292 | 31,914 |

`must` and `should` findings only, averaged over both judges. Output tokens are summed
across different vendors' counting, so compare them within a model, not between models.

## Per model (one review / four turns / Ponder)

| Model | Runs | Planted found | Precision | Real findings | Seconds |
|---|---|---|---|---|---|
| Claude Fable 5.2 | 3 / 3 / 3 | 13.0 / 13.0 / 11.7 | 1.00 / 0.98 / 0.99 | 18 / 16 / 21 | 154 / 424 / 635 |
| Claude Opus 5.5 | 3 / 3 / **0** | 12.0 / 12.0 / - | 0.99 / 0.95 / - | 14 / 14 / - | 87 / 274 / - |
| Claude Sonnet 5.5 | 3 / 3 / 3 | 11.0 / 12.3 / 12.3 | 1.00 / 0.97 / 0.97 | 17 / 18 / 19 | 54 / 140 / 151 |
| Claude Haiku 5.5 | 3 / 3 / 3 | 11.3 / 11.3 / 12.2 | 0.87 / 0.90 / 0.95 | 17 / 17 / 18 | 108 / 228 / 269 |
| GPT-6.2 Astra | 3 / 3 / 3 | 12.0 / 12.0 / 12.0 | 1.00 / 0.94 / 0.95 | 17 / 20 / 19 | 78 / 355 / 202 |
| GPT-6.2 Sol | 3 / 3 / 3 | 11.8 / 12.0 / 11.0 | 0.98 / 0.94 / 0.97 | 18 / 20 / 16 | 127 / 513 / 267 |
| Gemini 4 Hydrogen | **2 / 1 / 1** | 11.8 / 11.5 / 12.0 | 0.92 / 0.94 / 0.85 | 15 / 17 / 20 | 93 / 199 / 229 |

## The pre-registered bar

| Comparison | Judge | Planted found Δ | Precision Δ | Result |
|---|---|---:|---:|---|
| Ponder vs one review | Claude Opus 5.5 | +0.08 | -0.047 | fail |
| Ponder vs one review | GPT-6.2 Astra | +0.00 | +0.015 | fail |
| Ponder vs four turns | Claude Opus 5.5 | -0.11 | -0.004 | fail |
| Ponder vs four turns | GPT-6.2 Astra | -0.22 | +0.002 | fail |

## What it does and does not show

- **The corpus is close to saturated.** One review already finds about 12 of 14, so there
  was little room to gain. This says nothing about large codebases, where covering every
  file is the harder problem Ponder is built for. [`../large-codebase/`](../large-codebase/)
  measures that.
- **Unstructured re-review did not collapse into noise.** Precision stayed near 0.95.
- **Cost:** Ponder took about 3 times as long as one review and wrote about 2.6 times as
  many output tokens. It used fewer output tokens than the four-turn loop.
- **Possible small gains, not established:** Ponder reported about 2 more real findings
  than one review, and Claude Haiku 5.5 improved on both recall and precision. Three runs
  per cell cannot separate differences this small, and neither was part of the bar.
- **Counting `could` findings too** does not change the answer: 12.15, 12.19 and 12.25.
- **The judges** agreed on the planted defects for 98.1% of findings and on real or not
  for 89.2% (Cohen's kappa 0.34). Opus was the stricter of the two.

## Deviations and gaps

- **Claude Opus 5.5 never completed a Ponder run.** All six attempts were refused by the
  provider's safeguard (category `reasoning_extraction`) partway through the loop, often
  at `ponder predict`. Its other two arms ran normally.
- **Gemini 4 Hydrogen hit its account quota** after 4 of 9 runs.
- **Comparisons use matched models only.** The pre-registration said to average over all
  7 models, which is impossible with an arm missing, so Opus is left out of the averages.
  Using only the 5 models with all 9 runs gives the same answer.
- **One collector fix mid-run.** A model that abandoned one Ponder session and started
  another could have had the wrong one read. No saved result was affected.
- The pre-registration says each run sees no instruction files or memory. Each CLI still
  uses its own built-in system prompt and tools.

## Reproduce

Score the committed runs, which also re-verifies every Ponder ledger. No model calls:

```sh
node studies/live-benchmark/score.mjs
```

Run it again from scratch (macOS, with `claude`, `codex` and `agy` signed in). It spends
real model usage:

```sh
rm -r studies/live-benchmark/runs studies/live-benchmark/labels-*.json
node studies/live-benchmark/run.mjs
node studies/live-benchmark/judge.mjs
node studies/live-benchmark/score.mjs
```

Each run's findings and timing are in [`runs/`](runs/), with the full ledger for every
Ponder run. The pooled findings, the blind key and both judges' labels sit beside this file.
Local workspace paths in the saved runs were replaced with `/workspace`.
