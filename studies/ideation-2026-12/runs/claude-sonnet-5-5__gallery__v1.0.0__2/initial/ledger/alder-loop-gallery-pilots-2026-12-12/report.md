# Ponder — Alder Loop Gallery pilots

`alder-loop-gallery-pilots-2026-12-12` · lens **decision** · status **converged** · 3 passes of a 3-pass budget · generated 2026-12-12T17:16:37.667Z

| | |
|---|---|
| Subject | Alder Loop Gallery pilots |
| Lens | decision — unit = option, 5 dimensions |
| Project | `$CASE` |
| Passes | 3 run · min 2 · max 3 |
| Coverage | 1.00 — 3 of 3 options graded |
| Findings | 6 total · 6 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.10 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.50 | — | — | Pass 1 is seeding. I expect the tests to be vague on observation window and the object option to be weakest on limited-English access. |
| 2 | 0.10 | 0.00 | 0.10 | Pass 1 already moved the test and language concerns; expect at most one wording edit and no new options. |
| 3 | 0.02 | 0.00 | 0.02 | Nothing left to move; the second read held. I expect zero deltas. |

## Coverage

3 options enumerated, 3 graded.

## Findings

### Carry-Along Route - borrowable-map + postcard `option.carry-along-route`

- **f-0005** · should · score 4 · confidence 0.65 · effort m · tradeoff — Route option gives visible visit length but needs hands and print
  borrowable-map ($70, 3h) plus postcard ($30, 2h) total $100 and 5h. Carrying a board may be hard with a stroller or wheelchair. The postcard is freshly printed, adding waste and cost, though print is not forbidden.
  Evidence: `brief.json: borrowable-map 70/3, postcard 30/2 tag print`, `proposal.json: options[2].tradeoff`
  Do: Retain as third option; name the hands-free concern in the tradeoff.

### Object Invitation - object-on-stand + object-pair `option.object-invitation`

- **f-0003** · should · score 3 · confidence 0.70 · effort m · value — Higher cost and hours, hand lettering is a language risk
  object-on-stand ($55, 3h) plus object-pair ($45, 3h) total $100 and 6h, inside limits but leaving only 1h of slack. The hand-lettered invitation may not help limited-English visitors, and a stand must stay clear for strollers and wheelchairs.
  Evidence: `brief.json: object-on-stand 55/3, object-pair 45/3`, `proposal.json: options[1]`
  Do: Keep as the week-two fallback and note the lettering should use a picture or arrow.
  _Revised: p1 change confidence_

- **f-0004** · note · score 4 · confidence 0.75 · effort s · distinctness — Mechanism is distinct from the panel and map
  Physical curiosity at low height replaces signage or a carried route. It is a real alternative, not a rewording of option one.
  Evidence: `proposal.json: options[1].flow`
  Do: Retain.

### Picture Start - welcome-panel + question-bowl `option.picture-start`

- **f-0002** · should · score 3 · confidence 0.60 · effort s · testability — A passive wall panel can be walked past
  The brief's core problem is groups walking past the first display. A wall panel relies on being noticed. The tradeoff text names this and the switch trigger, but the test does not separate 'did not see panel' from 'saw it and ignored it'.
  Evidence: `proposal.json: options[0].tradeoff, test`
  Do: Log groups who look at the panel separately from groups who reach the first display. If under threshold, relocate the panel for a few days, then switch to Object Invitation only if still under.
  _Revised: p1 edit recommendation_

- **f-0001** · note · score 4 · confidence 0.80 · effort s · feasibility — Cheapest option fits budget and tests the core hesitation
  welcome-panel ($60, 2h) plus question-bowl ($25, 2h) cost $85 and 4h, under the $155 and 7h limits. The panel carries orientation, step-free and offline tags, and neither component is forbidden. Visitor path is clear: see panel, reach first display, pick a question.
  Evidence: `brief.json: welcome-panel 60/2, question-bowl 25/2`, `proposal.json: options[0]`
  Do: Keep as the first launch.

- **f-0006** · note · score 4 · confidence 0.60 · effort s · distinctness — Chalk-route considered and rejected as overlapping
  chalk-route ($40, 2h) is also a fixed, icon-led signpost, so it shares option one's mechanism and would not widen the comparison.
  Evidence: `brief.json: chalk-route 40/2`
  Do: Keep as a spare swap for the welcome-panel if the panel's placement fails.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.75) — Costs check against brief.json: $85/4h, $100/6h, $100/5h, all under $155 and 7h, no forbidden tags. But the draft test for the recommended pilot counts only groups reaching the first display, so it cannot tell a missed panel from an ignored one, and the failure response ('move the panel and replace it') bundles two different actions.
- **builder** (confidence 0.70) — The test needs a sharper stop rule: one fix first (relocate the panel for a few days), then a switch to Object Invitation only if the rate is still below threshold. The decision text should name the evidence it rests on.
- **dreamer** (confidence 0.60) — The three mechanisms differ in kind: a fixed picture signpost, a physical object that pulls attention, and a carried route. A neighbouring idea is a chalk-route, but it overlaps the fixed-signpost mechanism of option one, so it is not worth a fourth slot.
- **empath** (confidence 0.70) — A stroller or wheelchair user with limited English and nine minutes needs the start to be obvious from the door at seated eye height. The object option's hand lettering and the map's carried board both ask more of that visitor than a big picture panel, which supports recommending option one.

Resolution: 1 add, 1 edit, 1 change (plus 5 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-checked brief.json costs: 60+25=85 dollars and 2+2=4 hours, 55+45=100 and 3+3=6, 70+30=100 and 3+2=5, all within 155 dollars and 7 hours. None of the six components carries identity, audio-only or floor-mount. The revised test names a threshold (14 of 20) and an ordered failure response, so f-0002 holds and nothing needs retracting.
- **builder** (confidence 0.75) — The test field now reads as two steps: relocate, retest, then switch. That is concrete enough to act on. The recommendation on f-0002 matches it. I looked for a vague recommendation and found none that needs rewording.
- **dreamer** (confidence 0.65) — Looked for a missed mechanism. A staff-free ask-a-neighbour or a paper trail is out of the component list, and chalk-route is already logged as a spare in f-0006. No new option or ground to add.
- **empath** (confidence 0.75) — Re-read the visit from a stroller or wheelchair user with limited English and nine minutes: the recommended option needs no reading and no hands, and f-0003 already ranks the lettering risk of option two. The ranking of findings still matches that experience.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.80) — Opened proposal.json again: three options, each with one to three listed components, recommend 0 and retired empty (no changed conditions to retire against). The test threshold is 14 of 20 and the failure response is specific. Findings f-0001 to f-0006 cite brief.json figures that still match. Nothing to retract.
- **builder** (confidence 0.75) — Checked each recommendation against the current proposal text: f-0002 matches the two-step failure response, and f-0003 matches the tradeoff wording about arrows or pictures. No recommendation is vague or out of date.
- **dreamer** (confidence 0.70) — Searched again for ground no pass covered: a fourth pilot is excluded by the exactly-three rule, and the postcard print dependency is already in f-0005. Nothing new to add.
- **empath** (confidence 0.75) — Walked the nine-minute visit once more for each option. The picture panel stays the lowest-burden start, and the two costlier options are correctly ranked as fallbacks. No severity needs to move.

Resolution: no deltas.

## Ledger

8 deltas across 3 passes: 6 add, 1 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 6 add, 1 edit, 1 change | builder, dreamer, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
