# Fresh Ponder benchmark

**Ponder cleared zero of the 52 preregistered core comparisons.** The primary models recovered every seeded high-priority defect with all three review methods. Ponder produced a durable record of its review and picked up the same ledger in five of six interrupted Ponder handoffs. That record took more time to produce, and the open ledger carried more unsupported entries.

The study recorded 153 of 190 planned jobs and 207 stages. All 142 core jobs ran. Eleven extra-tier jobs covered `claude-opus-5-5`, `claude-haiku-5-5` and `gpt-6.2-astra`. The 270-stage launch cap left 37 extra-tier jobs unstarted, including the optional Fable block. Counts exclude pilots and attempts interrupted by infrastructure. [Find every planned job and its outcome in the job index](results/jobs.csv).

## Review quality

Each primary model ran 12 fresh reviews per arm across the two synthetic fixtures and both brief styles. Each model and arm recovered **168/168 seeded defect opportunities** at must/should severity under both judges. The 14-file checkout and 43-file library therefore gave the stronger baselines a recall ceiling. Must/should precision varied by judge and stayed within the primary practical threshold in every comparison. On GPT-6.2-Sol, for example, Ponder gained 3.2 to 3.6 percentage points over multipass, below the 10-point bar. [Review metrics by run and judge](results/run-metrics.csv).

Four comparisons crossed the threshold in the worse direction. In each case the metric was the count of open entries that hit a seeded trap or lacked supporting evidence. Positive differences below mean more flagged entries in the Ponder arm. Counts treat an entry flagged for both reasons as one entry.

| Model | Baseline | Opus judge difference per review | Astra judge difference per review |
|---|---|---:|---:|
| Claude Sonnet 5.5 | Strong single | +1.75 [0.42, 3.17] | +3.67 [2.42, 5.00] |
| Claude Sonnet 5.5 | Multipass | +1.75 [0.42, 3.17] | +3.50 [2.08, 4.92] |
| GPT-6.2-Sol | Strong single | +10.67 [8.58, 12.58] | +18.50 [15.25, 21.67] |
| GPT-6.2-Sol | Multipass | +8.83 [6.75, 10.75] | +16.33 [13.17, 19.42] |

Intervals are 90% bootstrap intervals over 12 reviews per arm, stratified by case. For GPT-6.2-Sol, 131/132 and 228/229 flagged Ponder entries were tagged `note`, depending on the judge. An exploratory must/should analysis found **1 flagged entry across 12 Ponder reviews versus 19 and 25 in multipass**. The differences were −1.50 [−2.00, −1.08] and −2.00 [−2.42, −1.58] per review. The two severity cuts both cleared the original evidence-burden threshold against GPT-6.2-Sol multipass. The smaller differences against strong single review stayed below the threshold. This is an output-filtering result from a check added after seeing the severity distribution. [Both cuts, all baselines and both judges](results/TABLES.md).

## Read evidence, changes and handoff

- **Read coverage.** All 72 initial reviews returned both endpoint markers for every code file. Across the 24 Ponder reviews in that block, zero graded code files lacked those markers. The ledger grades and tool-output markers are recorded independently. The markers establish which file endpoints reached the model and leave the depth of review unmeasured.
- **Update and reopen.** All 18 update runs removed the previously reported defect invalidated by the changed requirement, found the new defect, and retained the report-linked defect. All 18 reopens met all five checks, with full retention of previously reported defects that still applied. The Ponder arm created a new ledger at each update and reopen. Median Ponder reopen time was 244 seconds on Claude and 400 seconds on OpenAI, compared with 55 to 194 seconds across the respective baselines.
- **Retractions.** Across the 12 initial reviews per arm, Claude recorded 1 Ponder retraction and 42 multipass entries dropped between turns. OpenAI recorded 0 and 111, respectively. Neither judge identified a dropped seeded defect that no remaining entry covered. The run-level metrics capture good retractions, drops, stale claims and unsupported entries separately.
- **Handoff.** Tool call 21 cut 14 of 18 first sessions. Four Claude baseline sessions completed ahead of the cut. The second sessions completed all 76 pending file reads across notes, checklist and Ponder. Ponder recovered the same ledger in 5/6 handoffs. Mean final recall was 80.4% on Claude and 98.0% on OpenAI, compared with 90.2% and 100% for checklist. There were too few sessions with pending reads to estimate the defined time-to-first-new-file benefit. Mean total second-session time was 475/467 seconds for Ponder and 98/187 for checklist on Claude/OpenAI, respectively.

Across the study, 192 stages completed, 14 took the planned tool-call interruption and one Claude Ponder review received a provider reasoning-extraction safeguard refusal. Its partial ledger remains in the evidence and scoring. [Stage outcomes and read evidence](results/run-metrics.csv).

## Did newer Ponder get better?

**No revision crossed the preregistered quality or large-fixture coverage threshold in either direction.** The comparisons included v1.0.0, v1.1.2, current pin `8c31965` and the unshipped candidate `196d93c`, with three repeats per model, fixture and revision. The current pin was faster descriptively on both small fixtures and on Claude’s large fixture. On OpenAI’s large fixture, median time increased across the releases and current pin. The candidate had the longest median completion time in all four model-and-fixture pairs.

| Model and fixture | v1.0.0 | v1.1.2 | Current pin | Candidate |
|---|---:|---:|---:|---:|
| Claude Sonnet 5.5 · small | 351 s | 297 s | 239 s | 392 s |
| Claude Sonnet 5.5 · large | 486 s | 374 s | 310 s | 510 s |
| GPT-6.2-Sol · small | 484 s | 399 s | 344 s | 533 s |
| GPT-6.2-Sol · large | 539 s | 551 s | 576 s | 617 s |

These are medians of completed reviews. Claude’s large current-pin cell has two completions and the safeguard refusal. Client updates and host load limit causal interpretation of these times. [Version comparisons and intervals](results/TABLES.md).

## Default cost

| Model and fixture | Default review | Default Ponder | Time ratio | Reported token ratio |
|---|---:|---:|---:|---:|
| Claude Sonnet 5.5 · small | 53.0 s | 137.1 s | 2.6× | 7.7× |
| Claude Sonnet 5.5 · large | 62.8 s | 236.3 s | 3.8× | 8.0× |
| GPT-6.2-Sol · small | 67.3 s | 195.4 s | 2.9× | 4.7× |
| GPT-6.2-Sol · large | 96.5 s | 199.4 s | 2.1× | 3.9× |

Means use two repetitions per arm. Token ratios use provider-reported input and output, including cached input, within each provider. The fixture-only default runs used each client’s default effort with web and subagents disabled. [Time comparison chart](results/DEFAULT-TIME.html) · [Cost cells with intervals and run IDs](results/TABLES.md#fixture-only-default-cost).

## Evidence and limits

Opus 5.5 and GPT-6.2-Astra each labeled all 7,483 unique blind items. The map covers 11,151 finding records, including prior multipass outputs and retractions. Judge agreement was 93.4% for real-problem labels (κ 0.825) and 89.7% for supported-evidence labels (κ 0.507). The 52 core comparisons contain four meaningful regressions, one directional regression, 43 that fell below the threshold and four with insufficient resume-speed evidence. The extra tiers have too few balanced repeats to support their preregistered comparisons.

The measured contestant builds were Claude Code 2.1.341 and 2.1.346, and Codex 0.176.0 and 0.177.1. Restricting the analysis to one build per provider reproduced both Sonnet evidence-burden regressions. Fewer Codex comparisons qualified for the same-build analysis. The main conclusions apply to these fixtures and harness conditions. [Same-build sensitivity](results/same-client/TABLES.md).

The run used existing subscription sign-ins. Claude reported zero overage events in saved contestant and judge evidence, and Codex had zero paid credits at its account checks. The 270 charged stage starts and 382 charged CLI turns include infrastructure attempts and conservative post-reboot accounting. Both blind label sets fit inside the cap in 375 judge calls. [Pre-registration](PREREG.md) · [Deviations](DEVIATIONS.md) · [Launch evidence](operational/) · [Rerun instructions](README.md).
