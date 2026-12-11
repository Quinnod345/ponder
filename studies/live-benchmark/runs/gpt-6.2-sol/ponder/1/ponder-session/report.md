# Ponder — Bug-fix audit of target-app and webhook-billing-slice

`bug-fix-audit-of-target-app-and-webhook-2026-12-10` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:17:25.915Z

| | |
|---|---|
| Subject | Bug-fix audit of target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 30 total · 30 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.13 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.25 | — | — | First pass will surface state and failure-handling defects across app routes, actions, and billing delivery. |
| 2 | 0.12 | 0.13 | 0.01 | Cross-file review will refine a few fixes where visible rendering, database schema, and provider configuration have different guarantees. |
| 3 | 0.03 | 0.00 | 0.03 | Rechecking the routed app and webhook paths should confirm the recommendations, with at most a small evidence correction. |
| 4 | 0.00 | 0.00 | 0.00 | The severity and fix boundaries should hold after rechecking the source and ledger, with no further finding changes. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort m · correctness — Campaign attachment does not scope members to the campaign tenant
  The campaign lookup uses the current user's tenant, but the member lookup filters only by ID. The insert then associates that member with the campaign without checking tenant ownership.
  Evidence: `target-app/src/actions/team-actions.js:12`
  Do: Scope member selection and association creation to the campaign's tenant through the authoritative tenant relationship. Enforce the same invariant in the database where the schema supports it and verify that cross-tenant IDs create no association.

- **f-0002** · should · score 1 · confidence 0.98 · effort m · state-and-concurrency — Campaign member batches can be left partially attached
  The loop writes each association as it goes. If a later database operation fails, earlier inserts can survive while the action rejects. Repeated IDs can also result in repeated insert attempts.
  Evidence: `target-app/src/actions/team-actions.js:11`
  Do: Validate the batch and write its associations in one transaction or one set-based statement. Make repeats idempotent with a unique campaign/member constraint and return an explicit outcome for missing or ineligible IDs.

- **f-0018** · note · score 3 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 2 / 2 / 1 / — / 3. A dash marks a dimension the file does not own. Tenant checks diverge across queries. Batch failures and repeats lack a consistent outcome. Query text and values stay separate.
  Evidence: `target-app/src/actions/team-actions.js:1`
  Do: Use the actionable findings from this audit.

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0013** · must · score 1 · confidence 1.00 · effort m · state-and-concurrency — Webhook retries can permanently skip failed upgrades
  The route records the Stripe event before applying the upgrade. If the upgrade fails or processing stops after that insert, the retry takes the duplicate branch and returns 200 while the upgrade remains unapplied.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-24`
  Do: Commit the processed-event marker and billing write in one transaction on the same database connection. Return success only after commit and roll back on failure so Stripe can retry. Reconcile old event receipts against payment and entitlement records before replaying any missed grant.
  _Revised: p1 edit evidence, p1 edit recommendation_

- **f-0030** · must · score 1 · confidence 0.96 · effort m · correctness — Checkout completion grants upgrades before payment settles
  The route calls the upgrade worker for every checkout.session.completed event without checking payment_status and ignores checkout.session.async_payment_succeeded. For delayed-payment methods, a customer can receive an upgrade while payment is pending, even if it later fails.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-23`, `webhook-billing-slice/src/workers/billing-worker.js:17-19`
  Do: Grant upgrades only when the expected payment is settled, or when the order is explicitly eligible for a no-payment flow. Handle checkout.session.async_payment_succeeded if delayed payment methods are enabled and enforce one grant per checkout or internal order across event types.

- **f-0014** · should · score 2 · confidence 0.99 · effort s · error-handling — Webhook error handling misses parsing and insert failures
  JSON parsing and the event insert run before the handler's try block, so exceptions escape the route's response handling. The catch also returns the exception message to the webhook caller.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Validate the signed event before using it, handle body and database failures inside the route's error boundary, and return controlled responses. Log diagnostic details internally and use a generic non-2xx response for retryable processing failures.

- **f-0028** · note · score 3 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 2 / 2 / 1 / 2 / 3. A dash marks a dimension the file does not own. Authentication precedes dispatch. The persisted event marker and entitlement update have separate lifetimes, and the response boundary covers only dispatch.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:1`
  Do: Use the actionable findings from this audit.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0017** · must · score 1 · confidence 1.00 · effort m · state-and-concurrency — Concurrent checkouts can overwrite each other's seat increases
  The worker reads the current seat limit and writes an absolute replacement in a later query. Distinct checkout sessions can read the same starting value and leave only one increase reflected in the database.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Apply the seat increment in the database update or lock the organization row inside the webhook transaction before reading it. Verify that two distinct concurrent upgrades both contribute their seat increases.

- **f-0015** · must · score 1 · confidence 0.99 · effort m · correctness — Billing selects an organization by checkout email
  The worker looks up organizations using customer_email and uses the first row. This field can be absent in a Checkout Session, and the query never establishes a unique organization or verifies that it owns the checkout.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7-14`, `webhook-billing-slice/src/workers/billing-worker.js:17-20`
  Do: Resolve the organization through the server-created checkout record or a verified Stripe customer mapping. Require exactly one matching organization and one affected row before committing the upgrade. Reconcile older sessions that lack a stable mapping.
  _Revised: p2 edit evidence, p2 edit recommendation_

- **f-0016** · should · score 1 · confidence 0.99 · effort m · boundary-conditions — Checkout metadata can assign unsupported plans or invalid seat counts
  The worker defaults missing tier and seat metadata and passes supplied values through string fallback and Number conversion. This permits unsupported tiers and negative, fractional, or nonnumeric seat values to reach the update.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`
  Do: Derive the tier and seat change from the persisted order or approved Stripe price and quantity. Validate allowable tiers and seat quantities before mutating the organization, and handle older checkouts with an explicit mapping.

- **f-0029** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 2 / 1 / 1 / 2 / 4. A dash marks a dimension the file does not own. The worker throws on a missing email match, trusts ambiguous rows and metadata, and calculates an absolute increment from an unprotected read.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0004** · must · score 1 · confidence 1.00 · effort s · correctness — Pro checkout requests the Business plan
  Both upgrade buttons call the same handler, which always sends plan: 'business'. Clicking the $29 Pro card sends the $99 plan as the checkout target.
  Evidence: `target-app/src/screens/billing.jsx:5`
  Do: Set the checkout target from the selected tier and verify that each button requests the plan and price shown on its card. Check the checkout payload contract before changing sourceTier.

- **f-0021** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 3 / 3 / 3 / — / 4. A dash marks a dimension the file does not own. Both click paths converge on one incorrectly fixed tier. Empty invoices are handled for the array input. Checkout and its effects are delegated to the callback.
  Evidence: `target-app/src/screens/billing.jsx:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0007** · must · score 1 · confidence 0.99 · effort m · correctness — Invitations reveal individual survey scores
  The table associates each completed participant's name with their individual score. The survey promises that leadership sees only a combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:19-21`, `target-app/src/screens/survey.jsx:8-11`
  Do: Remove individual scores from the invitations view and its response payload. Keep completion status for invitation management and check that leaders cannot retrieve participant-level scores through this flow.
  _Revised: p2 edit evidence_

- **f-0008** · could · score 2 · confidence 0.86 · effort m · boundary-conditions — Invitations expose survey links for every participant
  The table renders each participant's survey hash as a full survey path, including for completed participants. The survey route uses that hash, so these links need the same access controls as the invitation delivery flow if the hash grants participant access.
  Evidence: `target-app/src/screens/invitations.jsx:22`
  Do: Keep usable survey links in participant delivery and any explicitly authorized resend flow. Verify server-side that completion or revocation ends bearer access where applicable, and omit hashes from ordinary invitation-list data.
  _Revised: p2 change severity, p2 change confidence_

- **f-0023** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / — / 2 / 4 / — / 4. A dash marks a dimension the file does not own. The render is stateless and easy to trace. Its row fields conflict with the survey privacy contract and expose survey hashes.
  Evidence: `target-app/src/screens/invitations.jsx:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0010** · must · score 1 · confidence 1.00 · effort m · correctness — Results unlock before the promised three completions
  The guard and empty-state copy unlock results after a single completion. The next screen shows the aggregate and a PDF link, although the survey promises a combined reading only after at least three teammates complete it.
  Evidence: `target-app/src/screens/results.jsx:4-8`, `target-app/src/screens/survey.jsx:8-11`, `target-app/src/screens/results.jsx:15-17`
  Do: Use a shared minimum of three completed participants for the survey promise, aggregate results, and PDF export. Require a valid count of at least three in the server-side results and PDF endpoints and in the UI. Keep results locked when the count is missing or below three, and show a waiting state until an eligible aggregate is available.
  _Revised: p1 edit evidence, p1 edit recommendation, p2 edit recommendation_

- **f-0025** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 3 / 1 / 4 / — / 4. A dash marks a dimension the file does not own. The stateless guard covers a missing campaign. The minimum count contradicts the survey and an eligible campaign assumes a present aggregate.
  Evidence: `target-app/src/screens/results.jsx:1`
  Do: Use the actionable findings from this audit.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0012** · should · score 2 · confidence 0.99 · effort s · boundary-conditions — Stripe signature verification drops additional signatures and ignores age
  Converting the header into an object retains only one v1 value. A valid signature can be discarded when a delivery carries multiple signatures during secret rotation. The signed timestamp is included in the HMAC but never checked for freshness.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`
  Do: Verify the unchanged request body with Stripe's webhook verification helper and its timestamp tolerance. Confirm accepted current deliveries during secret rotation and rejection of malformed or stale signatures.

- **f-0027** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 2 / 3 / 2 / 5 / 4 / 4. A dash marks a dimension the file does not own. Length checking prevents a comparison exception. Signature age and repeated header values are not handled. There is no persistent verifier state.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:1`
  Do: Use the actionable findings from this audit.

### target-app/src/router.js `u3`
`target-app/src/router.js`

- **f-0003** · should · score 1 · confidence 0.99 · effort s · correctness — Legacy export route points at a missing component
  The router registers /settings/legacy-export with src/screens/legacy-export.jsx. That component is absent from the audited tree, so the route cannot resolve a component from this source.
  Evidence: `target-app/src/router.js:7`
  Do: Remove or redirect the stale route if legacy export was retired. If it is supported, restore its actual component and check that the registered route resolves.

- **f-0020** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / — / — / 5 / — / 4. A dash marks a dimension the file does not own. Five component paths exist and the legacy export file is absent. The supplied module declares static routes and does not handle resolution itself.
  Evidence: `target-app/src/router.js:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0005** · should · score 1 · confidence 1.00 · effort s · error-handling — Dashboard stays on its loading screen after a fetch failure
  The rejection handler sets an error and leaves isLoading true. The loading early return hides the error banner. If the API prop changes, the next request also inherits prior state and has no cleanup to prevent stale responses from winning.
  Evidence: `target-app/src/screens/dashboard.jsx:15`
  Do: Reset loading and error when a fetch starts, complete loading for both outcomes, and ignore or abort superseded requests. Verify the failure state and a successful refetch.

- **f-0006** · should · score 1 · confidence 0.97 · effort m · correctness — Dashboard setup discards the values users enter
  The welcome screen presents two editable fields. Next only changes currentStep, so the fields disappear and the dashboard opens without reading or saving either value.
  Evidence: `target-app/src/screens/dashboard.jsx:34`
  Do: If the wizard collects required setup, bind and validate the supported fields and persist them before advancing. If it only introduces the dashboard, remove the inputs and make the action reflect what it does.

- **f-0022** · note · score 3 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 1 / 1 / 2 / 2 / 2 / 3. A dash marks a dimension the file does not own. Rejections cannot reach the error UI on first load, request lifetimes are unguarded, and setup inputs have no consumer.
  Evidence: `target-app/src/screens/dashboard.jsx:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0009** · could · score 2 · confidence 0.99 · effort s · boundary-conditions — Legacy settings modal is hard to read and lacks dialog semantics
  When shown, the modal renders light gray text on white and uses a plain div without a dialog role or accessible name. The component also contains no focus handling.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:6`
  Do: Use an accessible dialog primitive labeled by the heading, preserve keyboard focus on open and close, and use foreground and background colors that meet contrast requirements.

- **f-0024** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 2 / — / 2 / 3 / 2 / 4. A dash marks a dimension the file does not own. Closed state renders nothing and Close calls the supplied handler. Open state has low contrast and is missing dialog and focus behavior.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:1`
  Do: Use the actionable findings from this audit.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0011** · could · score 2 · confidence 0.96 · effort xs · boundary-conditions — Survey rating controls lack their own accessible names
  The question text labels the fieldset through its legend. The number input has no associated label or accessible-name attribute of its own, which leaves the control unnamed when navigation skips the group context.
  Evidence: `target-app/src/screens/survey.jsx:18`
  Do: Associate each rating input with the question text using a label or aria-labelledby and verify that assistive technology announces the prompt when users focus the control.

- **f-0026** · note · score 4 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 3 / — / 2 / 4 / — / 4. A dash marks a dimension the file does not own. Required numeric inputs have bounds and the submit handler is supplied by the caller. Question legends do not give controls an explicit accessible name. The privacy text states the cross-screen contract.
  Evidence: `target-app/src/screens/survey.jsx:1`
  Do: Use the actionable findings from this audit.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0019** · note · score 5 · confidence 0.95 · effort xs · maintainability — Code lens appraisal
  Scores in lens order (correctness, error handling, boundary conditions, state and concurrency, resource lifecycle, maintainability): 4 / — / 4 / 5 / — / 5. A dash marks a dimension the file does not own. Tagged values are bound in order, including an empty value list, and the helper owns no state or resources. The caller supplies static SQL fragments.
  Evidence: `target-app/src/lib/safe-query.js:1`
  Do: Use the actionable findings from this audit.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.98) — The only SQL helper caller binds values with numbered placeholders, so the attachment issue is the missing tenant relationship in the member query. The manifest points to a missing export component while the existing legacy modal is a separate file. Invite hashes are visibly rendered, but their ability to authorize a session cannot be established here.
- **builder** (confidence 0.97) — Webhook recovery needs external reconciliation evidence because the marker stores event ID, type, and received time with no success state. Capture the survey promise, results export branch, and missing payment status check as evidence so each implementation can be verified at its actual boundary.
- **dreamer** (confidence 0.96) — The webhook dispatches solely on checkout.session.completed and does not read payment_status, so a completed session awaiting delayed payment enters the same grant path as a paid session. Adding the delayed-payment success event also requires a grant key shared by both event types because event IDs identify deliveries for different events.
- **empath** (confidence 0.98) — The survey tells participants that only a combined result is visible after three completions, making the individual score and first-completion aggregate materially different from the other UI issues. The price shown for Pro and the plan submitted must agree before checkout is exposed to customers.

Resolution: 1 add, 2 edit (plus 29 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.98) — Matched all 12 source files to the inventory and checked 33 file and line anchors. The invite list proves survey hashes are shown, while the unseen survey handler prevents assuming bearer access. The absent PDF handler likewise prevents claiming a server-side threshold bypass.
- **builder** (confidence 0.98) — The results check must fail closed for a missing count as well as counts under three. A verified organization mapping and exactly one affected organization row are required before the webhook transaction may commit an event as processed.
- **dreamer** (confidence 0.96) — Followed the plan selection to the supplied onCheckout callback and the Stripe worker back to the webhook route. The missing Checkout creation code does not establish a direct plan-to-metadata mapping, and the single file-level callback remains the right boundary for the UI fix. The distinct event receipt, payment eligibility, organization mapping, and seat update each protect a different billing invariant.
- **empath** (confidence 0.96) — Rendering a completed participant's name beside a score directly contradicts what the survey promises. Broader hash access remains conditional and fits a lower severity pending verification of link permissions.

Resolution: 3 edit, 1 change.

### Pass 3

- **skeptic** (confidence 0.98) — Rechecked initialization and the error branch in dashboard.jsx, where the first rejection cannot exit the loading state. Verified the modal's foreground and background produce 1.61:1 contrast. The modal has no known caller in the slice, which supports its current rank.
- **builder** (confidence 0.97) — The loader can settle through one request lifecycle, and the billing CTA fix can preserve the existing callback shape. In the webhook, moving the response boundary and making the successful marker transactional give clear implementation targets for handling transient errors safely.
- **dreamer** (confidence 0.98) — I resolved all six declared route paths and found one missing component. The billing UI still shows a standalone Pro selection issue because its contract ends at onCheckout. The webhook is the only caller of the billing worker, so the proposed shared transaction has a visible entry point.
- **empath** (confidence 0.97) — The checkout mismatch can direct paying users toward the wrong plan and the privacy defects affect every participant whose single-participant result or individual score is shown. The broken legacy route remains an isolated feature and the modal merits the lower priority.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.98) — DONE. Ponder verify reconciled all 37 ledger records. Reopened tenant selection, the invitations rows, the survey promise, and the results guard. Each finding has a source-level cause and the plan makes no claims about unseen database policies or PDF handler behavior.
- **builder** (confidence 0.98) — DONE. The fixes specify where to make changes and which invariants to assert, including exactly one affected organization, one grant per checkout, and three valid completions before aggregate access. The batch membership and atomic seat updates address independent consistency failures.
- **dreamer** (confidence 0.98) — DONE. Independently traced checkout receipt, event dispatch, organization lookup, and seat update to their commit points. The plan addresses both repeat deliveries and independent concurrent purchases, and retains the conditional scope for delayed payment support.
- **empath** (confidence 0.97) — DONE. The tenant-scoping issue, identified individual scores, early aggregate, Pro checkout mismatch, and entitlement mutations have direct participant or customer consequences. The survey-hash and legacy modal findings remain lower priority because their broader reach depends on usage outside this tree.

Resolution: no deltas.

## Ledger

36 deltas across 4 passes: 30 add, 5 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 30 add, 2 edit | builder, dreamer |
| 2 | 3 edit, 1 change | builder, empath |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
