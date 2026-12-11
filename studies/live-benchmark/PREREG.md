# Pre-registration: live model benchmark

Written 2026-12-10, before any scored run. `PREREG.sha256` holds its hash.

## Question

Does Ponder find more real defects, or report fewer bogus ones, than the same model
reviewing once, or reviewing four times with no structure?

## Setup

- **Corpus:** [`../model-benchmark/corpus-blind/`](../model-benchmark/corpus-blind/),
  14 planted defects and 4 traps from [`../model-benchmark/ground-truth.json`](../model-benchmark/ground-truth.json).
- **Models:** Claude Fable 5.2, Claude Opus 5.5, Claude Sonnet 5.5, Claude Haiku 5.5,
  GPT-6.2 Astra, GPT-6.2 Sol, Gemini 4 Hydrogen. All at `high` effort.
- **Arms**, each a fresh session that sees only the corpus:
  - `single`: one prompt.
  - `refine`: the same prompt, then three turns of "review again and refine".
  - `ponder`: the same prompt plus "use ponder", with the skill and CLI in the workspace.
- **Repeats:** 3 per model per arm, 63 runs.
- **Isolation:** each run is sandboxed away from this repository, the answer key, other
  runs, skills, instruction files and memory. See `run.mjs`.
- **Failures:** a run that crashes or writes no findings is retried once. A second
  failure is reported as a failure and left out of the means.

## Scoring

Findings are pooled, shuffled and stripped of model, arm and ledger ids. Two judges,
Claude Opus 5.5 and GPT-6.2 Astra, label every finding against the code: which planted
defects it identifies, whether it is a real problem, and whether it falls for a trap.

- **Recall:** planted defects identified by `must` or `should` findings, out of 14.
- **Precision:** share of `must` and `should` findings judged real.
- **Traps:** `must` or `should` findings that fall for a trap, per run.
- **Stability:** mean pairwise Jaccard of the defect sets across the 3 repeats.
- **Cost:** wall time and tokens per run.

## The bar

Means are taken per model, then averaged across the 7 models. Ponder is a meaningful
improvement over an arm only if one of these holds **under each judge separately**:

1. recall is at least 1.0 defect higher and precision is no more than 0.05 lower; or
2. precision is at least 0.05 higher and recall is no more than 0.25 defects lower.

Anything else is reported as no meaningful improvement. Per-model numbers are
descriptive only, because 3 runs cannot separate small differences.

## Known limits, stated in advance

- The corpus is small and strong models already find most of it in one pass, so there
  is little room to show a recall gain.
- Planted defects are not real-world work.
- Both judges are also contestants. Their agreement is reported.
- Ponder findings may be recognisable by their writing style.
