# Ideation benchmark implementation notes

## Amendment score correction

A mechanical smoke check before final scoring found that the last condition in the frozen validator returned revision text. JavaScript converted that text to `NaN` even when all amendment checks passed. `metrics.mjs` now converts the nonblank revision test to a Boolean before computing the 0 or 1 score. This applies the existing feasibility, retirement and revision-text checks. The contestant runs, rubric, comparison thresholds and blind proposal batches stayed as recorded. The original validator and checksum remain in `ed06a55`.

## Judge connection recovery

The first concurrent Astra queue paused on reconnect events carrying HTTP 429. The affected calls later exited successfully with terminal token usage and complete JSON for all expected proposal IDs. We verified ordinary included Codex usage was still available with no paid credits, accepted the completed responses from those saved attempts, and switched the remaining Astra batches to serial execution. The rubric, batch inputs and launch cap stayed the same.

## Saved artifacts

The runner masked session paths and skipped private reasoning blocks in the saved tool streams. Fixture directory listings still showed a local account name. A post-run scrub replaced that name in the archived copies before the leak scan and blind grading. The measured prompts, proposals and tool actions are retained.

The worked example includes two readable reports rendered from copies of the saved ledgers using the pinned CLI. Those replays are documentation. All quality and cost calculations use the original measured stages.
