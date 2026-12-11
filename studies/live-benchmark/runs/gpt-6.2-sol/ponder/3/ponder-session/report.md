# Ponder — Bug-fix audit of target-app and webhook-billing-slice

`bug-fix-audit` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:34:23.082Z

| | |
|---|---|
| Subject | Bug-fix audit of target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 22 total · 21 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.14 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | I expect boundary validation, recovery after failures, and duplicate billing delivery to account for the most important changes. |
| 2 | 0.15 | 0.14 | 0.01 | I expect to tighten a few payment and privacy recommendations once I compare the event, worker, and screen boundaries. The core defects should hold. |
| 3 | 0.03 | 0.00 | 0.03 | The source and purchase-state traces should hold. A narrow wording change is possible if a proposed fix assumes infrastructure absent from the slice. |
| 4 | 0.01 | 0.00 | 0.01 | The findings should remain stable under the final anchor, severity, and fix-order checks. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### team-actions.js `target-app.src.actions.team-actions.js`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.98 · effort m · correctness — Campaign member lookup lacks tenant scoping
  The action checks the campaign against the current tenant, then loads each member by ID alone. The action can associate a member from another tenant with the campaign unless the database independently enforces tenant isolation.
  Evidence: `target-app/src/actions/team-actions.js:12`
  Do: Scope member lookups to the campaign’s tenant and enforce the same tenant relationship when writing campaign membership.

- **f-0002** · should · score 2 · confidence 0.95 · effort m · state-and-concurrency — Attaching members can leave a partially updated campaign
  The action inserts members in sequence without managing a transaction. A later failure can leave earlier memberships committed when the caller supplies a regular database connection. The branch for a missing member can also report success after silently skipping that member.
  Evidence: `target-app/src/actions/team-actions.js:11`
  Do: Validate the requested members before applying changes and write the memberships in one transaction. Make attaching an existing membership safe to retry and return an explicit result for invalid member IDs.

### billing.jsx `target-app.src.screens.billing.jsx`
`target-app/src/screens/billing.jsx`

- **f-0005** · must · score 1 · confidence 1.00 · effort s · correctness — The Pro upgrade button requests Business checkout
  The Pro button passes pro to startUpgrade, but startUpgrade sends business as the checkout plan for both buttons. Selecting the $29 plan can start checkout for the advertised $99 plan.
  Evidence: `target-app/src/screens/billing.jsx:5`
  Do: Pass the selected tier as the checkout plan. Verify the checkout request and displayed plan for both buttons.

### invitations.jsx `target-app.src.screens.invitations.jsx`
`target-app/src/screens/invitations.jsx`

- **f-0009** · must · score 1 · confidence 0.98 · effort m · correctness — Invitation management displays named individual scores
  Completed participants’ scores appear beside their names on the invitations screen. This conflicts with the survey’s promise that leadership sees only a combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:21-22`, `target-app/src/screens/survey.jsx:8-12`
  Do: Remove named scores from the invitations view and its data contract. Return completion status and keep individual response data within the respondent’s authorized flow.
  _Revised: p1 edit evidence_

### results.jsx `target-app.src.screens.results.jsx`
`target-app/src/screens/results.jsx`

- **f-0012** · must · score 1 · confidence 1.00 · effort m · correctness — Combined results appear before the promised three responses
  After one completion, Results displays an aggregate that represents one person and offers a PDF download. The survey promises a combined reading only after at least three teammates complete the checkup.
  Evidence: `target-app/src/screens/results.jsx:4-17`, `target-app/src/screens/survey.jsx:8-12`
  Do: Use a shared three-response threshold for aggregate reads, PDF generation, and screen states. Verify the export endpoint enforces the same policy and test the screen and export at one, two, and three completions.
  _Revised: p1 edit title, p1 edit detail, p1 edit evidence, p1 edit recommendation_

- **f-0013** · could · score 2 · confidence 0.85 · effort s · error-handling — Results throw when aggregate data is unavailable
  Once a campaign passes the completion check, the component immediately reads aggregate.overall. A missing or null aggregate crashes the render even if the campaign record loaded successfully.
  Evidence: `target-app/src/screens/results.jsx:15`
  Do: Render the aggregate only when it is available and show the appropriate loading or error state while the campaign data and aggregate are out of sync.

### stripe-webhook.js `webhook-billing-slice.src.routes.stripe-webhook.js`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0017** · must · score 1 · confidence 1.00 · effort m · state-and-concurrency — Webhook retries are acknowledged after a failed upgrade
  The handler inserts the event ID before applying the upgrade. If upgrade processing fails after the insert commits, the retry hits the duplicate branch and returns 200 even though the entitlement was never updated.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12`
  Do: Claim the event and apply the billing mutation on the same transaction connection. Roll back the claim if processing fails and acknowledge success only after commit. Verify that a retry succeeds after a failure between the claim and update, then reconcile previously recorded events whose upgrades never applied.
  _Revised: p2 edit recommendation_

- **f-0018** · must · score 1 · confidence 0.91 · effort m · correctness — Checkout completion grants entitlements without checking payment status
  The handler applies an upgrade to every checkout.session.completed event without checking payment_status. If delayed payment methods are enabled, a session can complete while payment is still pending. The handler also ignores checkout.session.async_payment_succeeded.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:23`
  Do: Use the verified payment status to decide when the purchase grants entitlements. Handle asynchronous success if delayed payments are enabled and make the grant unique per Checkout Session across both event types. Verify immediate payment, pending payment, and repeated delivery.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0019** · should · score 2 · confidence 0.97 · effort s · error-handling — Webhook parsing and event persistence bypass error handling
  JSON parsing and the deduplication insert both run before the try block. If either throws, the function returns no controlled response. The existing catch also sends the raw processing error to the caller.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Validate the parsed event before using it, return a deliberate client error for malformed events, and handle database failures as retryable server errors. Log diagnostic details server-side and return a generic error response.

### billing-worker.js `webhook-billing-slice.src.workers.billing-worker.js`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0022** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Concurrent upgrades can lose purchased seats
  The worker reads seat_limit, adds the purchased seats in JavaScript, then writes the result back. Concurrent upgrades for the same organization can read the same starting value and each overwrite the other’s increment.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Increment seat_limit in the database using an atomic update within the upgrade transaction. Verify that concurrent purchases both affect the final seat count.

- **f-0020** · must · score 1 · confidence 0.96 · effort m · correctness — Billing upgrades select an organization by customer email
  The worker looks up the organization by the Checkout Session email and takes the first match. A changed or missing email can prevent a paid upgrade, and a shared email can select the wrong organization if multiple rows match.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7`
  Do: Persist the organization association when creating Checkout and resolve upgrades using that association or a unique Stripe customer mapping. Require exactly one verified organization and confirm the entitlement update affects that row.
  _Revised: p2 edit recommendation_

- **f-0021** · should · score 2 · confidence 0.98 · effort m · boundary-conditions — Upgrade metadata can write an invalid tier or seat count
  The worker accepts any nonempty tier and converts seat metadata through Number without validating it. Invalid values can produce database errors or an incorrect seat limit, and missing metadata silently selects Pro with five additional seats.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4`
  Do: Derive the tier and quantity from trusted purchase data. Validate supported tiers and bounded positive integer quantities, then fail explicitly if required purchase data is missing.

### router.js `target-app.src.router.js`
`target-app/src/router.js`

- **f-0004** · should · score 1 · confidence 1.00 · effort s · correctness — Legacy export route points to a missing module
  The route table maps /settings/legacy-export to src/screens/legacy-export.jsx, which is absent from the supplied application. The existing Legacy V1 modal implements a different feature.
  Evidence: `target-app/src/router.js:7`
  Do: Restore the intended export component and route target, or remove the route if legacy export was retired. Verify that every registered component path resolves.

### dashboard.jsx `target-app.src.screens.dashboard.jsx`
`target-app/src/screens/dashboard.jsx`

- **f-0006** · should · score 1 · confidence 1.00 · effort s · error-handling — Dashboard stays on the loading screen after a failed request
  The rejection handler sets error without clearing isLoading. The loading branch renders first, so a failed initial summary request leaves the user on the loading screen.
  Evidence: `target-app/src/screens/dashboard.jsx:16`
  Do: Clear loading on success and failure, reset the error for each fresh load, and surface the error banner with a way to retry.
  _Revised: p1 edit detail_

- **f-0007** · should · score 2 · confidence 0.95 · effort s · resource-lifecycle — A stale dashboard request can replace the current summary
  Each change to the api prop starts a new request without cancelling or ignoring the previous one. A slower earlier request can overwrite the current summary or set an error after a newer request succeeds.
  Evidence: `target-app/src/screens/dashboard.jsx:18`
  Do: Abort the previous request if the API supports cancellation, or ignore stale completions in the effect cleanup. Gate all summary, error, and loading updates on the active request.

- **f-0008** · should · score 2 · confidence 0.95 · effort m · correctness — The setup wizard discards the settings users enter
  The welcome step renders priority and schema version inputs, but Next only changes local step state. Both inputs unmount immediately and the component displays the workspace overview without recording the entered values.
  Evidence: `target-app/src/screens/dashboard.jsx:34`
  Do: Connect the supported settings to the setup flow and save them before advancing. Remove any field that has no user-facing setting.

### survey.jsx `target-app.src.screens.survey.jsx`
`target-app/src/screens/survey.jsx`

- **f-0014** · should · score 2 · confidence 0.93 · effort s · boundary-conditions — Survey rating fields lack explicit accessible names
  Each question prompt labels a fieldset through its legend, while the number input has no label of its own. When moving directly among form fields, assistive technology may announce an unnamed number input.
  Evidence: `target-app/src/screens/survey.jsx:18`
  Do: Associate the prompt with the rating input using a label or aria-labelledby. Provide an accessible explanation of the 1–5 scale.

### webhook-crypto.js `webhook-billing-slice.src.lib.webhook-crypto.js`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0015** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Webhook signature verification accepts stale timestamps
  The verifier includes the timestamp in the signature calculation but never checks its age or validates that it is a timestamp. Valid signatures remain acceptable indefinitely.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6`
  Do: Use Stripe’s webhook verification helper with explicit timestamp tolerance, or enforce timestamp format and a bounded clock window in the existing verifier.

- **f-0016** · should · score 2 · confidence 0.99 · effort s · correctness — Signature parser discards all but the last v1 signature
  The header is converted into an object, so repeated v1 entries overwrite one another. During signing-secret rotation a valid signature can be discarded and the webhook rejected.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`
  Do: Use Stripe’s verification helper or retain all well-formed v1 values and compare each against the expected digest using constant-time comparison.

### safe-query.js `target-app.src.lib.safe-query.js`
`target-app/src/lib/safe-query.js`

- **f-0003** · note · score 4 · confidence 0.99 · effort xs · correctness — SQL template binds interpolated values
  The helper builds numbered placeholders and returns interpolated values separately. The visible caller uses it for values in fixed statements.
  Evidence: `target-app/src/lib/safe-query.js:1`
  Do: Preserve bound parameters when updating the membership queries.

### legacy-v1-modal.jsx `target-app.src.screens.legacy-v1-modal.jsx`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0011** · note · score 3 · confidence 0.98 · effort xs · maintainability — Legacy modal has no visible entry point in this slice
  The supplied files contain the modal definition and no references to it. Its styling can be reviewed locally, but the slice provides no evidence that a user can open the modal.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:6`
  Do: Confirm ownership of the modal before scheduling any visual fixes.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0010` (target-app.src.screens.invitations.jsx) — Invitation list shows survey links after completion · retracted in pass 1 by the skeptic: The explicit Magic Link column supports link sharing, and the scoped files do not establish post-completion token validity or an authorization requirement for this view.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.95) — The SQL tag binds placeholders and has no demonstrated injection issue. The invitations route does not show token authorization, expiry, or intended access, so the presence of invitation links alone does not establish the finding about completed invites. The legacy modal is present but unreferenced in the slice, while the registered legacy export target is missing.
- **builder** (confidence 0.98) — The results recommendation should spell out that the PDF link visibility is observed while the export backend must be checked as part of the fix. For the webhook, duplicate acknowledgments must follow transaction commit and independent successful events need an atomic seat increment. Replace the dashboard spinner wording with the loading state represented in the file.
- **dreamer** (confidence 0.96) — The two cross-file contracts are privacy and paid entitlement. The survey promises a three-person minimum, while Results opens its export link with one completion and Invitations renders a named score. Carry the privacy rule through the aggregate and export producers, and carry purchase identity through both webhook paths when defining the fix.
- **empath** (confidence 0.96) — Showing a personal result and routing Pro buyers to a Business checkout warrant the highest priority. Losing a paid upgrade on a normally retried delivery also belongs at the top. A missing legacy export screen and the inaccessible dashboard failure message are real workflow problems with narrower scope.

Resolution: 3 edit, 1 delete (plus 22 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.98) — All twelve source files are represented and every evidence anchor exists. The route performs no payment-state test and lacks the asynchronous success branch; the worker demonstrably reads a prior seat limit and later writes the calculated value. The scope has neither payment configuration nor database schema, so keep delayed-payment and duplicate-email impact conditional and avoid asserting a specific live deployment failure.
- **builder** (confidence 0.96) — Use one transactional database handle for event claim and mutation, verify the organization update happened, and exercise a failure between the claim and the update. Cover delayed and immediate payments plus repeated events for one purchase. For membership, preserve bound values and assert batch rollback on a failed member write.
- **dreamer** (confidence 0.94) — One Checkout Session can be observed through different billing event types, so an event ID and a purchase ID serve different roles. Trace both through the proposed fix: storage-level event deduplication handles deliveries, while purchase-level idempotency prevents double grants across completed and asynchronous success processing. The results and invitations findings have a similar producer-side requirement because hiding the output at a component leaves the underlying response data available to its callers.
- **empath** (confidence 0.92) — A missing paid upgrade, an early paid-plan grant, and lost purchased seats justify the current priority. The results and invitations fixes should enforce the stated privacy promise at the data boundary before updating page text. Missing result data is lower priority because the slice does not show its producer handing the component a null aggregate.

Resolution: 3 edit.

### Pass 3

- **skeptic** (confidence 0.98) — The partial membership claim is conditional on receiving a regular database connection, which matches the source. Billing's seat race requires distinct purchases, so event deduplication would not fix it, and signature freshness remains a separate verification contract. The visible modal still has no reference and remains an inventory note. DONE.
- **builder** (confidence 0.96) — I rechecked distinct work boundaries: the dashboard needs both terminal loading state and stale-request cleanup, and billing needs one durable purchase grant plus an atomic seat increment for different purchases. The recommended built-in Stripe verifier addresses freshness and repeated signatures with one implementation change, while each behavior still has its own test case. DONE.
- **dreamer** (confidence 0.94) — I traced missing members, missing aggregates, unpaid sessions, and failed organization updates through the first observable branches. The plan handles the two consequential kinds of incomplete work: claim and mutation must finish together for billing, and authorization and membership insertion must share the tenant rule. Further changes would require evidence about the action adapter, export implementation, or Checkout configuration. DONE.
- **empath** (confidence 0.97) — The immediate user harms remain contact association across tenants, individual score visibility, wrong Checkout selection, and wrong or missing paid entitlements. The legacy route's reachability as a navigation link is unknown, but its declared target is missing and the plan ranks it below billing and privacy. DONE.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.99) — Every evidence location resolves, titles are distinct, and each must finding is directly anchored to the relevant query, branch, or render. The recommendation to verify the export endpoint follows from the visible PDF link without claiming the endpoint was inspected. The SQL tag and legacy modal are grounded inventory notes and do not enter the action plan. DONE.
- **builder** (confidence 0.98) — The plan specifies both the ordering of the webhook transaction and the independent purchase uniqueness check without assuming a queue. It includes a verification path for both checkout buttons and for the one-, two-, and three-completion privacy boundaries. Each remaining item names a local behavior to change and the final export can retain one precise source location per item. DONE.
- **dreamer** (confidence 0.97) — One last cross-check matched the displayed checkout tier to the callback argument and matched the privacy text to both result displays. The plan covers both cross-file contracts through the data producer, while the legacy route has its own file-integrity fix. There is no new supported issue after those checks. DONE.
- **empath** (confidence 0.96) — Must items can lead to data crossing a tenant boundary, loss of promised privacy, or incorrect billing and entitlements. The final plan ranks recoverable dashboard behavior, signature robustness, the legacy route, and form accessibility as should. The null aggregate edge remains could because the producer contract is outside the slice. DONE.

Resolution: no deltas.

## Ledger

29 deltas across 4 passes: 22 add, 6 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 22 add, 3 edit, 1 delete | builder, skeptic |
| 2 | 3 edit | builder |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
