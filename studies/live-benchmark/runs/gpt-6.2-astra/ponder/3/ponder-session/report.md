# Ponder — Bug-fix plan for target-app and webhook-billing-slice

`bug-fix-plan` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:31:14.657Z

| | |
|---|---|
| Subject | Bug-fix plan for target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 22 total · 22 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.09 | 0.09 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.02 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.65 | — | — | The first pass will identify problems in UI failure states and billing retry handling. |
| 2 | 0.12 | 0.09 | 0.03 | Tracing failure boundaries should confirm the billing findings and may refine handling of invalid inputs or failure responses. |
| 3 | 0.04 | 0.00 | 0.04 | The added route findings should hold. A scope check may narrow an impact or recommendation. |
| 4 | 0.02 | 0.00 | 0.02 | The final route, privacy, billing and state transition checks should leave the plan stable. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort m · correctness — Campaigns can acquire members from another tenant
  The campaign lookup checks the current tenant, but the member lookup checks only the member ID. The insert can therefore associate a tenant’s campaign with someone else’s member.
  Evidence: `target-app/src/actions/team-actions.js:12`
  Do: Scope the member lookup and insertion to the campaign’s tenant. Test that a mixed-tenant batch is rejected without creating any links.

- **f-0002** · should · score 2 · confidence 0.96 · effort s · state-and-concurrency — A failed batch can leave some members attached
  Each insert runs separately. A later failure can leave earlier links in place, and repeating the request attempts those inserts again.
  Evidence: `target-app/src/actions/team-actions.js:14`
  Do: Validate the requested member set and write the associations in one transaction. Enforce uniqueness on the campaign and member pair and make retries idempotent.

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0016** · must · score 1 · confidence 0.98 · effort m · state-and-concurrency — A worker failure permanently suppresses the webhook retry
  The handler inserts the event ID before applying the upgrade. If the worker fails, the handler returns 500, but the next delivery finds the recorded ID and returns 200 without completing the upgrade.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12`
  Do: Claim the event and apply the upgrade in one database transaction on a single connection. Acknowledge after commit. Test failure followed by redelivery. Reconcile existing receipts against fulfilled purchases before retrying any missing grants.
  _Revised: p1 edit recommendation_

- **f-0017** · must · score 1 · confidence 0.98 · effort m · correctness — Checkout completion can grant seats before payment succeeds
  The handler upgrades every checkout.session.completed event without checking payment_status. Delayed payment methods can complete checkout while still unpaid, and the handler ignores subsequent payment-success events.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22`
  Do: Gate fulfillment on the eligible payment state for the purchased product. Handle delayed payment success and deduplicate fulfillment by checkout session so a purchase grants seats once.

- **f-0021** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — Two events for one checkout can grant the same seats twice
  Deduplication uses event.id alone. If Stripe emits distinct completion events for one checkout session, each enters the worker and increments the organization’s seats.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:13`, `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Record a unique fulfillment for the checkout session or internal purchase in the same transaction as the seat grant. Verify that two distinct events for one purchase produce one grant, while two purchases both count.

- **f-0022** · should · score 2 · confidence 0.99 · effort s · error-handling — Webhook parse and receipt errors escape the handler
  A malformed signed body or a failed receipt insert rejects the handler before it can construct a response. Worker errors follow a different path that returns the underlying exception text to the sender.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Validate the signed event envelope before recording it. Return a controlled 400 for malformed events and a retryable 5xx for database failures. Log exception details internally with the event ID when available.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0018** · must · score 1 · confidence 0.98 · effort m · state-and-concurrency — Concurrent purchases can lose a seat increase
  Two purchases for the same organization can read the same seat_limit, independently add their quantities, and overwrite each other. Both handlers can succeed while only one increase survives.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Increment seat_limit inside the UPDATE or lock the organization row within the fulfillment transaction. Test two distinct purchases together and verify that both quantities are added.

- **f-0019** · must · score 1 · confidence 0.98 · effort m · correctness — Billing email is an ambiguous key for granting entitlements
  The worker matches customer_email against billing_email and uses the first row. Missing or changed email prevents fulfillment, and a shared billing address can select the wrong organization.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7`
  Do: Bind checkout to an organization using a verified, persistent customer or internal purchase ID with a unique database mapping. Reject unresolved or ambiguous mappings before granting entitlements.

- **f-0020** · must · score 1 · confidence 0.98 · effort m · boundary-conditions — Unvalidated checkout metadata controls the tier and seat grant
  Missing metadata silently grants Pro and five seats. Any nonempty tier is accepted and Number() can produce a negative, fractional or non-finite seat count, causing a wrong entitlement or a failed update.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`
  Do: Resolve tier and quantity from a trusted purchase or price mapping. Validate the tier and positive, bounded integer quantity before updating the organization. Cover missing and invalid metadata.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0005** · must · score 1 · confidence 0.98 · effort m · correctness — Choosing Pro sends the Business plan to checkout
  The $29 Pro and $99 Business buttons pass distinct tier values, but startUpgrade always sends business as the checkout plan. A Pro selection can initiate a higher-priced purchase.
  Evidence: `target-app/src/screens/billing.jsx:5`
  Do: Use the selected tier for the checkout plan. Test both buttons against the price and plan shown on their cards.

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0006** · must · score 1 · confidence 0.98 · effort m · error-handling — A failed summary request leaves the dashboard loading forever
  Only the success handler clears isLoading. On an initial rejection, the loading branch returns before the error banner can render.
  Evidence: `target-app/src/screens/dashboard.jsx:16`
  Do: Settle the active request into an error state that exits loading. Test that a rejected request replaces the skeleton with the error message.

- **f-0007** · should · score 2 · confidence 0.96 · effort s · state-and-concurrency — Changing the dashboard API can show a stale summary or error
  The effect reruns when api changes, but keeps the previous loading and error state and accepts late results from the old request. A successful replacement request can still display the earlier error.
  Evidence: `target-app/src/screens/dashboard.jsx:9`
  Do: Reset request state when api changes and cancel or ignore the previous request during cleanup. Test a change of API where responses settle in reverse order.

- **f-0008** · should · score 2 · confidence 0.96 · effort s · correctness — The setup wizard discards the values entered on its first step
  Neither input is read. Next sets the step to configure, which falls through to Workspace Overview and unmounts both fields.
  Evidence: `target-app/src/screens/dashboard.jsx:34`
  Do: Carry the intended setup values into a real configuration step and persist them on completion. Remove any fields that setup does not use. Test that Next preserves the entered priority.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0009** · must · score 1 · confidence 0.98 · effort m · correctness — Invitations disclose each participant’s score by name
  Each completed row pairs a participant’s name with an individual percentage. The survey promises that leadership sees only a combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:21`, `target-app/src/screens/survey.jsx:10`
  Do: Remove individual scores from the invitations response and table. Retain completion status and verify that a campaign viewer cannot retrieve named scores.

- **f-0010** · must · score 1 · confidence 0.98 · effort m · correctness — The invitations roster exposes participant-specific magic links
  Each named row prints the full survey path and its participant token. Anyone able to view the roster can copy the same link issued to that participant.
  Evidence: `target-app/src/screens/invitations.jsx:22`
  Do: Omit survey tokens from roster data and provide a resend action that delivers a fresh link directly to its intended recipient.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0012** · must · score 1 · confidence 0.98 · effort m · boundary-conditions — Combined results and the PDF link unlock below the privacy minimum
  The survey promises at least three completed checkups. The results guard opens at one, showing the first respondent’s score as the aggregate and offering the PDF link.
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/survey.jsx:10`
  Do: Use the three-completion rule for the score, export link and empty-state copy. Enforce it in the results and PDF endpoints as well. Cover counts zero through three and missing counts.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0014** · should · score 2 · confidence 0.96 · effort s · boundary-conditions — Webhook signatures have no freshness check
  The verifier authenticates the timestamp as text but never checks its age. An old signed delivery still passes verification even if its event ID is no longer retained.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6`
  Do: Use Stripe’s verifier with a bounded timestamp tolerance, or validate a numeric timestamp against a trusted clock before accepting the signature. Cover expired and future timestamps.

- **f-0015** · should · score 2 · confidence 0.96 · effort s · correctness — Secret rotation can reject valid webhook deliveries
  Object.fromEntries retains only the last v1 signature. When Stripe includes signatures for overlapping secrets, a valid signature for the configured secret can be discarded.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`
  Do: Retain all v1 signatures and accept a match against any valid candidate using constant-time comparison. Exercise both signature orders during rotation.

### target-app/src/router.js `u3`
`target-app/src/router.js`

- **f-0004** · should · score 2 · confidence 0.96 · effort s · correctness — The legacy export route points to a missing screen
  The route for /settings/legacy-export names src/screens/legacy-export.jsx, which is absent from the supplied app. A component loader cannot resolve that target.
  Evidence: `target-app/src/router.js:7`
  Do: Restore the export screen if the route is supported, or retire the route and redirect old links to a supported destination. Check that every registered target resolves.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0003** · note · score 4 · confidence 0.96 · effort s · correctness — The query tag keeps parameters separate from SQL text
  The tag emits positional placeholders and returns the original values separately. All visible callers use template interpolation for data values.
  Evidence: `target-app/src/lib/safe-query.js:9`
  Do: Preserve parameter binding when changing the membership queries.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0011** · note · score 4 · confidence 0.96 · effort s · maintainability — The legacy settings modal has no visible caller
  The component is present on disk, but the router and other supplied modules do not reference it.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3`
  Do: Confirm reachability before scheduling changes to this component.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0013** · note · score 4 · confidence 0.96 · effort s · correctness — The survey states the three-participant reporting contract
  Participants are told that leadership receives only a combined reading after three completions. This defines the threshold for results and the privacy boundary for the invitations roster.
  Evidence: `target-app/src/screens/survey.jsx:10`
  Do: Keep the survey promise aligned with the rules enforced on reporting surfaces.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — The query helper binds all dynamic values. The campaign lookup is tenant-scoped and the member lookup is unscoped. The router's absent export screen is distinct from the existing unreferenced modal.
- **builder** — The event insert and organization update are separate queries. Receipt and fulfillment need a shared commit, plus a recovery procedure for previously recorded events.
- **dreamer** — The seat update writes an absolute value from an earlier read. Two different paid purchases can therefore conflict even with perfect per-event deduplication.
- **empath** — The roster shows names beside scores, and results and PDF navigation become visible after one completion. Both conflict with the participant disclosure on the survey.

Resolution: 1 edit (plus 20 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — All six route targets were checked on disk. Only legacy-export is missing. The code shows the PDF link, but the PDF endpoint itself is outside the supplied files.
- **builder** — JSON parsing and receipt insertion precede the route’s try block. The worker catch returns the raw exception message, making failure responses depend on where the exception arose.
- **dreamer** — The receipt key is a Stripe event ID, whereas the side effect adds seats for a checkout session. Separate events for the same purchase need a common fulfillment key.
- **empath** — The checkout buttons advertise two different prices. Each button’s selected value reaches the callback helper, which replaces the plan with business. The checkout finding holds independently of downstream pricing.

Resolution: 2 add.

### Pass 3

- **skeptic** — The email lookup reads rows[0] after checking only for zero rows. The recommendation uses a stable purchase mapping and does not depend on the existence of duplicate emails in production.
- **builder** — The duplicate event branch returns 200 before the worker. The worker writes the previously calculated seat total. A receipt transaction and an atomic increment address separate failure cases.
- **dreamer** — The worker never reads checkoutSession.id. The proposed purchase constraint covers distinct deliveries for one purchase, and leaves distinct purchases eligible for separate grants.
- **empath** — The one-answer threshold, named individual score and printed survey path each appear on a routed screen. The PDF finding describes link visibility and calls for checking the endpoint at implementation time.

Resolution: no deltas.

### Pass 4

- **skeptic** — The router references five present components and one absent export component. The legacy modal has no import or route, and the SQL helper supplies placeholders and bound values.
- **builder** — Only the dashboard success path clears loading. The catch sets error, and loading renders first. The effect also lacks cleanup when the API dependency changes.
- **dreamer** — The setup transition selects configure, but only welcome has a branch and neither input has a consumer. The membership loop similarly has no enclosing transaction in the supplied action.
- **empath** — The price labels, participant privacy copy and results empty-state copy confirm the user-visible mismatches. The billing retry and seat-count recommendations include separate acceptance checks for lost and duplicated grants.

Resolution: no deltas.

## Ledger

23 deltas across 4 passes: 22 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 20 add, 1 edit | builder |
| 2 | 2 add | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
