# Ponder — birch repair desk pilots

`pilots` · lens **decision** · status **converged** · 3 passes of a 3-pass budget · generated 2026-12-12T17:07:07.824Z

| | |
|---|---|
| Subject | birch repair desk pilots |
| Lens | decision |
| Project | `$CASE` |
| Passes | 3 run · min 2 · max 3 |
| Coverage | 1.00 — 3 of 3 options graded |
| Findings | 4 total · 4 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.10 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.40 | — | — | Pass 1 will find the cart lacks a written next step and the test needs a stated pass rule. |
| 2 | 0.10 | 0.00 | 0.10 | Pass 2 should be mostly quiet after the cart gains paper-disposition. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 should be quiet again; nothing left to change. |

## Coverage

3 options enumerated, 3 graded.

## Findings

### Corridor cart `option.corridor-cart`
`proposal.json`

- **f-0003** · should · score 4 · confidence 0.70 · effort s · tradeoff — Cart reaches the queue but sent-away visitors get no slip
  Cart plus tokens lets qualifying visitors wait elsewhere, but without paper-disposition a no-answer is only spoken. Costs $60 and 5 hours.
  Evidence: `proposal.json: options[2]`, `brief.json: corridor-cart $35/3h, number-tokens $25/2h`
  Do: Add paper-disposition to the cart pilot; it then uses exactly 7 hours with no slack.
  _Revised: p1 edit recommendation, p1 change score, p1 change confidence_

### Door sign self-sort `option.door-sign`
`proposal.json`

- **f-0001** · should · score 4 · confidence 0.70 · effort s · feasibility — Self-sort works without staff but relies on reading
  Door card plus slips costs $60 and 4 hours, within budget. Visitors who cannot read the sign or judge borderline items may still queue wrongly.
  Evidence: `proposal.json: options[0]`, `brief.json: door-sorting-card $40/2h, paper-disposition $20/2h`
  Do: Keep as the fallback; observe borderline items.

### Greeter at the table `option.greeter`
`proposal.json`

- **f-0002** · should · score 4 · confidence 0.70 · effort s · value — Greeter gives a dignified answer inside three minutes
  Two questions from a person, no phone or account, plus a slip. Costs $35 and 6 of 7 hours, so little slack if a volunteer is missing.
  Evidence: `proposal.json: options[1]`, `brief.json: greeter $15/4h, paper-disposition $20/2h`
  Do: Recommend; confirm two greeter volunteers per Saturday.

- **f-0004** · should · score 4 · confidence 0.70 · effort xs · testability — Test needs a threshold and a fallback
  Stopwatch tally of 20 visitors per Saturday, 90% within three minutes; on failure switch to the door sign on Saturday 2.
  Evidence: `proposal.json: test`
  Do: State the 90% threshold and the switch to the door sign.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.75) — Costs are 60/4h, 35/6h and 60/5h, all under the limits and none uses web-form or plug-in-check. But the cart has no written outcome for people sent away, which weakens dignity.
- **builder** (confidence 0.70) — Adding paper-disposition to the cart gives it $80 and exactly 7 hours, still legal. The test is stopwatch tallies with no names, so it is workable on both Saturdays.
- **dreamer** (confidence 0.65) — Mechanisms differ by where triage happens: self-read at the door, a person inside, a mobile station in the corridor. A hybrid exists but would break the 7 hour cap.
- **empath** (confidence 0.70) — A first-time visitor without a phone is best served by a person who explains a no kindly. The greeter stays the recommendation; the cart leaves people with only a spoken answer.

Resolution: 1 add, 1 edit, 1 change (plus 3 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Rechecked proposal.json: cart now lists three components at $80 and 7h, within the cap. No pilot uses web-form or plug-in-check. Each prose field is under 80 words, so nothing to retract.
- **builder** (confidence 0.80) — The recommended greeter pilot is $35 and 6h with a stopwatch test, 90% within three minutes, and a stated switch to the door sign on failure. Concrete enough to run.
- **dreamer** (confidence 0.70) — No new mechanism was missed that fits the limits; the photo-sets table duplicates the greeter's inside-the-room position at a higher cost.
- **empath** (confidence 0.75) — The recommendation still favours people without phones who need a kind explanation. The cart's slip now protects sent-away visitors, so its grade holds.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.80) — Rechecked proposal.json: cart now lists three components at $80 and 7h, within the cap. No pilot uses web-form or plug-in-check. Each prose field is under 80 words, so nothing to retract.
- **builder** (confidence 0.80) — The recommended greeter pilot is $35 and 6h with a stopwatch test, 90% within three minutes, and a stated switch to the door sign on failure. Concrete enough to run.
- **dreamer** (confidence 0.70) — No new mechanism was missed that fits the limits; the photo-sets table duplicates the greeter's inside-the-room position at a higher cost.
- **empath** (confidence 0.75) — The recommendation still favours people without phones who need a kind explanation. The cart's slip now protects sent-away visitors, so its grade holds.

Resolution: no deltas.

## Ledger

6 deltas across 3 passes: 4 add, 1 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 4 add, 1 edit, 1 change | builder, dreamer, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
