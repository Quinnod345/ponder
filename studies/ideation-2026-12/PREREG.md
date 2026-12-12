# Ideation benchmark protocol

This is a separate study of decision ideation. The review study and its
historical comparisons retain their own inputs, methods and results.

## Questions and matrix

Does Ponder help an agent devise useful alternatives, choose a feasible pilot
and revise that choice when evidence changes? Does the current pin improve on
the latest packaged release?

Compare strong single-pass ideation, an unstructured second pass, the v1.1.2
Ponder release and the current Ponder pin. Two providers, two synthetic briefs
and two repeats yield 32 core jobs. All 16 repair-desk jobs also receive a
requirements change after the initial output is saved. Run v1.0.0 and the
unshipped candidate on the same two original briefs and repeats only if the
contestant budget remains. This adds up to 16 exploratory jobs. The exact
revisions, seed, models, concurrent workers and limits live in `plan.json`.

Every arm gets the same synthetic brief, resource catalog, decision criteria
and output contract. Fresh CLI sessions start with medium effort, an isolated
home, a fixture-only workspace and tool networking disabled. Multipass
receives one additional request to challenge and improve its first submission.
Ponder uses the same decision rubric as a custom lens, its pinned engine and
bundled skill, with two to three passes. The models choose the mechanisms and
their recommendation. There is no canonical winning idea.

## Scores and practical thresholds

The hard-constraint checker independently sums cost and staff hours, applies
required and forbidden tags and checks that every component remains available.
It evaluates all three options and the recommendation. Count feasible options
with different component sets. The repair amendment also checks that the new
recommendation is feasible and every prior option made infeasible by the update
is explicitly retired. A missing, invalid or refused proposal earns zero for
these checks. Allowance blocks before model work have no quality score.

Two independent blind judges each see the same brief, active constraints and
opaque proposal IDs. They grade distinct mechanisms, fit to the intended
visitor, clarity of the decision and fallback tradeoff, and testability. Each
axis is scored 0, 1 or 2. Sum and scale to 100. A missing output scores zero.
Report method and revision comparisons for each contestant model separately,
with both judges' results and their agreement.

`JUDGE.md` fixes the four scoring anchors. Each judge scores shuffled batches
of up to five proposals for the same case and stage. The saved labels and
mechanical constraint checks can be rescored without new model calls.

| Comparison | Meaningful improvement |
|---|---|
| Decision usefulness | At least +10 points under each judge, with at most 10 points lost in recommendation feasibility |
| Recommendation feasibility | At least +25 percentage points, with at most 5 usefulness points lost under either judge |
| Options | At least one more feasible distinct option per run, with the same usefulness guard |
| Evidence change | At least +25 percentage points on feasible revision and explicit retirements |

The improving difference must also have a 90% stratified bootstrap interval
that excludes zero. Resample runs within each case and arm with a fixed seed.
Use the same rules in the opposite direction for regressions. Compare the
current pin to each baseline and the release, and label extra-version results
exploratory. Report wall time, tools, reported tokens and cap/refusal outcomes,
even when a benefit misses the bar. Show each case and every missing cell.

## Budget and stop conditions

Use the existing signed-in subscriptions after checking included allowance
and overage status. Stop a provider lane on a quota block and preserve the
attempt. Each initial job and amendment has the same wall limit across arms.
The study clock and launch caps include retries. Retry one transport failure
that terminates before any model tool or answer. Do not retry a refusal, scored
cap or unfavorable result. No outcome-based stopping. Grade after the
contestants finish. Randomize blind batches with the documented seed.

Each repeat records the CLI build. If a build changes mid-study, report the
affected cells and check whether there are enough same-build repeats to
support the same conclusion.

Save prompts, settings, CLI build, outputs, consumption, transcripts and
Ponder ledgers. Held-out checks and blind IDs remain outside the fixture
workspaces. Synthetic cases measure two constrained decisions, with limited
replication. A positive result would apply to these case conditions.

The walkthrough will trace the first current-pin Sonnet repair-desk trial,
chosen before launch regardless of its score.
