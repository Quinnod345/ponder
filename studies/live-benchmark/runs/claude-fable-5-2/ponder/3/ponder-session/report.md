# Ponder — target-app and webhook-billing-slice code bug audit

`target-app-and-webhook-billing-slice-cod-2026-12-10` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-10T20:43:10.448Z

| | |
|---|---|
| Subject | target-app and webhook-billing-slice code bug audit |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 33 total · 32 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.09 | 0.00 | 0.03 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.03 | 0.00 | 0.02 | 0 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Webhook idempotency-before-processing and the hardcoded business plan are the worst bugs; privacy threshold in results contradicts survey copy; safe-query is sound and will draw a false SQLi alarm. |
| 2 | 0.12 | 0.09 | 0.03 | Webhook and action findings hold since they were reproduced; expect 2-4 changes from exercising the JSX screens (dashboard error path, billing plan arg, results gate) and from re-checking Stripe-behaviour claims in the worker. |
| 3 | 0.05 | 0.03 | 0.02 | Findings hold; applying the recommended fixes to scratch copies flips every reproduction, with at most one or two recommendations needing a wording fix where two fixes interact (webhook retry vs permanent failures). |

## Coverage

12 files enumerated, 12 graded.

## Findings

### Team actions - attach members to campaign `app.actions.team`
`target-app/src/actions/team-actions.js`

- **f-0002** · must · score 1 · confidence 0.90 · effort s · correctness — Member lookup is not scoped to the caller's tenant, so members of other tenants can be attached
  The campaign query is filtered by tenant_id = currentUser.tenantId, but the per-member query is only WHERE id = memberId. Any member id from any tenant passes the existence check and is inserted into campaign_members for the caller's campaign.
  Evidence: `target-app/src/actions/team-actions.js:12-12`, `target-app/src/actions/team-actions.js:5-5`
  Do: Add AND tenant_id = ${currentUser.tenantId} to the members lookup (or do a single INSERT ... SELECT from members filtered by tenant), and add a test that attaching a foreign-tenant member id is rejected.

- **f-0003** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Attach loop is not transactional, so a mid-loop failure leaves a partial attachment
  Each member is looked up and inserted with separate awaited statements and no transaction. If the third insert throws, the first two stay committed and the caller only sees an exception, with no way to know which members were attached. It is also two round-trips per member.
  Evidence: `target-app/src/actions/team-actions.js:11-18`
  Do: Wrap the loop in a transaction, or replace it with one set-based INSERT ... SELECT over the member id list so the operation is all-or-nothing.

- **f-0005** · should · score 2 · confidence 0.80 · effort s · error-handling — Unknown member ids are skipped silently and the action still returns ok
  When a member id does not exist the loop does nothing for it, and the function returns { ok: true } regardless of how many were attached (verified: attaching [1, 12345] reports ok with one row). memberIds is never validated: null or undefined throws a raw 'memberIds is not iterable' TypeError, and a string is iterated character by character and returns ok with nothing attached.
  Evidence: `target-app/src/actions/team-actions.js:11-19`
  Do: Validate that memberIds is an array, and return the attached and skipped ids (or throw when any id is unknown) instead of an unconditional ok.
  _Revised: p1 edit detail_

- **f-0004** · should · score 2 · confidence 0.65 · effort xs · boundary-conditions — Re-attaching an existing member inserts a duplicate row or aborts the loop
  The INSERT has no ON CONFLICT clause and memberIds is not de-duplicated. Calling the action twice, or passing the same id twice, either creates duplicate campaign_members rows or (if a unique constraint exists) throws part-way through the loop.
  Evidence: `target-app/src/actions/team-actions.js:14-16`
  Do: Add ON CONFLICT (campaign_id, member_id) DO NOTHING backed by a unique constraint, and de-duplicate memberIds before the loop.

### Billing screen `app.screens.billing`
`target-app/src/screens/billing.jsx`

- **f-0007** · must · score 1 · confidence 0.95 · effort xs · correctness — Both upgrade buttons start a Business checkout; the Pro button charges for the wrong plan
  startUpgrade ignores which plan was chosen and always calls onCheckout with plan: 'business'. The selected tier is only passed along as sourceTier. Clicking 'Upgrade to Pro' ($29) therefore starts a checkout for Business ($99).
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-14`, `target-app/src/screens/billing.jsx:19-19`
  Do: Pass the selected tier as the plan: onCheckout({ plan: selectedTier }). Add a test that clicking each button calls onCheckout with the matching plan.

- **f-0009** · should · score 2 · confidence 0.70 · effort s · state-and-concurrency — Checkout can be started repeatedly and a rejected checkout is never handled
  The upgrade buttons stay enabled while onCheckout is in flight, so a double click starts two checkouts. startUpgrade returns the promise to the click handler, where a rejection becomes an unhandled promise rejection with nothing shown to the user.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-19`
  Do: Track a pending state, disable both buttons while a checkout is starting, and catch a rejected onCheckout to show an error message.

- **f-0008** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Billing screen crashes when invoices is not yet loaded
  invoices.length is read unconditionally. If the parent renders the screen before invoices arrive, or the fetch fails and passes null or undefined, the whole page throws, including the plan cards.
  Evidence: `target-app/src/screens/billing.jsx:25-25`
  Do: Default the prop (invoices = []) or guard with invoices?.length, and render separate loading and error states for the invoice list.
  _Revised: p1 change severity, p1 change score, p1 change confidence_

### Dashboard screen `app.screens.dashboard`
`target-app/src/screens/dashboard.jsx`

- **f-0011** · must · score 1 · confidence 0.95 · effort xs · error-handling — A failed summary load leaves the dashboard on the loading skeleton forever
  The catch handler sets error but never sets isLoading to false. Because the isLoading check renders first, the skeleton stays on screen and the error banner is unreachable.
  Evidence: `target-app/src/screens/dashboard.jsx:15-17`, `target-app/src/screens/dashboard.jsx:20-26`
  Do: Clear the loading flag on both paths, for example with .finally(() => setIsLoading(false)), and add a test that a rejected fetchSummary renders the error banner.

- **f-0013** · should · score 2 · confidence 0.80 · effort m · correctness — Setup wizard discards its inputs, has no 'configure' step, and reappears on every load
  currentStep starts at 'welcome' on every mount, so every visit shows the wizard before the overview. The two inputs are uncontrolled and never read, so what the user types is thrown away. Next sets currentStep to 'configure', but no branch renders that step; it falls through to the overview.
  Evidence: `target-app/src/screens/dashboard.jsx:7-7`, `target-app/src/screens/dashboard.jsx:28-37`
  Do: Bind the inputs to state and submit them, render or remove the 'configure' step, and derive the initial step from persisted setup status so returning users go straight to the overview.

- **f-0012** · could · score 3 · confidence 0.75 · effort s · resource-lifecycle — Summary fetch has no cleanup, so stale or post-unmount responses update state
  The effect returns no cleanup. If the component unmounts or the api prop changes while a request is in flight, the old response still calls setSummary, and an older response can overwrite a newer one. On an api change isLoading and error are also not reset.
  Evidence: `target-app/src/screens/dashboard.jsx:9-18`
  Do: Use a cancelled flag or AbortController in the effect cleanup, and reset isLoading and error at the start of each fetch.
  _Revised: p1 change severity, p1 change score_

### Invitations screen `app.screens.invitations`
`target-app/src/screens/invitations.jsx`

- **f-0014** · must · score 1 · confidence 0.85 · effort s · correctness — Invitations table shows each named participant's individual score, breaking the survey's privacy promise
  The survey tells respondents that nobody at the company sees their answers and that leadership only sees one combined reading. The invitations table prints an Individual Score next to each participant's name as soon as they complete.
  Evidence: `target-app/src/screens/invitations.jsx:12-12`, `target-app/src/screens/invitations.jsx:21-21`, `target-app/src/screens/survey.jsx:8-12`
  Do: Remove the Individual Score column and stop sending individualScore to this screen from the API; keep only the Completed or Pending status.

- **f-0016** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Invitations screen crashes on a missing participants list and has no empty state
  participants.map is called unconditionally, so an undefined or null prop throws. An empty list renders a header-only table. A completed participant with no score yet would render 'undefined%'.
  Evidence: `target-app/src/screens/invitations.jsx:17-21`
  Do: Default participants to an empty array and render an empty-state row when there are none.

- **f-0015** · could · score 3 · confidence 0.50 · effort s · correctness — Each participant's survey magic link is displayed in the table
  The table prints /survey/{surveyHash} for every participant. The hash is the only credential in the /survey/:hash route, so anyone who can view this page can open a participant's survey as that person.
  Evidence: `target-app/src/screens/invitations.jsx:22-22`, `target-app/src/router.js:3-3`
  Do: Do not render the raw hash; deliver links only to the participant by email, or offer a resend action instead of showing the link.
  _Revised: p1 change severity, p1 change score, p1 change confidence_

### Results screen `app.screens.results`
`target-app/src/screens/results.jsx`

- **f-0017** · must · score 1 · confidence 0.90 · effort s · correctness — Results unlock after one response, but the survey promises a minimum of three
  The gate is campaign.completedCount < 1, and the empty-state copy says results unlock as soon as one person completes. The survey promises respondents that leadership only sees a combined reading once at least 3 teammates have completed. With one or two responses the 'combined' score exposes individual answers.
  Evidence: `target-app/src/screens/results.jsx:4-9`, `target-app/src/screens/survey.jsx:9-11`
  Do: Gate on a shared MIN_RESPONSES = 3 constant used by both the survey copy and the results screen, update the empty-state text to match, and enforce the same threshold in the results API and the PDF export endpoint.

- **f-0033** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Results gate fails open when completedCount is missing
  The gate is written as campaign.completedCount < 1. When completedCount is undefined or NaN the comparison is false, so the results page renders (the heading reads 'Combined Reading ( answered)') instead of the locked state. Raising the threshold to 3 does not fix this; a privacy gate should refuse unless it can prove the threshold is met.
  Evidence: `target-app/src/screens/results.jsx:4-4`, `target-app/src/screens/results.jsx:14-14`
  Do: Invert the check so it fails closed: show the locked state unless Number.isInteger(campaign.completedCount) && campaign.completedCount >= MIN_RESPONSES.
  _Revised: p2 edit detail_

- **f-0018** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Results screen crashes when aggregate is missing
  aggregate.overall is read without a guard. If the campaign has responses but the aggregate has not loaded or failed to compute, the page throws. If aggregate is present but has no overall value, the page prints 'Overall Score: %'.
  Evidence: `target-app/src/screens/results.jsx:15-15`
  Do: Render a loading or unavailable state unless aggregate.overall is a number, instead of dereferencing it unconditionally.
  _Revised: p1 change severity, p1 change score, p1 change confidence, p2 edit detail, p2 edit recommendation_

### Stripe webhook route handler `webhook.routes.stripe`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0029** · must · score 1 · confidence 0.95 · effort m · state-and-concurrency — A failed upgrade is marked as already processed, so Stripe's retry is dropped and the paid upgrade is lost
  The event id is inserted into stripe_webhook_events before the upgrade runs and is not removed when the upgrade throws. Reproduced: the first delivery returns 500 on a transient database error, Stripe's retry of the same event returns 200 {duplicate: true}, and the organisation is left on its old plan and seat limit. The same happens for every failure in the worker (organisation not found, invalid seats, an event with no data.object) and for a crash between the insert and the update. Today every worker failure is silent and permanent.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
  Do: Run the stripe_webhook_events insert and applyPlanUpgrade inside one database transaction and commit only after the upgrade succeeds, so a failure rolls the de-duplication row back and the retry is processed. Do not just delete the row in the catch block: the seat update is additive, so a crash after the UPDATE would apply the seats twice on retry. Add a test: first delivery fails, second delivery of the same event id applies the upgrade exactly once.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0030** · should · score 2 · confidence 0.80 · effort s · error-handling — Processing errors are returned in the response body and never logged
  The catch block sends err.message back to the caller and writes nothing to a log, so a failed upgrade leaves no server-side trace while internal error text (for example database messages) leaves the service. Every failure is a 500, including permanent ones such as 'Organization not found', which Stripe will keep retrying.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:26-28`
  Do: Log every failure with the event id and type and return a generic error body. Split failures in two: for a transient error (database unavailable) roll back and return 500 so Stripe retries; for a permanent error (organisation not found, invalid metadata, malformed event) roll back, then record the event as failed in a separate statement outside the transaction, raise an alert, and return 200 so Stripe stops retrying.
  _Revised: p3 edit recommendation_

- **f-0032** · could · score 3 · confidence 0.80 · effort xs · error-handling — A missing STRIPE_WEBHOOK_SECRET makes every webhook fail with 401 and no diagnostic
  If the environment variable is unset, verifyStripeSignature returns false and every event is answered 'Invalid signature'. Nothing distinguishes a misconfigured server from a forged request.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7-9`, `webhook-billing-slice/src/lib/webhook-crypto.js:4-4`
  Do: Fail fast at startup when STRIPE_WEBHOOK_SECRET is missing, or log a configuration error and return 500 instead of 401.

- **f-0031** · could · score 3 · confidence 0.60 · effort s · boundary-conditions — Body parsing and the event insert run outside the try block and the event shape is not validated
  req.text(), JSON.parse and the INSERT are outside the try, so a database outage or malformed body throws out of the handler with no controlled response. event.id, event.type and event.data.object are used without checks.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:5-15`, `webhook-billing-slice/src/routes/stripe-webhook.js:23-23`
  Do: Move parsing and the insert inside the try, return 400 for a body that is not a valid event, and check event.data.object exists before dispatching.

### Billing worker - apply plan upgrade `webhook.workers.billing`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0025** · must · score 1 · confidence 0.75 · effort m · correctness — Upgrade is applied to whichever organisation matches the checkout email
  The organisation is found by billing_email = customer_email. On a Checkout Session customer_email is null unless it was prefilled when the session was created (the address the customer typed is in customer_details.email), emails are not guaranteed unique across organisations (rows[0] is taken arbitrarily), and the comparison is case-sensitive. Reproduced against a mock database: a null customer_email and an email differing only by case both throw 'Organization not found'; with two organisations sharing an email the first row is upgraded. A paid upgrade can fail or land on the wrong organisation.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:2-2`, `webhook-billing-slice/src/workers/billing-worker.js:6-14`
  Do: Set client_reference_id (or metadata.org_id) to the organisation id when creating the Checkout Session and look the organisation up by that id; fall back to the stored Stripe customer id. Do not switch to customer_details.email: any email-based match has the same uniqueness and mutability problem.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0027** · should · score 2 · confidence 0.80 · effort s · boundary-conditions — Missing or malformed checkout metadata silently becomes 'pro' and +5 seats
  A missing tier defaults to 'pro' and missing seats defaults to 5, so a Business purchase whose metadata was dropped is recorded as Pro with 5 extra seats. Reproduced: no metadata gives pro and +5; seats 'abc' gives NaN; seats '-50' takes a 10-seat organisation to -40; a numeric 0 is treated as missing and becomes 5; an unknown tier string is written to plan_tier verbatim. plan_tier is overwritten on every event, so an event carrying the default can downgrade a Business organisation to Pro.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3-4`, `webhook-billing-slice/src/workers/billing-worker.js:15-15`
  Do: Require tier to be one of the known plans and seats to be a positive integer; throw a descriptive error when either is missing or invalid instead of defaulting.
  _Revised: p1 edit detail_

- **f-0026** · should · score 2 · confidence 0.75 · effort s · state-and-concurrency — Seat limit is updated with a read-then-write, so concurrent events lose updates
  seat_limit is read, incremented in JavaScript, and written back in a second statement with no transaction or row lock. Two events for the same organisation processed at once both read the old value and one increment is lost. If the column is returned as a string (BIGINT or NUMERIC), seat_limit + seatDelta concatenates instead of adding.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-9`, `webhook-billing-slice/src/workers/billing-worker.js:15-20`
  Do: Do the increment in SQL in one statement: UPDATE organizations SET plan_tier = $1, seat_limit = seat_limit + $2, updated_at = NOW() WHERE id = $3.

- **f-0028** · should · score 2 · confidence 0.70 · effort s · correctness — Upgrade is granted without checking that the session was paid
  checkout.session.completed also fires for delayed payment methods with payment_status 'unpaid'. The worker upgrades the plan without reading payment_status, so an organisation can be upgraded before, or without, the payment succeeding.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:1-4`, `webhook-billing-slice/src/routes/stripe-webhook.js:22-24`
  Do: Apply the upgrade only when checkoutSession.payment_status is 'paid' (or 'no_payment_required'), and handle checkout.session.async_payment_succeeded for delayed methods.

### Route table `app.router`
`target-app/src/router.js`

- **f-0001** · should · score 1 · confidence 0.85 · effort xs · correctness — Route /settings/legacy-export points at a component file that does not exist
  The route table maps /settings/legacy-export to src/screens/legacy-export.jsx, but target-app/src/screens/ contains no such file (only billing, dashboard, invitations, legacy-v1-modal, results, survey). Navigating to the route, or resolving the table at build time, fails on a missing module.
  Evidence: `target-app/src/router.js:7-7`
  Do: Remove the /settings/legacy-export entry from the route table, or restore the missing legacy-export screen. Do not repoint the route at legacy-v1-modal.jsx: that component is a modal that renders nothing unless isOpen is passed, not a routed screen. Add a test asserting every routes[].component path resolves to a file.
  _Revised: p1 edit recommendation, p1 change severity_

### Stripe signature verification `webhook.lib.crypto`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0023** · should · score 2 · confidence 0.85 · effort xs · correctness — Signature check never validates the timestamp, so captured webhooks can be replayed
  The t value from the header is used in the signed payload but is never compared to the current time. A request captured once stays valid indefinitely; the only remaining defence is the event_id de-duplication table in the route.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6-10`
  Do: Reject when Math.abs(Date.now() / 1000 - Number(parts.t)) exceeds a tolerance (Stripe's default is 300 seconds), and reject a non-numeric t.

- **f-0024** · should · score 2 · confidence 0.80 · effort s · boundary-conditions — Only the last v1 signature in the header is checked, so valid events are rejected during secret rotation
  The header is parsed with Object.fromEntries, which keeps only the last value per key. Stripe sends several v1 entries while a signing secret is being rolled; if the matching signature is not the last one, a genuine event fails verification and is answered with 401.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:12-14`
  Do: Collect every v1 value and accept if any one matches with timingSafeEqual, or replace the hand-rolled check with stripe.webhooks.constructEvent.

### Legacy V1 settings modal `app.screens.legacy-v1-modal`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0022** · could · score 2 · confidence 0.80 · effort xs · correctness — Modal text is light grey on white and nearly unreadable
  The inline style sets color #ccc on background #fff, a contrast ratio of about 1.6:1, so the heading and button text are barely visible.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:6-6`
  Do: If the modal is kept, use a text colour with at least 4.5:1 contrast and move the styling into the stylesheet.

- **f-0021** · could · score 3 · confidence 0.80 · effort xs · maintainability — LegacyV1Modal is not imported or routed anywhere
  No file in target-app imports legacy-v1-modal.jsx and the route table does not reference it. It is dead code.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-3`, `target-app/src/router.js:1-8`
  Do: Delete the file, or wire it to a route if it is still wanted.

### Survey screen `app.screens.survey`
`target-app/src/screens/survey.jsx`

- **f-0020** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Survey crashes on a missing question list and allows an empty checkup to be submitted
  questions.map is called unconditionally, so an undefined prop throws. With an empty array the form renders only the submit button, so an empty checkup can be submitted. A missing companyName leaves a blank where the name should be: the heading reads ' Team Checkup' and the privacy promise reads 'nobody at  sees what you answered'.
  Evidence: `target-app/src/screens/survey.jsx:7-7`, `target-app/src/screens/survey.jsx:15-21`
  Do: Render a 'survey unavailable' state when questions is missing or empty, and do not render the submit button in that case.
  _Revised: p2 edit detail_

- **f-0019** · could · score 3 · confidence 0.55 · effort s · state-and-concurrency — Survey form has no submit guard, so answers can be submitted more than once
  onSubmit is passed straight to the form and the submit button is never disabled. A double click or Enter key repeat submits the checkup twice, and the component relies entirely on the parent to call preventDefault.
  Evidence: `target-app/src/screens/survey.jsx:14-21`
  Do: Wrap onSubmit in a handler that calls preventDefault, sets a submitting flag, and disables the button until the submission settles.

### sql tagged-template query builder `app.lib.safe-query`
`target-app/src/lib/safe-query.js`

- **f-0006** · note · score 4 · confidence 0.90 · effort xs · correctness — sql tag parameterises every interpolated value correctly; no injection path found
  Each interpolated value is replaced by a positional $n placeholder and returned in a separate values array; no value is concatenated into the SQL text. Placeholder numbering matches the values order. No defect found. The only limitation is that it cannot compose fragments or identifiers, which nothing in scope needs.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: No change required.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0010` (app.screens.billing) — Invoice amounts are rendered as raw values with no currency formatting · retracted in pass 1 by the skeptic: billing.jsx:28 renders inv.amount; no file in scope defines its type or unit -> 'minor units' is a guess about data shape, not a code defect. Unsupported.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Checked mechanically, not by reading: 52 evidence anchors across 32 findings all resolve and are in range; four same-unit+dimension pairs inspected and each pair is two distinct root causes, not duplicates. Then executed copies of the non-JSX modules against mock databases. Reproduced: f-0029 (500 then '200 duplicate', org left on free/10 seats), f-0024 (matching v1 listed first of two -> false), f-0023 (10-year-old timestamp verifies), f-0026 (concurrent +5/+7 from 10 gives 17; string seat_limit gives '105'), f-0027 (no metadata -> pro/+5, 'abc' -> NaN, '-50' -> -40), f-0002/f-0003/f-0004/f-0005 (foreign member 99 attached, duplicate row, partial insert, unconditional ok), f-0001 (component path missing on disk). f-0006 holds as a clean bill: hostile value is bound as $1, never concatenated - there is no SQL injection here and none should be reported. One deletion: f-0010 asserts invoice amounts are in minor units; nothing in scope says what inv.amount holds, it could equally be a preformatted string - a guess about data shape, not a defect in the code. f-0015 and f-0019 rest on unseen parents/product intent but describe what the code does accurately; that is a ranking question for the Empath, not a deletion. NOT DONE: one delete.
- **builder** (confidence 0.80) — Written against the surviving set. Most recommendations already name a change someone could make tomorrow. Four need sharpening with what the repro showed. f-0001: the tempting fix is to repoint the route at legacy-v1-modal.jsx - say explicitly not to, a modal that returns null without isOpen is not a routed screen. f-0029: 'delete the row on failure' is not enough because the worker's seat update is additive, so a crash after the UPDATE would double-apply on retry; the transaction is the fix, and the detail should name the three reproduced triggers. f-0027: record the verified outcomes and the unconditional plan_tier overwrite. f-0005: a string memberIds is iterated per character and returns ok, null throws a raw TypeError - put the real behaviour in the detail. f-0025: name customer_details.email so nobody 'fixes' it by swapping one email field for another. Suggested order for the plan: f-0029 with f-0030 first (stops silent loss and makes failures visible), then f-0007, f-0002, f-0017/f-0014, f-0011, f-0025. NOT DONE: five edits.
- **dreamer** (confidence 0.80) — Ran first, before the set was defended. Two through-lines no single-file finding carries. (1) The privacy promise in survey.jsx:8-12 is the only spec in the app and nothing enforces it: results.jsx gates at 1 not 3, invitations.jsx prints a per-person score, and both screens receive the sensitive data as props, so a client-side gate is not a fix on its own - the API has to withhold. Probing the gate itself found new ground: `undefined < 1` is false, so a campaign object without completedCount renders results - the gate fails open, and will still fail open after the threshold is raised to 3 unless the comparison is inverted. Adding that. (2) In the webhook slice the bugs compound: any worker failure (null customer_email, NaN seats, event without data.object - all reproduced) returns 500, and the route's insert-before-process then converts Stripe's retry into '200 duplicate'. So every worker defect is silently permanent today. Reachability query: legacy-export.jsx is referenced but missing, legacy-v1-modal.jsx exists but is unreferenced; all 12 files on disk are enumerated, no unit missing. Considered and not adding: a plan-identifier contract gap between billing.jsx (`plan`, `sourceTier`) and the worker (`metadata.tier`) - the code that creates the Checkout Session is not in scope, so it is a question for the owner, not a finding. NOT DONE: one add.
- **empath** (confidence 0.75) — Ranked from the files and the repro output, not the prose. The top tier is right and all money- or trust-critical: lost paid upgrade (f-0029), Pro button buying Business (f-0007), cross-tenant attach (f-0002), the two privacy breaches against a written promise to respondents (f-0014, f-0017), dashboard stuck loading on any API error (f-0011), and upgrade keyed on email (f-0025). Over-ranked: f-0001 is a guaranteed break but on a legacy settings route few people visit - should, not must. f-0008 and f-0018 are missing prop guards whose trigger depends on a parent we cannot see; the lens calls that 'acceptable, lacks defensive guards' (3), and the sibling findings f-0016 and f-0020 were already graded 3/could - bringing them in line. f-0012 only bites when the api prop changes mid-request, which is rare - could. f-0015: showing an invite link on an invitations admin screen may be the intended feature; it matters only in light of the privacy promise - could at 0.5 until the owner confirms intent. No must sits below 0.75 confidence. NOT DONE: five re-grades.

Resolution: 1 add, 5 edit, 5 change, 1 delete (plus 32 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-ran the anchor check on the revised set: 32 live findings, 53 anchors, 0 problems, no dangling f-references. Then tried to disprove the screen findings by rendering. All reproduced: rejected fetch leaves state [isLoading true, error '503 from API'] and paints the skeleton; Pro/Business/Pro clicks produce three {plan:'business'} calls; completedCount 1 and 2 render the overall score; a missing or NaN count renders results; invitations paints 'Ada Completed 42%'; undefined invoices/participants/questions/aggregate each throw. But rendering falsified two sentences the set was carrying: f-0020 says a missing companyName renders 'undefined Team Checkup' and f-0033 says the heading reads 'undefined answered' - React renders undefined as nothing, so the real output is ' Team Checkup' and '( answered)'. (f-0016's 'undefined%' is a template literal and is correct - verified.) The findings themselves hold; the wrong sentences are the Builder's to fix, not grounds to delete. Retraction f-0010 stays retracted: amount 2900 and '$29.00' both print verbatim, which still says nothing about what the API sends. No deletes. DONE once the two sentences are corrected.
- **builder** (confidence 0.80) — Three prose fixes, all from the render. f-0020 and f-0033 each carry a sentence that is false (React drops undefined; it does not print the word), and a developer who tries to reproduce from the detail would not see what it describes - correcting both to the observed output. f-0018 gains the second observed failure: an aggregate object without 'overall' does not crash, it prints 'Overall Score: %', so the guard has to cover the field, not just the object. Every other recommendation was re-read against its file and names a concrete change. Next pass I want to prove the must-level recommendations rather than re-read them: apply each to a scratch copy and confirm the reproduction flips. NOT DONE: three edits.
- **dreamer** (confidence 0.75) — Went looking for gaps by rendering copies of all six screens through a minimal hooks runtime and feeding each one the inputs no finding had tried: missing props, empty lists, NaN and string counts, a rejecting and a synchronously-throwing API, a stale response arriving after a newer one, duplicate question ids, a campaign id containing a path. Everything that misbehaved is already a finding (stuck skeleton f-0011, stale overwrite f-0012, wizard f-0013, plan hardcode f-0007, unhandled rejection f-0009, gate at 1 f-0017, fail-open f-0033, per-person score f-0014). The leftovers are trivia I am deliberately not adding: an unencoded campaign id in the export href, '/survey/' for a missing hash, a sync throw from fetchSummary. On the webhook side I re-derived what a setup-mode or free-trial session looks like (payment_status 'no_payment_required') and f-0028's recommendation already handles it. The through-lines from pass 1 stand: one unenforced privacy promise, and one idempotency bug that makes every other billing defect silent. No new ground. DONE, zero adds.
- **empath** (confidence 0.80) — Re-ranked with the render output in hand. Seven musts, each either costs a customer money, breaks a written promise to survey respondents, crosses a tenant boundary, or blanks the home screen on any API error - and each now has a reproduction, none is below 0.75 confidence. I looked for anything pass 1 demoted too far: f-0001 (dead legacy route) and the prop-guard group (f-0008, f-0016, f-0018, f-0020) still depend on parents nobody can see, so could/should is honest. f-0033 stays should: it needs an API payload that omits the count, but when it fires it bypasses a privacy gate. f-0015 stays a could at 0.5 - it is a question for the owner (is showing invite links to admins intended?), and the plan should present it as one. Nothing to re-grade. DONE.

Resolution: 3 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Tried to disprove the recommendations instead of the findings. Built scratch copies with each must and should recommendation applied and re-ran the pass-1 and pass-2 reproductions against them: fail-then-retry now applies the upgrade exactly once (business/20) and a third delivery is a duplicate; rotation headers verify in either order while a 1-hour-old or non-numeric timestamp is rejected; concurrent +5/+7 gives 22; null customer_email resolves by client_reference_id; missing metadata, 'abc', '-50' and an unknown tier are refused; foreign member 99 is skipped and a mid-loop failure leaves zero rows; the Pro button sends plan 'pro'; a rejected fetch paints the error banner; counts 1, 2, missing and NaN stay locked and 3 unlocks; the per-person score is gone. Every reproduction flipped, so no finding is describing a non-problem and no recommendation is a non-fix. Anchor check re-run: 32 live, 53 anchors, 0 problems. Nothing to delete. DONE.
- **builder** (confidence 0.85) — Implementing the webhook fixes together exposed one pair of recommendations that pull against each other. f-0029 says roll the de-duplication row back on failure so Stripe's retry is processed; f-0030 says do not retry permanent failures endlessly and write a dead-letter record. Applied naively, the dead-letter row is written inside the transaction that is then rolled back, and a permanent failure returned as 500 is retried for days. The working shape, proven on the scratch copy, is: transient error -> roll back and return 500; permanent error -> roll back, then record the failed event outside the transaction and return 2xx. Rewriting f-0030's recommendation to say that. Every other recommendation was implemented as written and worked. NOT DONE: one edit; after it, DONE.
- **dreamer** (confidence 0.80) — Looked for what only appears once the fixes exist. Applying the worker fixes raised one question nobody had asked: when an unpaid session is skipped, the event is still committed as processed - is the upgrade then lost? No: the later async_payment_succeeded is a different event id, and f-0028 already tells the reader to handle it. Applying the results fix showed a string count '3' now locks the page - that is the fail-closed behaviour f-0033 asks for, not a new defect. I found no failure mode that the fixed copies introduce and no file or dimension left unexamined: correctness, error handling, boundaries and concurrency each have reproduced findings; resource lifecycle has one (the dashboard effect) and nothing else in scope holds a resource. If the reader takes one paragraph from this audit: two written promises are being broken - 'your answers stay private until three people respond' and 'you get the plan you paid for' - and in both cases the breach is silent. DONE, zero adds.
- **empath** (confidence 0.80) — Read the set as the person who has to schedule it. Seven musts is a believable first sprint: five are xs or s fixes (plan argument, loading flag, tenant filter, score column, threshold) and two are m (webhook transaction, organisation lookup by id). The shoulds are hardening on the same paths and the coulds are prop guards, dead code and one product question (f-0015). The fix proofs changed no ranking: nothing turned out harder than its effort grade and nothing turned out not to matter. No must is below 0.75 confidence. Nothing to re-grade. DONE.

Resolution: 1 edit.

## Ledger

48 deltas across 3 passes: 33 add, 9 edit, 5 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 33 add, 5 edit, 5 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 3 edit | builder |
| 3 | 1 edit | builder |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
