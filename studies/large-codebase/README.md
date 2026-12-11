# Large codebase benchmark (2026-12-10)

**Result: Ponder was not a meaningful improvement** over one review, or over an
unstructured four-turn "review it again" loop. The bar was written down before the scored
runs ([`PREREG.md`](PREREG.md)).

The corpus is the server of [Uptime Kuma](https://github.com/louislam/uptime-kuma): 247
files, about 33,500 lines, with 40 planted defects. Engine and skill: `main` at `fe3a5b5`.

## Averages across the 5 models that finished all three arms

| Arm | Planted found (of 40) | Precision | Real findings | Bogus findings | Seconds | Output tokens | Source shown |
|---|---:|---:|---:|---:|---:|---:|---:|
| One review | 21.3 | 0.965 | 58.5 | 1.8 | 677 | 73,975 | 78% |
| Four turns, no structure | 22.2 | 0.973 | 68.3 | 1.8 | 1,701 | 191,620 | 82% |
| Ponder | 22.8 | 0.961 | 65.3 | 3.1 | 1,186 | 138,866 | 80% |

`must` and `should` findings only, averaged over both judges. Output tokens are summed
across different vendors' counting, so compare them within a model, not between models.
"Source shown" is explained below.

## Per model (one review / four turns / Ponder)

| Model | Runs | Planted found | Precision | Source shown | Seconds |
|---|---|---|---|---|---|
| Claude Fable 5.2 | 2 / 2 / 2 | 34.5 / 34.5 / 33.0 | 0.99 / 0.99 / 1.00 | 97% / 99% / 96% | 889 / 2683 / 1706 |
| Claude Opus 5.5 | 2 / 2 / **0** | 9.5 / 23.5 / - | 1.00 / 1.00 / - | 73% / 83% / - | 414 / 1091 / - |
| Claude Sonnet 5.5 | 2 / 2 / 2 | 31.0 / 32.5 / 30.5 | 0.98 / 0.99 / 0.99 | 100% / 97% / 91% | 617 / 1731 / 866 |
| Claude Haiku 5.5 | 2 / 2 / 2 | 5.0 / 4.5 / 25.5 | 0.90 / 0.93 / 0.90 | 59% / 57% / 98% | 798 / 1065 / 1999 |
| GPT-6.2 Astra | 2 / 2 / 2 | 15.5 / 23.0 / 10.5 | 0.97 / 0.96 / 0.95 | 65% / 82% / 51% | 686 / 1910 / 776 |
| GPT-6.2 Sol | 2 / 2 / 2 | 20.5 / 16.5 / 14.5 | 0.99 / 0.99 / 0.96 | 71% / 74% / 67% | 398 / 1117 / 585 |

## The pre-registered bar

Ponder needed 3 more planted defects without losing more than 0.05 precision, or 0.05
more precision without losing more than 1 defect, under each judge.

| Comparison | Judge | Planted found Δ | Precision Δ | Result |
|---|---|---:|---:|---|
| Ponder vs one review | Claude Opus 5.5 | +1.50 | -0.019 | fail |
| Ponder vs one review | GPT-6.2 Astra | +1.50 | +0.012 | fail |
| Ponder vs four turns | Claude Opus 5.5 | +0.60 | -0.018 | fail |
| Ponder vs four turns | GPT-6.2 Astra | +0.60 | -0.005 | fail |

## What it does and does not show

Only the bar above was decided in advance. The rest is description, with two runs per
cell, and should be read as leads to test.

- **The average hides opposite results.** Claude Haiku 5.5 went from 5 planted defects to
  25.5 with Ponder. Each of the other four models in the average found fewer with Ponder
  than with one review. Without Haiku, Ponder is about 3 defects behind.
- **A grade is not proof of reading.** "Source shown" is the share of the corpus's source
  lines that appeared in the tool output a run logged, so it is an upper bound on what the
  model read. Haiku saw 59% in one review and 98% with Ponder. GPT-6.2 Astra recorded a
  grade for every file while seeing 51%, and one of its runs generated the grades with a
  script. Ponder's gate checks that each unit has a grade. It cannot check that the model
  opened the file.
- **Cost:** Ponder took about 1.75 times as long as one review and wrote about 1.9 times
  as many output tokens. It was faster than the four-turn loop.
- **Runs swing widely.** GPT-6.2 Sol's two single reviews found 32 and 9. Do not rely on
  any one model's row.
- **The judges** agreed on the planted defects for every finding, and on real or not for
  95.1% (Cohen's kappa 0.21; nearly everything was judged real, which pulls kappa down).

## Deviations and gaps

- **Claude Opus 5.5 never completed a Ponder run.** All four attempts were refused by the
  provider's safeguard (category `reasoning_extraction`).
- **A trial came first.** Claude Sonnet 5.5 ran one review and one Ponder session to check
  the harness; neither is scored. After it, and before any scored run, judging was limited
  to `must` and `should` findings, which is written into `PREREG.md`.
- **Judging was resumed once** after one judge's connection failed. The findings still
  unlabelled were regrouped into new batches.
- **"Source shown" was added after the results**, to explain them.
- Planted defects each sit inside one file, and Uptime Kuma is public, so a model may
  know the clean code. Both judges are also contestants.

## What is published

Scores, the planted defects, both judges' labels, the blind key and each run's timing and
token counts. The text of the findings, the Ponder ledgers and the judges' input are left
out because they describe a live third-party project's code. The scores reproduce without
them.

## Reproduce

Score the committed labels. No model calls:

```sh
node studies/live-benchmark/score.mjs --study studies/large-codebase
```

Run it again from scratch (macOS, with `claude` and `codex` signed in). It takes hours and
spends real model usage:

```sh
rm -r studies/large-codebase/runs studies/large-codebase/labels-*.json
studies/large-codebase/corpus.sh
node studies/live-benchmark/run.mjs --study studies/large-codebase
node studies/live-benchmark/judge.mjs --study studies/large-codebase
node studies/large-codebase/read-share.mjs
node studies/live-benchmark/score.mjs --study studies/large-codebase
```
