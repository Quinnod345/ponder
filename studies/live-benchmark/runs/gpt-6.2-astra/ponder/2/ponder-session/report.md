# Ponder — Application and billing bug-fix audit

`code-audit` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:21:02.581Z

| | |
|---|---|
| Subject | Application and billing bug-fix audit |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 24 total · 24 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.04 | 0.08 | 0.00 | 0.05 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.04 | 1 | 0.00 | 4 | stop (converged) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.01 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 3** — advice `stop` (converged), decided `continue`.
  > Pass two added a distinct zero-row write defect. Recheck the completed plan once more after the first fully unchanged pass.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.45 | — | — | The most consequential defects will involve asynchronous state and recovery after partial completion. |
| 2 | 0.13 | 0.08 | 0.05 | The privacy and receipt defects should hold. Rechecking request inputs and worker return values may refine a billing recommendation. |
| 3 | 0.04 | 0.00 | 0.04 | The fixes should cover the ordinary failure paths once pending, obsolete and missing data are distinguished. |
| 4 | 0.01 | 0.00 | 0.01 | The line-level evidence and actionable findings should remain stable on the final scope check. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.96 · effort m · correctness — Campaigns can acquire members from another tenant
  The campaign lookup checks the current tenant, but the member lookup uses only the member ID. The insert can therefore associate a member from another tenant with the campaign.
  Evidence: `target-app/src/actions/team-actions.js:12`
  Do: Scope both records to the same tenant in the write. Verify a mixed-tenant request creates no unauthorized association.

- **f-0002** · should · score 2 · confidence 0.96 · effort s · state-and-concurrency — Bulk member attachment can leave a partial campaign roster
  Each insert runs before the next member is checked. A later database failure can leave earlier links in place, and retrying the batch attempts those links again.
  Evidence: `target-app/src/actions/team-actions.js:14`
  Do: Validate the requested set and attach it in one transaction. Enforce unique campaign/member pairs and make repeated IDs and retries idempotent.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0015** · must · score 1 · confidence 0.96 · effort m · boundary-conditions — Webhook signatures have no freshness limit
  Verification authenticates the timestamp as part of the message but never checks its age. A previously signed delivery can still pass verification after the expected delivery window.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6`
  Do: Require a valid timestamp within the configured Stripe clock tolerance. Cover stale, current and implausibly future timestamps and retain event-level deduplication.

- **f-0016** · should · score 2 · confidence 0.96 · effort s · correctness — Secret rotation can reject legitimate Stripe signatures
  Object.fromEntries keeps only the last v1 signature. During rotation a header can contain several valid candidates, and the signature for the configured secret can occur earlier.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`
  Do: Preserve every v1 value and accept a match against any well-formed candidate using constant-time comparison, or use Stripe's supported verifier. Test both candidate orders.

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0017** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — A failed upgrade is acknowledged as a duplicate on retry
  The route records the event before applying the upgrade. If the worker then fails, the next delivery hits the existing event ID and receives HTTP 200 while the organization still lacks the upgrade.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12`
  Do: Commit the receipt and upgrade together on one connection, or persist retryable work before acknowledging it. Test failure followed by redelivery for exactly one upgrade. Reconcile existing receipts against purchases and entitlements before reprocessing confirmed gaps.
  _Revised: p2 edit recommendation_

- **f-0018** · must · score 1 · confidence 0.96 · effort m · correctness — Completed checkout can grant an upgrade before payment settles
  The route upgrades every completed checkout without checking payment status. With delayed payment methods, a completed session can still be unpaid, and the later payment-success event is ignored.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22`
  Do: Fulfill only sessions eligible under the payment policy and handle delayed payment success. Deduplicate fulfillment by checkout or purchase ID across event types and test delayed success and failure.

- **f-0019** · should · score 2 · confidence 0.96 · effort s · error-handling — Malformed signed events escape the handler's error handling
  JSON parsing and the initial event insert both occur before the try block. Invalid JSON throws and an incomplete envelope reaches the database without validation.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Validate the signed event envelope before recording it. Return a controlled client error for malformed input and a retryable server error for transient storage failures.

- **f-0020** · should · score 2 · confidence 0.96 · effort s · error-handling — The webhook returns internal error messages to the caller
  The catch block serializes err.message directly, including errors raised by the worker or its database driver.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:27`
  Do: Log diagnostic context with the event ID on the server and return a generic retryable error response.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0021** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — Concurrent purchases can lose purchased seats
  Two distinct events can read the same seat limit, add their respective deltas in JavaScript and then overwrite one another with absolute totals.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:18`
  Do: Increment seat_limit inside the database update or lock the organization before reading it. Test that concurrent distinct purchases contribute both increments and a retry contributes none.

- **f-0022** · must · score 1 · confidence 0.96 · effort m · boundary-conditions — Missing or invalid checkout metadata can grant the wrong entitlement
  Missing fields silently become Pro and five seats. Arbitrary tier strings and negative or non-integer quantities also reach the update, where they can corrupt entitlements or fail delivery.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`
  Do: Derive tier and quantity from the recorded purchase or a trusted price mapping. Validate the tier and bounded positive integer quantity before writing, and flag mismatches for reconciliation.

- **f-0023** · must · score 1 · confidence 0.96 · effort m · correctness — Billing email does not uniquely identify the purchasing organization
  The worker resolves the organization from customer_email and takes the first row. A missing or changed email can strand a purchase, and shared billing addresses can select the wrong organization.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7`
  Do: Bind checkout to an authenticated internal organization ID when creating the purchase. Resolve that stored association during fulfillment and flag missing or ambiguous mappings before changing entitlements.

- **f-0024** · should · score 2 · confidence 0.98 · effort s · error-handling — A zero-row organization update is acknowledged as fulfilled
  If the organization disappears between lookup and update, the update can affect zero rows. The worker ignores the result, so the route acknowledges the purchase with no entitlement change.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:17`
  Do: Require the entitlement update to return the organization ID or affect exactly one row. Keep an unmatched purchase pending for reconciliation.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0005** · must · score 1 · confidence 0.96 · effort m · correctness — Choosing Pro sends Business to checkout
  The $29 Pro button passes 'pro' to startUpgrade, which sends 'business' as the plan. A checkout that honors the plan field receives the $99 selection.
  Evidence: `target-app/src/screens/billing.jsx:5`
  Do: Set the checkout plan from selectedTier and test the payload for each button, including the Pro price mapping at checkout.

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0006** · must · score 1 · confidence 0.96 · effort m · error-handling — A failed dashboard request leaves the loader on screen
  The rejection handler sets the error but leaves isLoading true. The loading branch returns before the error banner, so an initial failure leaves the dashboard unusable.
  Evidence: `target-app/src/screens/dashboard.jsx:16`
  Do: End the active request's loading state on both success and failure. Verify a rejected initial request displays the error banner.

- **f-0007** · should · score 2 · confidence 0.96 · effort s · state-and-concurrency — An old dashboard request can overwrite the current workspace
  Changing api starts a new fetch without clearing prior state or invalidating its callbacks. Earlier responses can replace the new summary, and a previous error can persist after a successful fetch.
  Evidence: `target-app/src/screens/dashboard.jsx:10`
  Do: Reset request state when api changes and cancel or ignore superseded requests on cleanup. Check out-of-order completions and recovery after an error.

- **f-0008** · should · score 2 · confidence 0.96 · effort s · correctness — The setup step discards both entered values
  Next changes currentStep to configure, but there is no configure branch. The inputs unmount and the overview appears without reading or saving either value.
  Evidence: `target-app/src/screens/dashboard.jsx:34`
  Do: Connect the fields to setup state and implement the intended configure/save transition, or remove inputs the setup flow does not use. Verify submitted choices survive navigation.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0009** · must · score 1 · confidence 0.96 · effort m · correctness — The invitations list pairs each participant with their individual score
  Completed rows show a name and individual score together, contradicting the survey promise that leadership only sees a combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:21`
  Do: Limit the administrative invitation data and table to delivery or completion status. Test that completed participants' scores are absent from both the response and the rendered page.

- **f-0010** · must · score 1 · confidence 0.96 · effort m · correctness — The invitations list exposes participant-specific survey links
  The named roster includes the full magic-link path for each participant. Anyone who can view the roster can copy the same link intended for that respondent.
  Evidence: `target-app/src/screens/invitations.jsx:22`
  Do: Keep survey tokens out of roster responses and markup. Provide an authorized resend action that delivers the invitation directly to the intended recipient.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0012** · must · score 1 · confidence 0.96 · effort m · boundary-conditions — Results and the PDF link unlock below the three-person privacy threshold
  The screen releases the combined score and export link after one completion. A single response identifies that person's score. A missing count also passes the current comparison.
  Evidence: `target-app/src/screens/results.jsx:4`
  Do: Require a valid count of at least three distinct completed participants. Apply the rule wherever aggregates and PDFs are served, update the locked-state text, and check counts zero through three and a missing count.

- **f-0013** · should · score 2 · confidence 0.96 · effort s · error-handling — Results can crash while the aggregate is unavailable
  Once the count gate opens, the screen reads aggregate.overall unconditionally. A qualifying campaign whose aggregate has not arrived causes a render exception.
  Evidence: `target-app/src/screens/results.jsx:15`
  Do: Handle pending or unavailable aggregate data explicitly and render a score only when present. Preserve a legitimate score of zero.

### target-app/src/router.js `u3`
`target-app/src/router.js`

- **f-0004** · should · score 2 · confidence 0.96 · effort s · correctness — The legacy export route points to a missing screen
  The route table registers /settings/legacy-export, but its component path has no matching file. Navigation cannot resolve the declared component.
  Evidence: `target-app/src/router.js:7`
  Do: Restore the intended export screen if the route is supported, or retire the route and redirect existing links. Check that every registered path resolves.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0003** · note · score 4 · confidence 1.00 · effort s · correctness — The SQL tag separates query text and values
  The tag numbers placeholders in order and returns the interpolated values separately. The campaign action uses this tag for its dynamic values.
  Evidence: `target-app/src/lib/safe-query.js:9`
  Do: Preserve value binding when changing the tenant checks.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0011** · note · score 4 · confidence 1.00 · effort s · maintainability — The legacy modal has no caller in the reviewed application
  The source defines the modal, but no route or import in the audited tree references it. The similarly named export route names a different component.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:4`
  Do: Confirm a caller before treating this component as a live screen.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0014** · note · score 4 · confidence 1.00 · effort s · correctness — The participant-facing text specifies the reporting threshold
  The survey explicitly promises private individual answers and a combined reading only after three teammates complete the checkup.
  Evidence: `target-app/src/screens/survey.jsx:10`
  Do: Use this promise as the acceptance criterion for the results, export and invitations fixes.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — The SQL tag binds each value separately, and the unreferenced V1 modal is a different component from the missing route target. Neither warrants a live vulnerability or modal repair.
- **builder** — The event INSERT, entitlement UPDATE and conflict response are distinct operations. The receipt and seat fixes address separate failure cases, redelivery of one event and concurrency across different events.
- **dreamer** — A signed checkout completion and successful settlement can be separate events. The payment fix includes cross-event idempotency and the delayed-payment path.
- **empath** — Participants receive an explicit three-completion promise. The results gate and named score column independently violate it, while the Pro plan button sends the wrong plan even before payment begins.

Resolution: no deltas (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — The route inventory resolves five screens and fails on legacy-export alone. The individual score and full survey path are both present in the roster markup.
- **builder** — The worker resolved normally against a database stub reporting zero updated rows. Fulfillment must verify the affected organization before acknowledging the event.
- **dreamer** — Existing receipt rows lack a completion marker. Recovery needs to compare recorded purchases and granted entitlements before reprocessing any old events.
- **empath** — Concurrent increments of two and three from a ten-seat starting point ended at thirteen in the worker check. An atomic update and an exactly-once receipt are both necessary to deliver all purchased seats.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** — The Pro and Business buttons supply different selections to the same function. Both produce the same plan field. The finding is limited to the observed checkout payload.
- **builder** — A simulated transient storage error produced HTTP 500, then duplicate HTTP 200 on redelivery with zero entitlement writes. That outcome supports the transaction and historical reconciliation plan.
- **dreamer** — The dashboard has three distinct failure paths: initial rejection, completion of an obsolete request and loss of setup inputs. Each has a separate fix and verification condition.
- **empath** — The loader precedes the error branch and hides the initial fetch failure. The privacy plan retains the three-participant threshold across the visible score and the export entry point.

Resolution: no deltas.

### Pass 4

- **skeptic** — The twelve ledger paths match the two source trees exactly. Every finding resolves to the stated line, including the campaign member query and the route whose component is absent.
- **builder** — The worker's ignored update result, absolute seat assignment and email-based organization lookup are separate source locations with distinct acceptance conditions. The receipt change covers historical reconciliation.
- **dreamer** — The timestamp and multi-signature checks address different delivery cases. Raw-body verification and timing-safe equality are already present, and the plan preserves them.
- **empath** — The participant-facing threshold, identifiable roster data and checkout selection each trace to a specific screen. The plan describes server-side enforcement as a repair requirement without asserting the behavior of an unseen endpoint.

Resolution: no deltas.

## Ledger

25 deltas across 4 passes: 24 add, 1 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 23 add | — |
| 2 | 1 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
