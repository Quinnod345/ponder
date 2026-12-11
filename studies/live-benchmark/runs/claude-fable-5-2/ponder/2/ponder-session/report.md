# Ponder — target-app and webhook-billing-slice bug audit

`target-app-and-webhook-billing-slice-bug-2026-12-10` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-10T20:30:45.446Z

| | |
|---|---|
| Subject | target-app and webhook-billing-slice bug audit |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 37 total · 34 open · 0 resolved · 0 deferred · 3 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.09 | 0.00 | 0.01 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find cross-file contract breaks (privacy threshold, tier selection, webhook dedup-before-processing) plus unguarded null/empty inputs in the screens; safe-query.js will turn out sound. |
| 2 | 0.10 | 0.09 | 0.01 | The six musts hold on re-read; a few wording or ranking corrections in the UI screens, which pass 1 probed less than the webhook code; at most one new finding. |
| 3 | 0.03 | 0.00 | 0.03 | Evidence anchors resolve to the lines the findings describe; at most one anchor or wording correction, no adds and no retractions. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### attachMembersToCampaign action `target.actions.team-actions`
`target-app/src/actions/team-actions.js`

- **f-0003** · must · score 1 · confidence 0.85 · effort xs · correctness — Member lookup is not scoped to the caller's tenant
  The campaign query is filtered by currentUser.tenantId, but the member query selects by id alone. A caller can pass member ids belonging to another tenant and they are attached to the caller's campaign, crossing the tenant boundary the first query was written to enforce.
  Evidence: `target-app/src/actions/team-actions.js:5-5`, `target-app/src/actions/team-actions.js:12-12`
  Do: Add AND tenant_id = ${currentUser.tenantId} to the members lookup and treat a member outside the tenant as an error.

- **f-0004** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Attach loop is not atomic and does not tolerate duplicates
  Each member is inserted with its own statement and there is no transaction. If any insert fails part-way through, the earlier rows stay committed and the caller gets an exception with no way to know which members were attached. The INSERT has no ON CONFLICT clause, so re-attaching an existing member either creates a duplicate row or raises a unique violation mid-loop.
  Evidence: `target-app/src/actions/team-actions.js:11-18`
  Do: Run the loop inside one transaction, or replace it with a single multi-row INSERT ... ON CONFLICT (campaign_id, member_id) DO NOTHING.

- **f-0005** · should · score 2 · confidence 0.80 · effort xs · error-handling — Unknown member ids are skipped silently and the call still reports ok
  When a member id is not found the loop moves on without recording it, and the function returns { ok: true } regardless of how many members were actually attached. A caller who sent ten ids and attached none sees the same result as full success. This assumes db.one resolves to null on zero rows, as the campaign check on line 7 does; if it rejects instead, a single unknown id aborts the loop part-way with earlier inserts already committed.
  Evidence: `target-app/src/actions/team-actions.js:13-19`
  Do: Return the attached and skipped ids, or throw when any requested member is missing.
  _Revised: p1 edit detail_

- **f-0006** · could · score 3 · confidence 0.70 · effort s · boundary-conditions — memberIds is used without validation
  A null or non-iterable memberIds throws a TypeError after the campaign query has already run, a list with repeated ids inserts the same member twice, and the loop issues two sequential queries per id with no upper bound on the list length.
  Evidence: `target-app/src/actions/team-actions.js:3-3`, `target-app/src/actions/team-actions.js:11-12`
  Do: Validate that memberIds is an array, de-duplicate it, cap its length, and fetch all members in one query.

### Billing screen `target.screens.billing`
`target-app/src/screens/billing.jsx`

- **f-0008** · must · score 1 · confidence 0.90 · effort xs · correctness — Both upgrade buttons start a Business checkout
  startUpgrade receives the tier the user clicked but always calls onCheckout with plan: 'business' and passes the clicked tier only as sourceTier. Clicking 'Upgrade to Pro' on the $29 card therefore starts checkout for the $99 Business plan.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-14`, `target-app/src/screens/billing.jsx:19-19`
  Do: Pass the selected tier as the plan: onCheckout({ plan: selectedTier }).

- **f-0010** · should · score 2 · confidence 0.70 · effort s · error-handling — Checkout buttons have no pending or failure handling
  BillingScreen takes only invoices and onCheckout, and the click handlers discard the value onCheckout returns. The component therefore has no way to show that a checkout is starting or that it failed: the buttons stay enabled, a second click calls onCheckout again, and a rejected promise is not caught here.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-19`
  Do: Await onCheckout in the handler, keep a pending flag that disables both buttons while it runs, and catch failures to show an error message on the screen.
  _Revised: p2 edit detail, p2 edit recommendation_

- **f-0009** · could · score 3 · confidence 0.75 · effort xs · boundary-conditions — Screen crashes when invoices is not an array
  The invoices section reads invoices.length directly. If the prop is undefined or null, for example while invoices are still loading or after a failed fetch, the whole billing page throws during render, taking the plan cards with it.
  Evidence: `target-app/src/screens/billing.jsx:25-25`
  Do: Default the prop to an empty array and render distinct loading and error states for the invoices section.
  _Revised: p1 change severity, p1 change score_

### Dashboard screen `target.screens.dashboard`
`target-app/src/screens/dashboard.jsx`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · error-handling — A failed summary fetch leaves the dashboard on the loading screen forever
  The catch handler sets the error message but never sets isLoading to false. Because the isLoading branch is checked before the error branch, the error banner can never render: a failed fetch shows 'Loading workspace...' indefinitely.
  Evidence: `target-app/src/screens/dashboard.jsx:15-17`, `target-app/src/screens/dashboard.jsx:20-26`
  Do: Set isLoading to false in a finally handler so the error banner is reachable, and add a retry action to the banner.

- **f-0013** · should · score 2 · confidence 0.80 · effort m · correctness — Setup wizard shows on every visit and discards what the user types
  currentStep is local state that always starts at 'welcome', so every mount shows the setup step even for a workspace that already has campaigns. The two inputs are uncontrolled and nothing reads them, so the values are lost when Next is clicked. Next moves to a 'configure' step that has no branch, so it falls through to the overview. One of the inputs asks the user for an 'Internal schema version'.
  Evidence: `target-app/src/screens/dashboard.jsx:7-7`, `target-app/src/screens/dashboard.jsx:28-37`
  Do: Decide whether setup is needed from the fetched summary, persist the wizard inputs, remove the internal schema version field, and either implement the configure step or go straight to the overview.

- **f-0014** · could · score 3 · confidence 0.65 · effort s · state-and-concurrency — Summary fetch has no cancellation or reset
  The effect never cancels its request, so a response that arrives after unmount or after the api prop changes still writes state, and an older response can overwrite a newer one. When api changes, isLoading and error keep their previous values. If the parent passes a new api object on each render the effect refetches on every render.
  Evidence: `target-app/src/screens/dashboard.jsx:9-18`
  Do: Guard the state updates with a cancelled flag set in the effect cleanup, and reset isLoading and error at the start of each run.

### Invitations screen `target.screens.invitations`
`target-app/src/screens/invitations.jsx`

- **f-0015** · must · score 1 · confidence 0.85 · effort s · correctness — Individual scores are shown by name, against the survey's privacy promise
  The table has an 'Individual Score' column that prints each completed participant's score next to their name. The survey screen tells respondents that nobody at the company sees what they answered and that leadership sees only one combined reading.
  Evidence: `target-app/src/screens/invitations.jsx:12-12`, `target-app/src/screens/invitations.jsx:21-21`, `target-app/src/screens/survey.jsx:8-12`
  Do: Remove the Individual Score column and stop sending individualScore to this screen from the API.

- **f-0016** · should · score 2 · confidence 0.60 · effort s · correctness — Each participant's survey link is displayed to the invitations viewer
  The Magic Link column prints /survey/<surveyHash> for every participant, including those who have already completed. The hash is the only credential on the survey route, so anyone who can view this screen can open a colleague's survey and submit answers as that colleague. The survey screen as written does not show saved answers, so this does not by itself reveal what someone answered.
  Evidence: `target-app/src/screens/invitations.jsx:13-13`, `target-app/src/screens/invitations.jsx:22-22`, `target-app/src/router.js:3-3`
  Do: Deliver links to participants directly and replace the column with a resend action; at minimum hide the link once the survey is completed and expire the hash on submission.
  _Revised: p1 edit detail_

- **f-0017** · could · score 3 · confidence 0.70 · effort s · boundary-conditions — No handling for a missing or empty participant list, or a missing score
  participants.map throws if the prop is undefined. An empty list renders a header row with no body and no explanation. A completed participant without an individualScore renders 'undefined%'.
  Evidence: `target-app/src/screens/invitations.jsx:17-21`
  Do: Default participants to an empty array and render an empty state explaining how to invite people.
  _Revised: p1 change severity, p1 change score_

### Results screen `target.screens.results`
`target-app/src/screens/results.jsx`

- **f-0019** · must · score 1 · confidence 0.90 · effort s · correctness — Results unlock after one response although respondents are promised a minimum of three
  The gate shows results once completedCount is at least 1, and the empty-state copy says so. The survey screen promises respondents that leadership sees a combined reading only once at least 3 teammates have completed. With one respondent the 'combined' score and the PDF export are that person's own result, so the first respondent is not anonymous.
  Evidence: `target-app/src/screens/results.jsx:4-9`, `target-app/src/screens/results.jsx:15-18`, `target-app/src/screens/survey.jsx:10-11`
  Do: Gate on completedCount < 3 using a shared minimum-responses constant, update the empty-state copy to match, and enforce the same minimum in the aggregate and pdf-export API endpoints.

- **f-0036** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Results gate opens when completedCount is missing
  The gate is written as completedCount < 1. When the campaign object has no completedCount, or a non-numeric one, the comparison is false and the screen goes on to show the score and the export link. A check that protects respondent anonymity should treat an unknown count as locked, and changing the 1 to a 3 does not fix this.
  Evidence: `target-app/src/screens/results.jsx:4-4`
  Do: Write the gate so that it only opens on a known count: if (!campaign \|\| !(campaign.completedCount >= MIN_RESPONSES)) show the locked state.

- **f-0020** · could · score 3 · confidence 0.75 · effort xs · boundary-conditions — Screen crashes when aggregate is missing
  Once the campaign passes the gate the screen reads aggregate.overall without checking that aggregate exists. If the aggregate is still loading or failed to load, render throws; if overall is absent it prints 'undefined%'.
  Evidence: `target-app/src/screens/results.jsx:15-15`
  Do: Render a loading or error state when aggregate is null and only show the score when overall is a number.
  _Revised: p1 change severity, p1 change score_

- **f-0021** · could · score 3 · confidence 0.70 · effort xs · error-handling — A missing campaign is presented as 'no responses yet'
  The same branch handles a null campaign and a campaign with no completions, so a campaign that failed to load or does not exist tells the user to wait for responses.
  Evidence: `target-app/src/screens/results.jsx:4-10`
  Do: Split the null-campaign case into its own loading or not-found state.

### Stripe webhook route `webhook.routes.stripe-webhook`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0028** · must · score 1 · confidence 0.95 · effort s · state-and-concurrency — A failed event is recorded as received, so Stripe's retry is dropped as a duplicate
  The handler inserts the event id into stripe_webhook_events before doing the work. If applyPlanUpgrade then throws, the handler returns 500 and Stripe retries, but the retry finds the row already present, takes the rowCount === 0 branch and returns 200 with duplicate: true. The upgrade is never applied and Stripe stops retrying. Reproduced with a fake database: first delivery during a database error returned 500, the retry returned 200 duplicate, and zero upgrades were applied. The insert and the upgrade are also not in one transaction, so a crash between them loses the event the same way.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
  Do: Check out one database client and run BEGIN, the dedup INSERT ... ON CONFLICT DO NOTHING, applyPlanUpgrade on that same client, then COMMIT; on any error ROLLBACK and return 500 so the event row disappears and Stripe's retry is processed. Add a test that fails the first delivery and asserts the retry applies the upgrade.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0030** · should · score 2 · confidence 0.80 · effort xs · error-handling — Processing errors are not logged and their message is returned to the caller
  The catch block returns err.message in the response body and writes nothing to a log. Operators have no record of why an upgrade failed, and internal error text such as database messages is sent out in the HTTP response.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:26-28`
  Do: Log the error with the event id and type, and return a generic 500 body. Once failed events are retried properly, also separate failures that can never succeed, such as an unknown organisation, from transient ones: record and alert on the former and acknowledge with 200 so Stripe does not retry them for days.
  _Revised: p2 edit recommendation_

- **f-0029** · should · score 2 · confidence 0.65 · effort s · correctness — Upgrade is applied without checking that the session was paid
  checkout.session.completed is handled for every session on the account. Stripe sends that event for delayed payment methods while payment_status is still 'unpaid', with the outcome arriving later as checkout.session.async_payment_succeeded or async_payment_failed, and neither of those is handled. It also sends it for setup-mode sessions that collect a payment method without charging. Reproduced: a signed event with payment_status 'unpaid' returned 200 and applied the upgrade.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-24`
  Do: Apply the upgrade only when the session mode is the one used for plan purchases and payment_status is 'paid' (or 'no_payment_required' for a trial or fully discounted subscription), and handle checkout.session.async_payment_succeeded for delayed methods.
  _Revised: p1 edit detail, p1 edit recommendation_

- **f-0031** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Body parsing and configuration are unguarded
  JSON.parse and the dedup insert sit outside the try block, so a parse failure or a missing event id surfaces as an unhandled rejection rather than a controlled response. A missing STRIPE_WEBHOOK_SECRET makes every request fail verification with 401 and nothing reports the misconfiguration.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7-15`
  Do: Fail fast at startup when the secret is unset, and wrap parsing and shape checks so malformed events return 400.

- **f-0037** · could · score 3 · confidence 0.50 · effort m · correctness — Cancellations and failed renewals never reduce the plan
  The billing screen sells monthly plans, but the route acts on checkout.session.completed only. Events such as customer.subscription.deleted and invoice.payment_failed are recorded and acknowledged without effect, so an organisation that cancels or stops paying keeps its tier and seats. This may be handled outside this slice.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-25`, `target-app/src/screens/billing.jsx:13-13`
  Do: Confirm where subscription lifecycle events are handled; if nowhere, handle customer.subscription.deleted and customer.subscription.updated to downgrade the organisation.

### Route table `target.router`
`target-app/src/router.js`

- **f-0001** · should · score 1 · confidence 0.90 · effort xs · correctness — Route /settings/legacy-export points at a component file that does not exist
  The route table maps /settings/legacy-export to src/screens/legacy-export.jsx, but target-app/src/screens/ contains no such file (it holds billing, dashboard, invitations, legacy-v1-modal, results and survey only). Navigating to the route fails when the router tries to resolve the component.
  Evidence: `target-app/src/router.js:7-7`
  Do: Remove the /settings/legacy-export entry, or restore the missing screen if the export is still a supported feature.

- **f-0002** · could · score 3 · confidence 0.70 · effort s · maintainability — Components are referenced by string path and there is no not-found route
  Every route names its component as a plain string, so a missing or renamed file is invisible to the bundler and linter until someone navigates there, which is how the dangling legacy-export entry went unnoticed. The table also has no catch-all entry, so unknown URLs have no defined behaviour.
  Evidence: `target-app/src/router.js:1-8`
  Do: Reference components through import() or static imports so a missing file fails the build, and add a catch-all not-found route.

### Survey screen `target.screens.survey`
`target-app/src/screens/survey.jsx`

- **f-0023** · should · score 2 · confidence 0.60 · effort s · error-handling — Survey form cannot show that a submission is in flight or failed
  SurveyScreen takes only companyName, questions and onSubmit, and hands the raw submit event straight to onSubmit. It has no state or prop for a submission in progress, a failure or a success, so the button stays enabled for repeat presses and a respondent whose submission fails is shown nothing by this screen. Correct behaviour also depends on the parent remembering to call preventDefault; without it the browser performs a native GET submission that puts the answers in the URL.
  Evidence: `target-app/src/screens/survey.jsx:14-14`, `target-app/src/screens/survey.jsx:21-21`
  Do: Handle the submit event in this component: call preventDefault, collect the answers, disable the button while the request is in flight, and show the outcome.
  _Revised: p2 edit title, p2 edit detail_

- **f-0024** · could · score 3 · confidence 0.70 · effort s · boundary-conditions — No handling for missing props, and the answer scale is unexplained
  questions.map throws when questions is undefined, an empty list renders a form with only a submit button, and an undefined companyName renders 'undefined Team Checkup'. Each answer is a bare number input from 1 to 5 with no indication of which end is good.
  Evidence: `target-app/src/screens/survey.jsx:7-9`, `target-app/src/screens/survey.jsx:15-19`
  Do: Guard against missing props, hide the form when there are no questions, and replace the number input with labelled radio options.

### Stripe signature verification `webhook.lib.webhook-crypto`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0026** · should · score 2 · confidence 0.85 · effort s · boundary-conditions — Only the last v1 signature in the header is checked
  The header is folded into an object with Object.fromEntries, which keeps one value per key. Stripe sends several v1 signatures while a signing secret is being rolled, one per active secret. If the signature for the configured secret is not the last one, a genuine event is rejected with 401.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:11-14`
  Do: Collect every v1 value and accept the request if any of them matches the expected signature in constant time.
  _Revised: p1 change confidence_

- **f-0025** · should · score 2 · confidence 0.80 · effort xs · correctness — Signature timestamp is never checked against the current time
  The t value from the header is used only as HMAC input. A request that was validly signed at any time in the past verifies forever; a signature with a three-year-old timestamp was accepted in testing. Stripe's scheme expects the receiver to reject timestamps outside a tolerance, normally five minutes. The route's event-id dedup blunts replays of events it has already recorded, so the exposure is events whose dedup row is gone, and any event whose row is rolled back once the dedup ordering is fixed.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6-10`
  Do: Parse t as an integer and return false when it differs from the current time by more than a tolerance of 300 seconds.
  _Revised: p1 edit detail_

### Plan upgrade worker `webhook.workers.billing-worker`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0034** · should · score 2 · confidence 0.90 · effort xs · state-and-concurrency — Seat limit is updated with a read-then-write that can lose increments
  The worker selects seat_limit, adds the delta in JavaScript, and writes the result back in a separate statement with no transaction or row lock. Two events for the same organisation processed concurrently both read the old value and one increment is lost; reproduced with two concurrent +5 upgrades from 10 ending at 15. If the column is BIGINT or NUMERIC the driver returns it as a string and the addition concatenates instead, turning '10' + 3 into '103'.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-20`
  Do: Do the arithmetic in SQL: UPDATE organizations SET seat_limit = seat_limit + $2 ... WHERE id = $3, inside the same transaction as the dedup insert.
  _Revised: p1 change confidence, p1 edit detail_

- **f-0033** · should · score 2 · confidence 0.85 · effort xs · boundary-conditions — Seat count from metadata is not validated
  Number(metadata?.seats \|\| 5) accepts whatever string is in the metadata. In testing, 'abc' sent NaN to the UPDATE as the new seat_limit, '-20' lowered a limit of 10 to -10, and '2.5' produced 12.5. A numeric 0 is replaced by 5 because of the \|\| fallback.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4-4`, `webhook-billing-slice/src/workers/billing-worker.js:15-15`
  Do: Parse seats with Number.parseInt, require a positive integer within a sane maximum, and throw on anything else.
  _Revised: p1 edit detail_

- **f-0032** · should · score 2 · confidence 0.70 · effort m · correctness — Organisation is identified by the checkout session's customer_email
  The paying organisation is looked up with billing_email = customer_email. On a Checkout Session that field is null unless an email was supplied when the session was created; the address the customer typed is in customer_details.email. A null value matches no row, the worker throws, and the route's dedup flaw then discards the event. Where the field is set, the match is case-sensitive, billing_email is not shown to be unique so rows[0] may be the wrong organisation, and the upgrade follows whatever email was entered rather than the organisation that started checkout.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:2-2`, `webhook-billing-slice/src/workers/billing-worker.js:6-14`
  Do: Put the organisation id on the session as client_reference_id or metadata when creating checkout and look the organisation up by that id.
  _Revised: p1 change severity, p1 change score, p1 change confidence_

- **f-0035** · should · score 2 · confidence 0.70 · effort xs · correctness — Plan tier is taken from metadata unchecked and defaults to pro
  Any string in metadata.tier is written to plan_tier, and a session with no tier is silently treated as 'pro'. A Business purchase whose metadata is missing is recorded as Pro, and a typo creates a tier the rest of the system does not know.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3-3`, `webhook-billing-slice/src/workers/billing-worker.js:17-20`
  Do: Validate the tier against the list of known plans and throw when it is missing or unknown instead of defaulting.

### Legacy V1 modal `target.screens.legacy-v1-modal`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0018** · could · score 3 · confidence 0.80 · effort xs · maintainability — LegacyV1Modal is not imported anywhere and is unreadable if rendered
  No file in target-app imports the modal and the router does not reference it, so it is dead code. If it were rendered, its text is #ccc on #fff, roughly a 1.6:1 contrast ratio, and the container has no dialog role, focus handling or Escape key support.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-10`
  Do: Delete the file. If it must stay, use a readable text colour and proper dialog semantics.

### sql tagged-template helper `target.lib.safe-query`
`target-app/src/lib/safe-query.js`

- **f-0007** · note · score 4 · confidence 0.85 · effort xs · correctness — sql helper binds every value as a numbered parameter
  The tag appends $1..$n between the literal string parts and returns the values in the same order, so no interpolated value reaches the SQL text. Read as sound for the one caller in the tree. It has no support for nested fragments or array expansion, which no current caller needs.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: No change needed.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0022` (target.screens.survey) — The privacy threshold lives only in copy, with nothing tying it to the gate · retracted in pass 1 by the skeptic: Duplicate of f-0019: same evidence lines (survey.jsx:8-12, results.jsx:4) and f-0019 already recommends the shared minimum-responses constant.
- `f-0011` (target.screens.billing) — Invoice rows show a bare amount · retracted in pass 1 by the skeptic: Rests on 'if the amount is stored in minor units'; nothing in the tree says what inv.amount holds. Formatting wish, not a supported bug.
- `f-0027` (webhook.lib.webhook-crypto) — Header parsing is lenient about malformed input · retracted in pass 1 by the skeptic: Probe: v1 + trailing garbage verifies only when its first 64 hex chars already equal the correct MAC -> not forgeable; headers.get returns string\|null -> non-string throw unreachable; Stripe sends no spaces. No reachable failure.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Ran .ponder/tmp/probe/probe.mjs against the real webhook modules and the sql tag with a fake db. Held: route returns 500 then 200 duplicate with 0 upgrades applied (f-0028); 3-year-old timestamp verifies (f-0025); rotation header with matching v1 first -> false (f-0026); seats 'abc' -> NaN param, '-20' -> seat_limit -10 (f-0033); two concurrent +5 from 10 -> 15 (f-0034); sql tag emits $1,$2 with the DROP TABLE string in values, not text (f-0007 stays a note, no SQLi). Did not hold: f-0027 - v1 with trailing garbage verifies only when its first 64 hex chars are already the correct MAC, so nothing is forgeable; headers.get returns string\|null so the non-string throw is unreachable; Stripe sends no spaces -> retract. f-0011 rests on 'if amounts are minor units' with nothing in the tree saying what inv.amount holds -> retract. f-0022 restates f-0019's shared-constant recommendation with the same two evidence lines -> duplicate, retract. f-0032 is overclaimed as must: customer_email null/mismatch depends on session-creation code we cannot see. NOT DONE.
- **builder** (confidence 0.80) — Six fixes are one-liners a reviewer can verify by reading (f-0003, f-0008, f-0012, f-0015, f-0019, f-0001). The webhook fixes are not independent: f-0028 (transaction around dedup insert + upgrade), f-0034 (seat arithmetic in SQL) and f-0032 (lookup by org id) all touch the same two statements and should land as one change, with f-0028's recommendation spelling out the transaction shape because a pooled db.query cannot hold BEGIN/COMMIT. f-0029's 'only when paid' would break trials and 100%-off coupons (payment_status no_payment_required) and says nothing about setup-mode sessions, which also emit checkout.session.completed - recommendation needs both. f-0005 should say what happens under either db.one contract. f-0034 should carry the probe result that a string seat_limit concatenates ('10' + 3 -> '103'). f-0016 overstates: SurveyScreen renders blank inputs, so the link lets a viewer submit as a colleague, not read their answers. NOT DONE.
- **dreamer** (confidence 0.75) — The through-line: this codebase makes three promises to people outside the engineering team and breaks each one in a different file from where it is made. Respondents are promised anonymity in survey.jsx and lose it in results.jsx (gate at 1) and invitations.jsx (named scores). Buyers are promised the plan on the card they clicked in billing.jsx and get Business. Payers are promised an upgrade and the webhook can acknowledge their event without applying it. None of these is visible from inside a single file, which is why per-file review would miss them. New ground: the results gate also fails open - undefined < 1 is false, so a campaign object without a numeric completedCount unlocks results, and that survives the 1 -> 3 fix. And the price cards say '/ month' but the route handles only checkout.session.completed, so a cancelled or unpaid subscription never loses its tier or seats. Even at a threshold of 3, the invitations screen shows who completed and when, so an admin watching the aggregate move from n=3 to n=4 can back out the fourth person's score; that is a design conversation, not a bug fix, and I am leaving it in this paragraph rather than the list. NOT DONE.
- **empath** (confidence 0.80) — Ranked by who gets hurt: a respondent whose score is shown by name (f-0015, f-0019), a buyer charged $99 for a $29 click (f-0008), a customer who paid and was never upgraded (f-0028), another tenant's members pulled into a campaign (f-0003), a user staring at a spinner that never ends (f-0012). Those six are the must tier and every one is reproducible from the code alone. f-0032 does not belong with them: it fails only under conditions set in code outside this folder, so it is a should with its conditions stated. f-0009, f-0017 and f-0020 are all 'prop might be undefined' - these screens receive data from a parent that owns loading, unlike dashboard.jsx which fetches for itself, so they are defensive guards (lens score 3), not unguarded reachable crashes (score 2) -> could. Confidence on f-0026 and f-0034 should rise to match what the probe showed. NOT DONE.

Resolution: 2 add, 7 edit, 6 change, 3 delete (plus 35 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read all 12 files against the 34 open findings and ran probe2.mjs on the screen logic. Musts all reproduce from the code alone: results gate {completedCount:1} -> unlocked (f-0019); startUpgrade('pro') -> {plan:'business'} (f-0008); dashboard after reject -> skeleton, error branch unreachable (f-0012); invitations.jsx:21 prints the named score (f-0015); team-actions.js:12 has no tenant predicate while :5 does (f-0003); f-0028 reproduced in pass 1. Dead-code claim f-0018 holds: grep finds LegacyV1Modal only at its own definition; contrast computes to 1.61. f-0001 holds: screens/ has six files, none named legacy-export.jsx. Pass 1's three retractions stay retracted - nothing on re-read revives them. One inconsistency: pass 1 demoted f-0009/f-0017/f-0020 because they need a misbehaving parent, yet f-0010 and f-0023 still lean on 'if the parent does not...' wording. They survive only on the narrower claim that the component exposes no prop or state through which pending or failure could be shown at all - reword, do not delete. f-0036 is the same hypothetical-input class, but it fails open on a privacy control rather than crashing, so its should stands. Nothing to retract. DONE once the two rewordings land.
- **builder** (confidence 0.80) — f-0010 and f-0023 need their detail rebuilt on what is visible in the component: BillingScreen takes {invoices, onCheckout} and SurveyScreen takes {companyName, questions, onSubmit}, so neither has any way to render in-flight or failed state whatever the parent does. f-0030 needs one more instruction that only becomes relevant once f-0028 is fixed: today a permanently unprocessable event (organisation not found) is swallowed by the dedup flaw; after the fix it returns 500 on every Stripe retry for days. The recommendation should tell the implementer to separate permanent failures (record and alert, return 200) from transient ones (500). Suggested landing order is unchanged: the five one-line musts first, then the webhook transaction change carrying f-0028 + f-0034 + f-0032 + f-0030 together, then signature hardening f-0025/f-0026. Every other recommendation names a concrete edit. DONE after these three edits.
- **dreamer** (confidence 0.70) — Looked for ground outside the pass-1 frame: the unseen checkout-creation layer between billing.jsx ({plan, sourceTier}) and the worker (metadata.tier, metadata.seats), response headers, the public /survey/:hash route, and tier ordering in the worker. Each either needs code outside this folder to state as a defect or is already carried by f-0008, f-0035 or f-0016. The one interaction worth writing down - fixing the dedup ordering turns unknown-organisation events into endless retries - belongs on an existing finding as a recommendation, which the Builder is doing. I have no add I would defend as new ground. DONE.
- **empath** (confidence 0.80) — Re-ranked the 34 against who is affected. The six musts are the six cases where a person outside engineering is misled or harmed on the ordinary path, and none of the shoulds reaches that bar: f-0026 only bites during a secret roll and Stripe's retries outlast the window, f-0029 needs delayed payment methods enabled, f-0032 needs session-creation behaviour we cannot see, f-0036 needs a malformed campaign object. Considered lowering f-0016 to could because showing links to an admin may be the intended distribution path; kept it at should because the link is still listed after completion, when it has no distribution purpose. The pass-1 demotions to could read correctly next to each other. No grade changes. DONE.

Resolution: 3 edit.

### Pass 3

- **skeptic** (confidence 0.90) — Printed all 34 open findings beside the source lines their evidence cites (81 anchors across 12 files): zero unresolved anchors, and each anchor shows the construct the finding names - e.g. f-0003 -> team-actions.js:5 has tenant_id, :12 does not; f-0019 -> results.jsx:4 '< 1' against survey.jsx:10 'at least 3'; f-0012 -> dashboard.jsx:15-17 catch without setIsLoading; f-0026 -> webhook-crypto.js:5 Object.fromEntries; f-0028 -> stripe-webhook.js:12-19 insert before :23 upgrade. The two reworded findings (f-0010, f-0023) now claim only what billing.jsx:3 and survey.jsx:3 show in their prop lists. The three retractions stay dead: nothing re-read supports reviving f-0011, f-0022 or f-0027. f-0007 remains a note - safe-query.js:5-6 emits a placeholder for every value, so there is no injection finding to make. Nothing unsupported, duplicated or wrong remains. DONE.
- **builder** (confidence 0.85) — Read each recommendation as the person who has to implement it. All 33 actionable ones name a specific edit at a specific place; the three that span files say so (f-0019 names the gate, the copy and the API; f-0028 names the transaction shape and a regression test; f-0032 names where the organisation id must be attached). The plan order stands: one-line musts f-0008, f-0012, f-0019, f-0015, f-0003; then the webhook transaction change carrying f-0028 with f-0034, f-0032, f-0030; then f-0036, f-0025, f-0026, f-0029, f-0033, f-0035; then the UI and action shoulds; coulds last. No recommendation needs rewriting. DONE.
- **dreamer** (confidence 0.75) — Tried three frames not used before: reading each file as its caller (what does team-actions assume of db.one, what does the route assume of req), reading the two apps as one system (billing.jsx -> unseen checkout creation -> worker metadata), and reading for what is absent (tests, auth on routes, schema). Each either lands on an existing finding (f-0005, f-0031, f-0035) or on code that is not in this folder, where anything I wrote would be a guess rather than a finding. The summary I would give in one paragraph is unchanged from pass 1: the serious defects are promises made in one file and broken in another - anonymity, the plan you clicked, the upgrade you paid for - and the fix plan should start there. No new ground. DONE.
- **empath** (confidence 0.85) — Checked the ranking once more from three seats. A survey respondent: f-0015 and f-0019 are must, f-0036 and f-0016 should - right order, the first two happen on the ordinary path. A buyer: f-0008 must, f-0028 must, f-0029/f-0032/f-0035 should - right, the musts need no special conditions. An operator: f-0012 must, f-0030 and f-0026 should - right. The nine coulds are all guards, dead code or open questions, and none of them hurts anyone on the ordinary path. Six musts all sit at confidence 0.85 or above. No grade changes. DONE.

Resolution: no deltas.

## Ledger

56 deltas across 3 passes: 37 add, 10 edit, 6 change, 3 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 37 add, 7 edit, 6 change, 3 delete | builder, dreamer, empath, skeptic |
| 2 | 3 edit | builder |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
