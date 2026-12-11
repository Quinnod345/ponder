# Pre-registration: large codebase

Written 2026-12-10, before any scored run. `PREREG.sha256` holds its hash.

## Question

On a codebase too big to take in at a glance, does Ponder find more real defects, or
report fewer bogus ones, than the same model reviewing once, or reviewing four times with
no structure?

The first study, [`../live-benchmark/`](../live-benchmark/), used about a dozen small
files, where one review already found most of the planted defects.

## Setup

- **Corpus:** the server of [Uptime Kuma](https://github.com/louislam/uptime-kuma) (MIT)
  at `d8e08ff`: 247 JavaScript and TypeScript files, about 33,500 lines, plus
  `src/util.ts`. Rebuild it with `corpus.sh`.
- **Defects:** 40, one in each of 40 files drawn at random (seed 20261210) from the files
  of 40 lines or more. A separate agent wrote them (`plant.patch`, `ground-truth.json`)
  without being told what would be compared. No git history is in the workspace.
- **Models:** Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5,
  GPT-6.2 Astra, GPT-6.2 Sol. All at `high` effort. Gemini 4 Hydrogen is left out because
  its account quota is used up.
- **Arms**, each a fresh session that sees only the corpus:
  - `single`: one prompt, which asks for every file under `server/`.
  - `refine`: the same prompt, then three turns of "review again and refine".
  - `ponder`: the same prompt plus "use ponder", with the skill and CLI from `fe3a5b5`.
- **Repeats:** 2 per model per arm, 36 runs. Scripts are `../live-benchmark/*.mjs` with
  `--study`, configured by `study.json`.
- **Limits:** 150 minutes per turn. A run that hits the limit keeps whatever it has
  written (`findings.json`, or the Ponder ledger) and is marked as timed out.
- **Failures:** a run that crashes or writes no findings is retried once. A second
  failure is reported and left out of the means.

## Scoring

As in the first study: pooled and anonymised findings, labelled against the code by
Claude Opus 5.5 and GPT-6.2 Astra. Only `must` and `should` findings are judged, since
nothing else is scored.

- **Recall:** planted defects identified by `must` or `should` findings, out of 40.
- **Precision:** share of `must` and `should` findings judged real.
- **Cost:** wall time and tokens per run.

## The bar

Means are taken per model, then averaged across the models that finished every arm.
Ponder is a meaningful improvement over an arm only if one of these holds **under each
judge separately**:

1. recall is at least 3 defects higher and precision is no more than 0.05 lower; or
2. precision is at least 0.05 higher and recall is no more than 1 defect lower.

Anything else is reported as no meaningful improvement. Per-model numbers are
descriptive only.

## Known limits, stated in advance

- Planted defects are not real-world work, and each one sits inside a single file.
- Subagents are not allowed, though a real job this size might use them.
- Uptime Kuma is public, so a model may know the clean code. That applies to every arm.
- Two repeats per cell.
- Both judges are also contestants.
