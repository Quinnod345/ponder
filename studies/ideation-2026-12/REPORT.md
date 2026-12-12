# Ponder decision ideation benchmark

**The current Ponder pin did not clear a preregistered quality bar against strong single, multipass or v1.1.2.** All methods produced feasible alternatives and handled the changed repair-desk brief. Ponder left a verified decision ledger on every measured Ponder stage, with a higher time and token cost than the strong single prompt.

## What counted as better

| Outcome | Preregistered practical bar |
| --- | --- |
| More useful decision | At least 10 points better out of 100 under both blind judges, with at most 10 percentage points lost in recommendation feasibility |
| More feasible recommendation | At least 25 percentage points higher, with at most five usefulness points lost under either judge |
| More viable options | At least one additional feasible option per run on average, with the same usefulness guard |
| Better response to changed constraints | At least 25 percentage points more runs with a feasible revised pick and all invalidated options explicitly retired |

Each improvement also needed a 90% bootstrap interval excluding zero. The reverse comparisons used the same margins for regressions. The design and hashes were committed before the first contestant launch. [Protocol](PREREG.md) · [Scoring rubric](JUDGE.md) · [Matrix and exact pins](plan.json).

## What ran

The two briefs asked agents to choose an offline triage pilot for a volunteer repair desk and a low-cost arrival experience for a small gallery. The brief, criteria, output contract and time caps were the same across methods. The strong single baseline got those requirements up front. Multipass got one more request to challenge and revise its choice. Ponder used the same criteria as its custom lens and followed its pinned CLI for two to three passes. Each repair job in the core matrix received a stricter brief after it saved a proposal.

The feasibility checker counts distinct sets of eligible catalog components. The judges separately assess whether those sets amount to distinct visitor-facing mechanisms. Feasibility means the recommendation fits the fixture's resource, availability and inclusion constraints. Visitor outcomes in an actual venue would require pilot data.

All 32 core and 16 exploratory jobs ran. The 48 original proposals and 16 amendments took 72 contestant CLI turns, eight under the cap. Every stage completed and produced a valid proposal. Every proposal chose a feasible pilot and offered three feasible component sets. All 16 amendments kept a feasible recommendation and explicitly retired each invalidated option. The 40 Ponder stages each had a ledger that reconciled. Reported ledger verification checks whether the recorded state follows from its events. The mechanical checker evaluates the decision separately. [All 64 stage outcomes](results/TABLES.md).

The contestant IDs were `claude-sonnet-5-5` and `gpt-6.2-sol`. The judges used `claude-opus-5-5` and `gpt-6.2-astra`. All used medium effort. The recorded clients were Claude Code 2.1.346 and Codex 0.177.1, running on macOS arm64 with Node 26.11.1. Actual reported model IDs and invocation arguments are in the saved attempts. The run used existing subscription sign-ins. [Allowance checks](PREFLIGHT.json) · [Connection recovery](DEVIATIONS.md#judge-connection-recovery).

## Decision quality and versions

None of the 42 core metric checks or 12 exploratory version checks established a meaningful gain or regression. Each judge labeled all 64 proposals, using 28 judge turns total against the cap of 36. They agreed exactly on 48/64 mechanism, 47/64 visitor-fit, 49/64 tradeoff and 63/64 testability scores. Scores were often near the top of the scale, especially for GPT-6.2-Sol, and there were only two repeats per brief and arm.

| Original-brief usefulness | Current Ponder | Strong single | Multipass | Ponder v1.1.2 |
| --- | ---: | ---: | ---: | ---: |
| Sonnet, Opus judge | 75.0 | 75.0 | 90.6 | 71.9 |
| Sonnet, Astra judge | 87.5 | 90.6 | 93.8 | 93.8 |
| GPT-6.2-Sol, Opus judge | 100.0 | 90.6 | 93.8 | 93.8 |
| GPT-6.2-Sol, Astra judge | 100.0 | 100.0 | 96.9 | 100.0 |

Sonnet's current-pin drafts scored lower than multipass with both judges. The differences were −15.6 [−21.9, −9.4] and −6.3 [−12.5, 0] points, short of the regression rule requiring both judges to clear ten points. For GPT-6.2-Sol the current pin scored +9.4 [6.3, 12.5] and 0 [0, 0] versus strong single. Compared with v1.1.2, the current pin scored +3.1/−6.3 on Sonnet and +6.3/0 on GPT-6.2-Sol before the amendment. The updates, v1.0.0 and the unshipped candidate also fell below the quality bars. [Both cases, both phases and all 90% intervals](results/TABLES.md#current-pin-minus-each-comparator).

The stable product behavior was the decision record. In the worked repair run, the agent could show why it first chose the greeter, why it retired that option when staffing changed, and which alternative it selected. This is a workflow example. The comparative scores measure proposal quality under two fixture briefs. [Worked decision example](../../docs/ideation-example.md).

## Time and usage

| Model | Strong single | Multipass | Ponder v1.1.2 | Current Ponder |
| --- | ---: | ---: | ---: | ---: |
| Claude Sonnet 5.5 | 27 s / 64k tokens | 60 s / 123k | 72 s / 586k | 73 s / 624k |
| GPT-6.2-Sol | 90 s / 110k tokens | 170 s / 345k | 209 s / 752k | 189 s / 627k |

Means use four original-brief runs per model and arm. Each stage's time sums the wall time of its CLI turns. Reported tokens include cache traffic and support comparisons within each model. Compared with strong single, the current pin used 2.7× the time and 9.8× the tokens with Claude, and 2.1× the time and 5.7× the tokens with OpenAI. Compared with v1.1.2, its mean time was similar on Claude and about 19 seconds lower on OpenAI. The table measures the matched ideation setup. [Case-level cost, tools, all versions and 90% intervals](results/TABLES.md#descriptive-cost-differences).

## Evidence and reruns

- [Cell summaries, all comparison intervals and links to individual runs](results/TABLES.md).
- [Per-stage machine-readable scores](results/per-run.json) and [comparison calls](results/summary.json).
- [Contestant launch record](contestant-launches.jsonl), [blind proposal map](judging/map.json), [judge launch record](judging/launches.jsonl), and the saved prompts, responses and labels under [judging](judging/).
- [Worked decision example](../../docs/ideation-example.md) from the preregistered first Claude current-pin repair job. The linked report replays are CLI exports from its saved ledgers and add zero measured runs.
- [Implementation correction and artifact handling](DEVIATIONS.md).

Run these commands from this directory. The scorer and tables reproduce the results from the saved outputs and labels without making model calls.

```sh
node run.mjs --list
node score.mjs --score
node tables.mjs
shasum -a 256 -c ARTIFACTS.sha256
```

The original preregistration and its checksum remain in commit `ed06a55`. From this directory, extract `git -C ../.. archive ed06a55 studies/ideation-2026-12` into a temporary directory and run `shasum -a 256 -c PREREG.sha256` inside the archived study.

For a fresh run, use a dedicated worktree with these study scripts and the revision objects in `plan.json`. Verify subscription allowance and set any billed usage limit to zero before launch. The `IDEATION_INCLUDED_ONLY` flag records that the operator checked both providers. The runner stops provider lanes on recognized usage blocks and enforces the wall-time and launch caps in `plan.json`. Start with an empty `runs`, `judging` and `.runtime` in that worktree so the resume checks do not reuse the saved cohort.

```sh
IDEATION_INCLUDED_ONLY=verified node run.mjs
node scrub.mjs runs
node ../fresh-2026-12/leak-scan.mjs runs
node score.mjs --prepare
IDEATION_INCLUDED_ONLY=verified node score.mjs --judge
node scrub.mjs judging
node ../fresh-2026-12/leak-scan.mjs judging
node score.mjs --score
node tables.mjs
```
