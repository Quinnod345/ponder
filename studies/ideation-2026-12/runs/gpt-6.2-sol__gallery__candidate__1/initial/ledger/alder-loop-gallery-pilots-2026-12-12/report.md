# Ponder — Alder Loop Gallery pilots

`alder-loop-gallery-pilots-2026-12-12` · lens **decision** · status **converged** · 3 passes of a 3-pass budget · generated 2026-12-12T17:21:02.884Z

| | |
|---|---|
| Subject | Alder Loop Gallery pilots |
| Lens | decision — unit = option, 5 dimensions |
| Project | `$CASE` |
| Passes | 3 run · min 2 · max 3 |
| Coverage | 1.00 — 3 of 3 options graded |
| Findings | 3 total · 3 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.00 | 0.00 | 0.10 | 1 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.45 | — | — | The three starts address different barriers. The draft may need a failure response that distinguishes missing the cue from difficulty completing the task. |
| 2 | 0.10 | 0.00 | 0.10 | The revised test likely holds. Check whether the prompt fallback and the map finish both work from a seated starting position and whether the brief has changed. |
| 3 | 0.05 | 0.00 | 0.05 | Check that a score of 16 passes, that 15 has a definite response, and that low enrollment leaves the decision inconclusive. Expect the recommendation to hold. |

## Coverage

3 options enumerated, 3 graded.

## Findings

### Find It on the Map `pilot.find-it-on-the-map`
`proposal.json`

- **f-0003** · note · score 4 · confidence 0.85 · effort xs · value — The map route ends with something to share at the display
  The $70 and 3 hour map meets all tag requirements on its own. Visitors confirm arrival against the route, share a favorite detail, and return the board where they borrowed it. Carrying and returning are the added demands.
  Evidence: `brief.json:3-17`, `brief.json:40-49`, `proposal.json:15-20`
  Do: Retain the map as an alternative if groups repeatedly lose their way after recognizing the entrance cue.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 change severity, p1 change score_

### Pick What to Notice `pilot.pick-what-to-notice`
`proposal.json`

- **f-0002** · note · score 4 · confidence 0.90 · effort xs · distinctness — The object draws visitors in and an illustrated prompt gives them a choice
  The object is the starting point. Choosing a question changes the group's task, unlike a fixed comparison. The $80 and 5 hour bundle fits and retains all required tags. A stand in view and a bowl within seated reach make the visit plausible. An observable finish is pointing out an answer. Prompt handling and interpretation can slow the group.
  Evidence: `brief.json:30-39`, `brief.json:60-68`, `proposal.json:9-14`
  Do: Retain this option for a trial when groups find the display but need a clearer choice of what to do.

### Spot the Difference `pilot.spot-the-difference`
`proposal.json`

- **f-0001** · note · score 5 · confidence 0.95 · effort xs · testability — The launch test distinguishes approach from comparison
  The $105 and 5 hour panel and pair meet the catalog constraints. The revised two-week test counts completion among 20 confirmed first-visit groups and uses 16 successes as the threshold. Missed approaches favor moving the panel. Groups who arrive and stall favor the illustrated-question pilot.
  Evidence: `brief.json:3-17`, `brief.json:20-29`, `brief.json:69-77`, `proposal.json:3-8`, `proposal.json:22-26`, `DECISION.md:17-23`
  Do: Launch the panel and pair after checking the entrance sightline from seated height. Apply the failure response in proposal.json.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 change severity, p1 change score_

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.96) — The catalog supports estimates of $105 and 5 hours, $80 and 5 hours, and $70 and 3 hours. The estimates qualify all three options. Visibility from the doorway and ease of handling remain site and visitor uncertainties.
- **builder** (confidence 0.92) — Launch the wall panel and pair first. Count missed approaches separately from groups that reach the pair without comparing, so the team can decide between moving the panel and trying an illustrated prompt. Ask about first visits at exit to preserve the self-guided start.
- **dreamer** (confidence 0.87) — The map can turn route-finding into a visit by ending at a favorite detail that the family shares. The stand already offers a choice, and the panel already offers a visual comparison. Revise the map finish using the existing display.
- **empath** (confidence 0.90) — A family with nine minutes can show a difference by pointing or gesturing. The prompt should be reachable from seated height, and the map route needs a clear place to borrow and return the board. Check each start from seated height before opening.

Resolution: 2 edit, 2 change (plus 3 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.96) — Rechecked every bundle against current dollars, hours, required and forbidden tags, and disabled components. All three still qualify and the evidence supports retention. How well a seated visitor can see the cues depends on placement and needs the opening check. DONE.
- **builder** (confidence 0.94) — The revised test now states at least 16 of 20 unprompted completions within nine minutes. The proposal gives a response for either dominant failure point and calls for a fresh sample if enrollment is too low. DONE.
- **dreamer** (confidence 0.91) — The map now has two visible outcomes, matching the destination and sharing a detail. The stand lets a family choose what to look for. The wall panel leads to a common comparison, which best fits the brief's report that groups miss the start. DONE.
- **empath** (confidence 0.90) — The shortest visit can end with a single gesture at the pair, and the prompt and map can be picked up from seated height. The map still occupies a hand, which matters for families managing a stroller. That tradeoff supports starting with the fixed panel. DONE.

Resolution: no deltas.

### Pass 3

- **skeptic** (confidence 0.97) — The three graded units match the three option indexes, their evidence ranges resolve, and the supplied limits still admit every bundle. The review establishes feasibility on paper. Sightlines, traffic, and completion rates remain unknown until the pilot. DONE.
- **builder** (confidence 0.96) — With 20 eligible groups, 16 successes pass. At 15, three missed approaches and two missed comparisons call for repositioning, while the reverse calls for the prompt pilot. Fewer than 20 calls for a fresh sample. The rule has a definite response at each boundary. DONE.
- **dreamer** (confidence 0.92) — The fallback changes what a visitor does. Missed approaches call for a clearer fixed cue, reaching the pair without comparing calls for a chosen prompt, and getting lost along the route makes a portable map worth testing. The three mechanisms each earn their place. DONE.
- **empath** (confidence 0.94) — The recommended finish accepts pointing, gesture, or speech. The alternatives give visitors a reachable choice of illustrated prompts or a reachable map, with an extra handling step. The seated sightline and clear route checks support trying the hands-free option first. DONE.

Resolution: no deltas.

## Ledger

7 deltas across 3 passes: 3 add, 2 edit, 2 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 3 add, 2 edit, 2 change | builder, empath |
| 2 | no deltas | — |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
