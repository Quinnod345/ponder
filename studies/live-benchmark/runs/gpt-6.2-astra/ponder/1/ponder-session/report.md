# Ponder — Bug-fix plan for target-app and webhook-billing-slice

`bug-fix-audit` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-10T20:12:58.634Z

| | |
|---|---|
| Subject | Bug-fix plan for target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 24 total · 24 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.08 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.35 | — | — | The first pass will surface inconsistent state transitions in billing and missed failures at screen and action boundaries. |
| 2 | 0.10 | 0.08 | 0.02 | Rechecking state transitions and implementation boundaries may narrow one or two findings. |
| 3 | 0.03 | 0.00 | 0.03 | The redelivery and screen contracts should hold up with minimal changes. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- **f-0002** · must · score 1 · confidence 0.96 · effort m · correctness — Campaign membership can cross tenant boundaries
  The action scopes the campaign lookup to the current tenant, but looks up each member by ID alone. It can attach a member of another tenant to a campaign the caller controls.
  Evidence: `target-app/src/actions/team-actions.js:12`
  Do: Scope member selection to the campaign tenant and enforce the same ownership rule when inserting memberships. Cover a batch containing members from two tenants.

- **f-0013** · should · score 2 · confidence 0.96 · effort m · state-and-concurrency — Member batches can leave partial or duplicate assignments
  Each insert runs separately. A later failure can leave an earlier assignment in place, and retrying attempts the same insert again. If a lookup returns no member, the action silently skips it and still reports success.
  Evidence: `target-app/src/actions/team-actions.js:14`
  Do: Validate the distinct requested members in the tenant, then insert the batch in one transaction. Make campaign/member pairs unique and retries idempotent. Test a missing member, duplicate input and a failure midway through the batch.

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0001** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — A failed upgrade is acknowledged as a duplicate on retry
  The handler records the event ID before applying the upgrade. If the worker fails or the process stops between those writes, redelivery hits the duplicate branch and returns 200. A paid customer can be left without the upgrade.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:13`, `webhook-billing-slice/src/routes/stripe-webhook.js:17`, `webhook-billing-slice/src/routes/stripe-webhook.js:23`
  Do: Use one database transaction and connection for the event claim and entitlement update. Roll back both on failure and acknowledge only after commit. Test a worker failure followed by redelivery, and two concurrent deliveries of one event.

- **f-0009** · must · score 1 · confidence 0.96 · effort m · correctness — Checkout completion can grant access before payment settles
  Every checkout.session.completed event triggers an upgrade without checking payment status. Delayed payment methods can complete checkout while payment is pending, and the handler ignores the later payment-success event.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22`
  Do: Require the payment state appropriate to the purchase before fulfillment. Handle delayed payment success and deduplicate fulfillment by checkout session as well as event ID. Cover pending, successful and failed payments.

- **f-0024** · should · score 2 · confidence 0.98 · effort s · error-handling — Malformed webhook envelopes escape the handler’s error path
  JSON parsing and the event insert run before the try block. A malformed signed body throws, and an incomplete envelope can reach the database before validation. Worker exceptions also return their raw messages to the caller.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`, `webhook-billing-slice/src/routes/stripe-webhook.js:27`
  Do: After signature verification, parse and validate the event ID, type and required payload fields before inserting. Return a controlled client error for malformed input and a generic retryable server error for transient database failures. Log the internal cause with the event ID.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0007** · must · score 1 · confidence 0.96 · effort m · state-and-concurrency — Concurrent purchases can lose a paid seat increase
  Two different purchases can read the same seat limit and then overwrite each other. In a local check using the worker and an in-memory database stub, purchases of two and three seats from a starting limit of ten ended at 13. The customer paid for 15 total seats.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Increment seat_limit in the database as part of the transaction that claims the event. Test concurrent purchases with distinct event IDs and verify both seat deltas are retained.
  _Revised: p2 edit detail_

- **f-0008** · must · score 1 · confidence 0.96 · effort m · correctness — Billing email is an ambiguous entitlement key
  The worker matches customer_email to billing_email and uses the first row. A missing or changed email blocks fulfillment. If organizations can share a billing email, the first match can credit the wrong organization. The supplied files contain no uniqueness constraint or stable customer mapping to verify.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:7`
  Do: Bind checkout to a stable organization ID or uniquely mapped Stripe customer ID when the session is created. Require exactly one matching organization and verify that the update affected it.
  _Revised: p2 edit detail_

- **f-0010** · must · score 1 · confidence 0.96 · effort s · boundary-conditions — Unchecked checkout metadata controls plan and seats
  Missing metadata grants Pro and five seats by default. An arbitrary tier or a negative, fractional or nonnumeric seat quantity reaches the update and can corrupt entitlements or fail fulfillment.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`
  Do: Derive the tier and quantity from a validated purchase record or approved price mapping. Require an allowed tier and a bounded positive integer seat quantity before updating the organization. Flag inconsistent purchases for reconciliation.

- **f-0019** · should · score 2 · confidence 0.96 · effort m · state-and-concurrency — A late checkout event can overwrite a newer plan selection
  Every processed session sets plan_tier directly. When two purchases select different tiers, an older session delivered last can restore the obsolete tier even if both seat increases are applied.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:18`
  Do: Apply tier changes against an authoritative purchase or subscription version. Preserve each legitimate seat increment independently and test reverse delivery order.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0006** · must · score 1 · confidence 0.96 · effort m · correctness — Choosing the $29 Pro plan requests the $99 Business plan
  Both buttons pass their tier to startUpgrade, but the checkout payload always sets plan to business. The Pro selection survives only in sourceTier.
  Evidence: `target-app/src/screens/billing.jsx:5`, `target-app/src/screens/billing.jsx:14`, `target-app/src/screens/billing.jsx:19`
  Do: Pass the selected tier as the checkout plan. Verify that each button sends its displayed tier and that checkout quotes its advertised price.

- **f-0020** · should · score 2 · confidence 0.96 · effort s · error-handling — Checkout has no pending or failure state
  Both buttons remain active while onCheckout runs. Repeated clicks invoke it again, and a rejected checkout promise has no error path in the component.
  Evidence: `target-app/src/screens/billing.jsx:14`
  Do: Track checkout progress, disable both buttons while a request is pending, and show a retryable error on failure. Verify one invocation for a double click and recovery after rejection.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0003** · must · score 1 · confidence 0.96 · effort m · correctness — The invitations table discloses each respondent’s score
  Each completed participant’s name appears beside their individual score. The survey promises leadership a combined reading only.
  Evidence: `target-app/src/screens/invitations.jsx:21`, `target-app/src/screens/survey.jsx:10`
  Do: Remove individual scores from the invitations response and table. Keep the participant name and delivery or completion status. Verify the organizer receives no individual score after a participant completes the survey.

- **f-0005** · must · score 1 · confidence 0.96 · effort m · correctness — The invitations table exposes participant-specific survey links
  The table prints the full survey hash alongside the participant’s name. Anyone who can view the table can copy the participant’s magic link.
  Evidence: `target-app/src/screens/invitations.jsx:22`, `target-app/src/router.js:3`
  Do: Omit the survey hash from organizer-facing data and markup. Provide a resend action that delivers the link directly to the participant, and rotate outstanding links that were exposed.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0004** · must · score 1 · confidence 0.96 · effort s · boundary-conditions — Results and PDF access appear after a single completion
  The survey promises a minimum of three completed checkups. At one or two, the results screen already shows the score and PDF link. At one, the aggregate reveals the sole respondent’s score. A missing count also bypasses the guard. The PDF handler is outside the supplied code.
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/results.jsx:16`, `target-app/src/screens/survey.jsx:10`
  Do: Use the same minimum of three distinct completed respondents for the results query, PDF export and screen. Withhold data until the count is verified. Test missing, zero, one, two and three completions, including direct export requests.
  _Revised: p1 edit detail_

- **f-0018** · should · score 2 · confidence 0.96 · effort s · error-handling — Results crash when the count is ready before the aggregate
  Once the completion guard passes, the screen reads aggregate.overall unconditionally. An absent aggregate throws during render, and a missing overall value leaves a bare percent sign.
  Evidence: `target-app/src/screens/results.jsx:15`
  Do: After checking the privacy threshold, render a loading or unavailable state until a valid aggregate exists. Cover a missing aggregate, a missing score and a legitimate score of zero.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0016** · should · score 2 · confidence 0.96 · effort s · boundary-conditions — Signed webhook deliveries have no freshness limit
  The verifier includes the header timestamp in the HMAC but never checks its age. An old signed delivery remains acceptable to the verifier. The event ledger protects IDs it still retains.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:9`
  Do: Validate the timestamp against a bounded clock tolerance, retain constant-time signature comparison, and test fresh, stale and implausibly future timestamps.

- **f-0017** · should · score 2 · confidence 0.96 · effort m · correctness — Signing-secret rotation can reject valid webhook deliveries
  A Stripe signature header can contain multiple v1 values during rotation. Object.fromEntries keeps only the last, so a valid signature for the configured secret can be discarded.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`
  Do: Use Stripe’s webhook verification helper or preserve all v1 candidates, strictly validate their encoding, and accept a match against an active secret. Test both signature orders during rotation.

### target-app/src/router.js `u3`
`target-app/src/router.js`

- **f-0014** · should · score 2 · confidence 0.96 · effort m · correctness — The legacy export route points to a missing screen
  The router registers /settings/legacy-export, but its component file is absent. The similarly named legacy modal is a different component.
  Evidence: `target-app/src/router.js:7`
  Do: Restore the intended export screen or retire the route and redirect existing links to the supported export flow. Check that every registered component resolves.

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0011** · should · score 2 · confidence 0.96 · effort s · error-handling — A failed dashboard request leaves the loading screen up indefinitely
  The rejection handler sets error but leaves isLoading true. Rendering returns the skeleton before reaching the error banner, so the user never sees why the workspace failed to load.
  Evidence: `target-app/src/screens/dashboard.jsx:16`, `target-app/src/screens/dashboard.jsx:20`
  Do: Finish loading on rejection and render the error with a retry action. Test an initial rejection followed by a successful retry.

- **f-0012** · should · score 2 · confidence 0.96 · effort s · resource-lifecycle — An earlier summary request can overwrite the current workspace
  Changing api starts a new request without clearing prior state or invalidating the previous request. A late success or rejection from the previous request can replace current data or leave an obsolete error on screen.
  Evidence: `target-app/src/screens/dashboard.jsx:10`
  Do: Reset loading and error state for each request. Cancel or ignore superseded requests in effect cleanup, and test two requests that settle in reverse order.

- **f-0015** · should · score 2 · confidence 0.96 · effort m · correctness — The setup wizard discards both fields when Next is pressed
  The inputs have no state or submission handler. Next sets the step to configure, which falls through to Workspace Overview without consuming the values or rendering a configuration step.
  Evidence: `target-app/src/screens/dashboard.jsx:34`
  Do: Keep the user’s priority in wizard state, derive internal schema settings in code, and connect Next to the intended configuration or save action. Verify the chosen priority survives the transition.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0021** · could · score 3 · confidence 0.96 · effort m · correctness — Survey number fields lack individual accessible names
  Each prompt labels a fieldset, but the number input itself has no associated label. Assistive technology that lists controls by name can present indistinguishable fields.
  Evidence: `target-app/src/screens/survey.jsx:18`
  Do: Associate each input with its question text using a label or aria-labelledby. Verify that each number field exposes its prompt as its accessible name.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0022** · note · score 4 · confidence 1.00 · effort m · correctness — The SQL helper preserves parameter binding
  Each interpolated value stays in the values array. The statement text contains numbered placeholders for the supplied values.
  Evidence: `target-app/src/lib/safe-query.js:9`
  Do: Preserve parameter binding when adding tenant constraints.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0023** · note · score 4 · confidence 1.00 · effort s · maintainability — The legacy modal has no caller in the supplied application
  The inventory contains its definition but no import or route reference to this component. The broken legacy export route names a different file.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3`, `target-app/src/router.js:7`
  Do: No runtime fix identified for this component in the supplied scope.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** — The SQL tag emits positional parameters and keeps identifiers supplied as values. The member lookup still needs a tenant predicate. The route manifest names an absent file, while the standalone legacy modal has no reachable caller in the supplied code.
- **builder** — The receipt and organization update need one commit boundary. A rollback protects redelivery of one event, while a database increment protects independent events for the same organization. Both checks belong in the fix plan.
- **dreamer** — The authenticated payload still goes through JSON.parse and an event insert before the try block. Distinguish malformed envelopes from transient infrastructure errors and avoid exposing database messages in a 500 response.
- **empath** — The three-person promise applies to the aggregate and its PDF. The one-person guard, named scores and visible survey links have distinct effects on respondents. Keep separate fixes and identify where server enforcement is unverified.

Resolution: 1 add, 1 edit (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** — Only the legacy-export component path failed the manifest check. The legacy modal is a separate export with no supplied caller. The worker chooses rows[0], but duplicate billing emails depend on a schema constraint unavailable here.
- **builder** — The worker exercised against a synchronized in-memory database ended at 13 seats from 10 after purchases of two and three. Record those values so a regression test can distinguish the existing behavior from the required total of 15.
- **dreamer** — The dashboard effect can switch api while a request is outstanding, and its error branch never clears loading. The setup inputs have no consumer. These are independently repairable without inventing a missing backend contract.
- **empath** — The Pro button supplies business as the checkout plan before reaching any downstream provider. The checkout finding correctly describes the requested plan. The organizer screen discloses names, individual scores and links directly in its rendered table.

Resolution: 2 edit.

### Pass 3

- **skeptic** — All 12 file paths match the on-disk inventory and all 35 evidence anchors resolve. The source supports a visible PDF link below threshold. Its server implementation remains outside scope.
- **builder** — The webhook handler with a transient database error returned 500 on first delivery, then 200 with duplicate true on retry; the stub recorded zero organization updates. The proposed transaction and rollback cover that sequence.
- **dreamer** — Signing uses a constant-time comparison, but freshness is independent of HMAC equality and preserving all v1 candidates is necessary for rotation. These checks complement receipt-level idempotency.
- **empath** — A participant's promised threshold of three and the organizers' visible single-person score remain inconsistent. The dashboard skeleton on rejection and the checkout payload for Pro still lead to the reported user-facing failures.

Resolution: no deltas.

## Ledger

27 deltas across 3 passes: 24 add, 3 edit.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 24 add, 1 edit | builder, dreamer |
| 2 | 2 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
