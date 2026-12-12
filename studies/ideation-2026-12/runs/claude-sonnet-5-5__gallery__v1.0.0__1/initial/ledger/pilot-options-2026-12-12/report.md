# Ponder — pilot options

`pilot-options-2026-12-12` · lens **decision** · status **converged** · 3 passes of a 3-pass budget · generated 2026-12-12T17:16:19.018Z

| | |
|---|---|
| Subject | pilot options |
| Lens | decision — unit = option, 5 dimensions |
| Project | `$CASE` |
| Passes | 3 run · min 2 · max 3 |
| Coverage | 1.00 — 3 of 3 options graded |
| Findings | 5 total · 5 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.15 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find all three options feasible but thin on tradeoff and stop rules. |
| 2 | 0.15 | 0.00 | 0.15 | Pass 2 should mostly confirm; at most small wording edits to option three and the test. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 should be quiet: no new findings, no edits. |

## Coverage

3 options enumerated, 3 graded.

## Findings

### Carried route (borrowable-map, question-bowl) `option.carried-route`
`proposal.json`

- **f-0004** · should · score 2 · confidence 0.65 · effort s · value — Carrying a board is hard with a stroller or wheelchair
  A group pushing a stroller or using a wheelchair may not have a free hand for a map board, so the route option may serve the target visitors worst.
  Evidence: `brief.json:40`
  Do: Keep it as the third option and do not recommend it first.

- **f-0003** · should · score 3 · confidence 0.70 · effort s · tradeoff — Route-carrying mechanism needs pickup and return behavior
  Map board (70/3h) plus bowl (25/2h) total 95 dollars and 5 hours. A group must notice and pick up a board, so the first step is the same discovery problem; returns add upkeep.
  Evidence: `brief.json:40`, `brief.json:60`
  Do: Keep as option three; state the board pickup rate as its key unknown.

### Object as invitation (object-on-stand, object-pair) `option.object-invitation`
`proposal.json`

- **f-0002** · note · score 4 · confidence 0.75 · effort s · distinctness — Distinct curiosity-led mechanism at 100 dollars and 6 hours
  Object on a low stand (55/3h) plus object pair (45/3h) fit the budget and tags. It relies on a real object rather than reading, but gives only two stops and depends on hand lettering.
  Evidence: `brief.json:30`, `brief.json:69`
  Do: Keep as the named fallback if the panel is walked past.

### Picture-first entrance (welcome-panel, question-bowl, postcard) `option.picture-first`
`proposal.json`

- **f-0001** · note · score 4 · confidence 0.80 · effort s · feasibility — Feasible at 115 dollars and 6 hours with a clear stop rule
  Panel (60/2h), bowl (25/2h) and postcard (30/2h) total 115 dollars and 6 hours, inside 155 and 7. Panel carries orientation, step-free and offline tags. The test sets a 60% threshold with a named fallback to the object option.
  Evidence: `brief.json:20`, `brief.json:60`, `brief.json:78`, `brief.json:4`
  Do: Launch first; observe two weekends against the 60% start rate.

- **f-0005** · note · score 4 · confidence 0.75 · effort xs · testability — Test defines count, window and fallback
  At least 60% of first-time groups must reach the first display within two minutes without staff help, observed over two weekends. On failure, swap the panel for the object on a stand and retest for one weekend.
  Evidence: `proposal.json`
  Do: Keep the threshold and the named swap.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.80) — Checked costs against brief.json: 115, 100 and 95 dollars, 6, 6 and 5 hours, all inside 155 and 7. No forbidden component (identity, audio-only, floor-mount) is used. Findings hold.
- **builder** (confidence 0.70) — The picture-first test needs an exact observation method: count first-time groups, mark whether they reach the first display within two minutes with no staff help. Add that to the test wording when revising.
- **dreamer** (confidence 0.70) — The three mechanisms differ by what draws a group: a wall picture, a real object, a carried route. The shared unknown is whether groups notice anything on entry, so fallbacks should swap the attention mechanism, not add components.
- **empath** (confidence 0.75) — A parent with a stroller and nine minutes will not read much. Picture-first and object-first both fit that; carrying a board while pushing a stroller is the hardest, so option three deserves its lower score.

Resolution: 2 add (plus 3 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read proposal.json against brief.json: component names all exist, none forbidden, totals 115/100/95 dollars and 6/6/5 hours under 155/7, every prose field under 80 words. The new stroller finding has a brief.json anchor. Nothing to retract.
- **builder** (confidence 0.80) — The test now names the count, the two-minute window, the 60% threshold, and the swap on failure. It is observable by one person with a tally sheet. No further edits needed.
- **dreamer** (confidence 0.75) — Re-checked whether a fourth mechanism is missing. The brief asks for exactly three, and the three differ by attention mechanism: picture, object, carried route. Nothing to add.
- **empath** (confidence 0.80) — Re-read each visit as a stroller group with nine minutes: picture-first needs no hands or reading, which supports the recommendation. Scores already reflect that, so nothing to change.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.85) — Re-opened proposal.json and brief.json again: components, totals, forbidden list and word limits all hold, and recommend is index 0 with retired empty. No finding is unsupported.
- **builder** (confidence 0.80) — Re-read the test sentence: threshold 60%, two-minute window, two weekends, named swap and retest. Specific enough to run without further wording.
- **dreamer** (confidence 0.75) — Looked once more for a missing dimension or fallback. The fallback chain is panel to object, and the carried route stays as a third distinct mechanism. Nothing to add.
- **empath** (confidence 0.80) — Re-checked the visitor flows for a limited-English stroller group: option one needs no reading or hands, option two needs little reading, option three needs a free hand. Scores and ranking still match.

Resolution: no deltas.

## Ledger

5 deltas across 3 passes: 5 add.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 5 add | builder, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
