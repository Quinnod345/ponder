# Ponder — Audit target-app and webhook-billing-slice

`audit-target-app-and-webhook-billing-sli-2026-12-10` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:27:47.539Z

| | |
|---|---|
| Subject | Audit target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 20 total · 20 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.10 | 0.20 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.55 | — | — | Reviewing both slices will expose correctness and failure-handling gaps at caller boundaries, especially where billing state changes depend on webhook processing. |
| 2 | 0.18 | 0.20 | 0.02 | A second look at the dashboard wizard, result props, and checkout worker will probably add one or two findings or narrow their assumptions while retaining the core privacy and billing defects. |
| 3 | 0.04 | 0.00 | 0.04 | Independent checks of route targets, promise state, and each billing transition should leave the issue set intact. Wording may need a small correction if any contract is stronger than the supplied code supports. |
| 4 | 0.00 | 0.00 | 0.00 | A final review of evidence anchors, priority, and implementation dependencies should confirm the current findings without revisions. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `target-app.src.actions.team-actions.js`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — Campaign attachment can link members from another tenant
  The campaign lookup checks the current tenant, but the member lookup checks only the member ID. This function can write a campaign membership that crosses tenant boundaries.
  Evidence: `target-app/src/actions/team-actions.js:12`, `target-app/src/actions/team-actions.js:3-16`
  Do: Scope member selection to the campaign tenant. Enforce the tenant match at the write boundary and cover cross-tenant member IDs in an authorization test.

- **f-0002** · should · score 1 · confidence 0.94 · effort m · state-and-concurrency — Batch member attachment can commit only part of the request
  The action inserts one membership at a time with no transaction of its own. A later write failure can leave earlier memberships committed, and a retry attempts those inserts again.
  Evidence: `target-app/src/actions/team-actions.js:11`, `target-app/src/actions/team-actions.js:11-19`
  Do: Use one transactional, set-based insert for the eligible members. Make duplicate selections and retries idempotent with a unique campaign/member key and conflict handling.

### target-app/src/screens/billing.jsx `target-app.src.screens.billing.jsx`
`target-app/src/screens/billing.jsx`

- **f-0005** · must · score 1 · confidence 0.99 · effort s · correctness — The Pro button requests the Business plan
  The $29 Pro button passes pro into startUpgrade, but the checkout payload always sets plan to business. The callback receives the Pro choice only in sourceTier.
  Evidence: `target-app/src/screens/billing.jsx:5`, `target-app/src/screens/billing.jsx:4-19`
  Do: Set plan from the selected tier and verify that each button requests the matching checkout plan and price.

### target-app/src/screens/invitations.jsx `target-app.src.screens.invitations.jsx`
`target-app/src/screens/invitations.jsx`

- **f-0007** · must · score 1 · confidence 0.98 · effort m · correctness — Invitations display each participant's individual score
  The table pairs each completed participant's name with an individual score. This exposes a named survey result despite the survey telling participants that company leadership sees a combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:21`, `target-app/src/screens/invitations.jsx:10-22`, `target-app/src/screens/survey.jsx:8-11`
  Do: Remove individual scores from the invitations UI and from invitation response data available to campaign viewers. Keep invitation completion status separate from survey results.

### target-app/src/screens/results.jsx `target-app.src.screens.results.jsx`
`target-app/src/screens/results.jsx`

- **f-0009** · must · score 1 · confidence 0.99 · effort m · boundary-conditions — Results unlock before the promised three-completion threshold
  Results and the PDF link render after one completion, while the survey promises a combined reading only after three. At one completion, the displayed aggregate reflects one participant's submission.
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/results.jsx:3-17`, `target-app/src/screens/survey.jsx:8-11`
  Do: Use a shared minimum of three eligible completions across the UI and server-side aggregate and PDF authorization. Align the empty-state copy and verify the behavior at one, two, and three completions.

### webhook-billing-slice/src/routes/stripe-webhook.js `webhook-billing-slice.src.routes.stripe-webhook.js`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort m · state-and-concurrency — Webhook retries skip upgrades after a processing failure
  The handler records the event before applying the upgrade. If the worker fails after the insert persists, the next delivery finds the event ID and returns HTTP 200 without applying the upgrade.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12`, `webhook-billing-slice/src/routes/stripe-webhook.js:11-27`, `webhook-billing-slice/src/workers/billing-worker.js:14-20`
  Do: Commit the event record and all upgrade writes in one database transaction. Acknowledge completed duplicates and let failed processing roll back for retry. Reconcile historical event records with purchase and entitlement records before replaying affected purchases.
  _Revised: p1 edit recommendation_

- **f-0014** · should · score 1 · confidence 0.94 · effort m · correctness — Checkout completion can grant an upgrade before payment settles
  The route applies an upgrade for every checkout.session.completed event without checking payment_status. If the integration accepts delayed payment methods, Checkout can complete while payment is still pending.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:23`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-25`, `webhook-billing-slice/src/workers/billing-worker.js:1-4`
  Do: Check the checkout payment status before granting entitlements. For delayed methods, handle asynchronous payment success and enforce exactly one entitlement change per paid checkout session.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0015** · should · score 2 · confidence 0.97 · effort s · error-handling — Webhook failures escape the handler or expose internal error text
  Body reading, JSON parsing, and the event write are outside the route's catch block. Worker failures reach the catch block, which echoes the exception message in the HTTP response.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`, `webhook-billing-slice/src/routes/stripe-webhook.js:4-28`
  Do: Validate the signed event envelope and handle failures at the route boundary. Return controlled status codes and generic response bodies, and log processing details internally for investigation.

### webhook-billing-slice/src/workers/billing-worker.js `webhook-billing-slice.src.workers.billing-worker.js`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0017** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Concurrent upgrades can lose purchased seats
  The worker reads the current seat limit, computes a total in JavaScript, and writes that total back. Two distinct checkout events can read the same starting limit and overwrite each other's seat increase.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15`, `webhook-billing-slice/src/workers/billing-worker.js:6-19`
  Do: Increment the seat limit atomically in the database within the event transaction. Verify that concurrent upgrades preserve both increments.

- **f-0016** · must · score 1 · confidence 0.94 · effort m · correctness — Billing upgrades resolve organizations by email alone
  The worker selects organizations by checkout customer email and updates the first row. If an address is shared, the lookup can pick the wrong organization. If the stored billing email changes, the upgrade can miss its organization.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7`, `webhook-billing-slice/src/workers/billing-worker.js:1-19`
  Do: Resolve the organization through a persisted, unique mapping to the Stripe customer or server-created checkout session. Verify that the mapping agrees with the purchased organization and require exactly one update target.
  _Revised: p2 edit detail_

- **f-0018** · should · score 1 · confidence 0.97 · effort s · boundary-conditions — Billing applies unchecked plan and seat metadata
  The worker writes the supplied tier and coerces the seat value with Number. It has no allowlist or bounds check, so unrecognized tiers and invalid quantities can reach the update.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`, `webhook-billing-slice/src/workers/billing-worker.js:1-4`, `webhook-billing-slice/src/workers/billing-worker.js:14-19`
  Do: Derive the plan and quantity from trusted checkout data. Validate the tier and a bounded positive integer seat increment before changing entitlements. Preserve any explicitly supported defaults.

- **f-0020** · should · score 2 · confidence 0.93 · effort m · state-and-concurrency — Out-of-order checkout events can overwrite a newer plan
  Each distinct checkout completion updates plan_tier unconditionally. If multiple checkouts for the same organization select different tiers, a late delivery for an older purchase can overwrite the plan from a newer purchase.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:18`, `webhook-billing-slice/src/workers/billing-worker.js:14-20`, `webhook-billing-slice/src/routes/stripe-webhook.js:12-24`
  Do: Apply plan changes using the authoritative purchase sequence or current subscription state. Make the tier update conditional on that state within the transaction, and verify that reverse delivery order preserves the intended tier and all valid seat credits.

### target-app/src/router.js `target-app.src.router.js`
`target-app/src/router.js`

- **f-0004** · should · score 1 · confidence 0.99 · effort s · correctness — Legacy export route points to a missing screen
  The router maps /settings/legacy-export to src/screens/legacy-export.jsx, which is absent from the supplied app tree.
  Evidence: `target-app/src/router.js:7`, `target-app/src/router.js:1-8`
  Do: Confirm whether the route is still supported. Restore its screen if supported, or remove the stale mapping and update any route references. Check that registered screen paths resolve.

### target-app/src/screens/dashboard.jsx `target-app.src.screens.dashboard.jsx`
`target-app/src/screens/dashboard.jsx`

- **f-0006** · should · score 1 · confidence 0.99 · effort s · error-handling — Dashboard requests can leave a permanent loader or stale state
  The rejection handler leaves isLoading true, so an initial failure keeps the skeleton visible and hides the error. When api changes, the effect starts a new request without resetting state or ignoring stale callbacks.
  Evidence: `target-app/src/screens/dashboard.jsx:16`, `target-app/src/screens/dashboard.jsx:4-26`
  Do: Reset loading and error when a summary request starts, and settle loading on success and failure. Use effect cleanup to ignore or cancel obsolete requests and verify that an initial rejection and a later successful reload both render correctly.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation_

- **f-0019** · should · score 2 · confidence 0.98 · effort m · correctness — Dashboard setup silently discards entered values
  The welcome step displays priority and schema version fields. Next only changes currentStep, and the component never reads or saves either field before replacing the setup screen with the overview.
  Evidence: `target-app/src/screens/dashboard.jsx:34`, `target-app/src/screens/dashboard.jsx:28-43`
  Do: Wire required setup values into validated form state and save them before advancing. Remove fields the setup flow does not consume.

### webhook-billing-slice/src/lib/webhook-crypto.js `webhook-billing-slice.src.lib.webhook-crypto.js`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0012** · should · score 2 · confidence 0.99 · effort s · correctness — Webhook verification keeps only the last v1 signature
  The header parser converts all key/value pairs into an object, which discards earlier v1 signatures. A delivery carrying multiple signatures can fail when the valid signature for the configured secret appears earlier in the header.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`, `webhook-billing-slice/src/lib/webhook-crypto.js:4-14`
  Do: Use Stripe's header parser and verifier, or retain and validate all v1 entries and accept a timing-safe match for any one of them. Verify signature rotation behavior.

- **f-0011** · should · score 2 · confidence 0.98 · effort s · boundary-conditions — Webhook signatures have no freshness check
  The verifier requires a timestamp and includes it in the signature calculation, but it never checks whether the signed timestamp is within an acceptable delivery window. The route's event-ID deduplication only covers events already recorded in the database.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6`, `webhook-billing-slice/src/lib/webhook-crypto.js:3-14`, `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`
  Do: Use Stripe's verifier with timestamp tolerance and preserve event-ID deduplication. Check both fresh and expired signed deliveries in regression tests.

### target-app/src/screens/legacy-v1-modal.jsx `target-app.src.screens.legacy-v1-modal.jsx`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0008** · could · score 2 · confidence 0.97 · effort xs · correctness — Legacy modal heading has insufficient text contrast
  The open legacy modal specifies #ccc text on a white background. The heading inherits a foreground and background pair with about 1.6 to 1 contrast in the supplied component.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:6`, `target-app/src/screens/legacy-v1-modal.jsx:3-8`
  Do: Use a text color that meets the contrast requirement on the modal background and verify the open state.

### target-app/src/screens/survey.jsx `target-app.src.screens.survey.jsx`
`target-app/src/screens/survey.jsx`

- **f-0010** · could · score 2 · confidence 0.94 · effort xs · correctness — Survey rating controls have no programmatic labels
  The question prompt labels the fieldset through its legend, while the number input itself has no associated label. Assistive technology can announce the group and still expose an unnamed control.
  Evidence: `target-app/src/screens/survey.jsx:18`, `target-app/src/screens/survey.jsx:14-19`
  Do: Associate each number input with its question prompt, and verify that the rating control has an accessible name.

### target-app/src/lib/safe-query.js `target-app.src.lib.safe-query.js`
`target-app/src/lib/safe-query.js`

- **f-0003** · note · score 4 · confidence 0.99 · effort xs · correctness — Query builder binds interpolated values
  The tag keeps interpolated values separate from SQL text and emits positionally matched PostgreSQL placeholders. Both queries and inserts in the only visible caller use the tag for values.
  Evidence: `target-app/src/lib/safe-query.js:1`, `target-app/src/lib/safe-query.js:1-10`, `target-app/src/actions/team-actions.js:4-16`
  Do: Preserve parameter binding when changing the campaign action.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.96) — The SQL helper separates values from query text, so the tenant defect is missing member authorization rather than injection. The invitations finding is limited to the score shown alongside a participant name and makes no claim about raw responses or the page's authorization. The retry failure depends on the event insert persisting, which is explicit in the handler's sequence unless an unseen caller wraps both statements in a transaction. NOT DONE.
- **builder** (confidence 0.95) — A dashboard fix should make each fetch settle its own state and protect newer data from stale callbacks, because the effect explicitly re-runs when api changes. For paid checkouts, the safe reconciliation point is one logical purchase tied to the checkout session, with Stripe event deduplication still used for delivery retries. NOT DONE.
- **dreamer** (confidence 0.93) — The excerpts connect independently visible failures: survey promises are contradicted by the results threshold and by the invitations table, and the webhook ledger records receipt before the worker applies entitlements. The router also registers an absent screen while the existing legacy modal has a separate contrast defect. Recheck checkout producer and onboarding assumptions in pass 2 because those callers are absent or incomplete. NOT DONE.
- **empath** (confidence 0.93) — Privacy disclosure and incorrect or lost paid plan updates belong at the top of the plan. The legacy route is a confirmed broken registration but the supplied slice does not show its traffic, so should is appropriate. The dashboard failure affects the first load and deserves a recovery path. NOT DONE.

Resolution: 2 edit (plus 18 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.98) — All 43 initial evidence anchors resolve. The route scan finds no legacy-export screen and no import tying the legacy modal to that route. The search finds no aggregate loader or invitation authorization code, so the findings should stay with the visible threshold and named score and leave backend protections as implementation work. The supplied checkout code also does not establish whether delayed methods are enabled.
- **builder** (confidence 0.93) — Preserve the seat increment and tier transition as separate operations within the same purchase transaction: the first is additive, while the second must follow the authoritative plan transition. At the route boundary, use the event ID for delivery and a purchase key for entitlement application. Restrict checkout organization resolution to a stable account mapping and preserve a diagnosed failure if the mapping is absent.
- **dreamer** (confidence 0.94) — The dashboard welcome inputs have no consumer and Next only flips currentStep, so values users enter disappear. The worker also writes its target tier whenever any distinct completion is delivered, allowing delivery order to decide the final tier independently of the seat increment race. Add both findings. NOT DONE.
- **empath** (confidence 0.94) — A dashboard form that silently drops entered setup values warrants a fix after access and billing issues. Keep the payment-status finding at should because its immediate impact depends on enabled payment methods, and leave uncertain assumptions about missing props out of the plan. The incorrect checkout plan and seat loss remain must findings. NOT DONE.

Resolution: 2 add, 2 edit.

### Pass 3

- **skeptic** (confidence 0.96) — The welcome inputs have no identifier, state binding, or save path, and the click handler only selects the overview. The plan write has no comparison with an earlier applied purchase, while increment loss follows from an independently stale seat read. Both pass 2 findings survive without assumptions about absent UI loaders or the database schema. DONE.
- **builder** (confidence 0.94) — The recommendations call for state cleanup and a settled error state on dashboard requests, a tenant-scoped atomic membership insert, and a database transaction to tie recorded events to applied changes. Plan ordering calls for purchase sequence or authoritative subscription state, allowing a fix without dropping valid additive seat credits. DONE.
- **dreamer** (confidence 0.95) — The route inventory check found exactly one missing component and confirmed the two legacy paths have different names. Across billing, delivery deduplication, organization resolution, seat arithmetic, and plan ordering fail at different boundaries even when they share a transaction. No additional issue survived the check for supplied caller evidence. DONE.
- **empath** (confidence 0.95) — The severity split still fits the visible impact: a checkout plan mismatch, premature survey disclosure, wrong-tenant links, and lost paid entitlements can affect ordinary actions. Modal contrast is confirmed at 1.61 to 1, but there is no visible route or importer for the modal. Delayed payment is supported only as a conditional failure case. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.98) — All 48 evidence anchors in the live ledger resolve to the supplied files and line ranges. The route registrations, first dashboard rejection path, and two checkout button arguments are directly visible. The plan is limited to behavior present in the slices, with missing backend or payment configuration treated as an implementation dependency or explicit condition. DONE.
- **builder** (confidence 0.95) — The plan can be implemented through the existing campaign action, screen routes, signature verification, webhook handler, and billing worker. The transactional receipt and atomic increment can be shipped together, while the stable organization mapping and authoritative purchase state define which entitlement to change. The survey plan addresses the visible UI and calls for matching aggregate and PDF checks at the server boundary. DONE.
- **dreamer** (confidence 0.96) — The final cross-file read checks each promise against the behavior it describes. The survey threshold and invitations table each disclose different result information, so both need fixes. In billing, the successful-purchase identity, upgrade transaction, and final plan ordering are distinct requirements. DONE.
- **empath** (confidence 0.95) — Seven must findings concern tenant or participant isolation, wrong plan requests, and paid entitlements applied to the wrong organization or lost on failure or concurrent delivery. The remaining severity levels reflect directly supported defects and conditional impacts, including the less visible legacy modal. DONE.

Resolution: no deltas.

## Ledger

24 deltas across 4 passes: 20 add, 4 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 18 add, 2 edit | builder |
| 2 | 2 add, 2 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
