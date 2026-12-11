# Ponder — target-app and webhook-billing-slice bug audit

`bug-audit` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:20:46.697Z

| | |
|---|---|
| Subject | target-app and webhook-billing-slice bug audit |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 31 total · 30 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.10 | 0.00 | 0.02 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.07 | 0.00 | 0.04 | 0 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Pass 1 will find the worst bugs at cross-file seams (webhook dedupe before processing, survey privacy promise vs results/invitations, billing tier ignored) and will over-file hardening nits that deliberation trims. |
| 2 | 0.12 | 0.10 | 0.02 | A line-by-line re-read from the caller's side (what each function is handed, not what it does) turns up one or two missed defects in the webhook slice and a couple of evidence or wording fixes; no must is retracted. |
| 3 | 0.03 | 0.07 | 0.04 | Checking each recommendation as a patch (would it close the bug, would it introduce one) finds at most one recommendation that is subtly wrong; no adds, no deletes, no re-ranks. |
| 4 | 0.00 | 0.00 | 0.00 | A line-coverage read (every source line either cited by a live finding or explicitly benign) finds nothing uncited that is a defect; zero deltas. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### attachMembersToCampaign action `app.actions.team`
`target-app/src/actions/team-actions.js`

- **f-0002** · must · score 1 · confidence 0.85 · effort s · correctness — Member lookup is not tenant-scoped, so members of other tenants can be attached to a campaign
  The campaign query checks tenant_id against currentUser.tenantId, but the per-member query is `SELECT id, email FROM members WHERE id = ${memberId}` with no tenant filter. A caller who passes member ids belonging to another tenant gets them inserted into their own campaign_members, which is a cross-tenant data-integrity and isolation break (those people then receive or appear in another company's campaign).
  Evidence: `target-app/src/actions/team-actions.js:5-5`, `target-app/src/actions/team-actions.js:12-16`
  Do: Add `AND tenant_id = ${currentUser.tenantId}` to the members lookup (or join members to the campaign's tenant in the INSERT ... SELECT) and reject the request when any requested id does not belong to the tenant. Add a test that attaching a foreign-tenant member id inserts nothing.

- **f-0003** · should · score 2 · confidence 0.80 · effort s · error-handling — Attach loop is not transactional and reports ok:true when members were skipped
  Members are looked up and inserted one at a time with no transaction. If any query throws midway, earlier inserts stay committed and the caller sees an error for a half-applied change. Member ids that are not found are silently skipped and the function still returns { ok: true }, so the caller cannot tell that nothing (or only part) was attached. If db.one instead rejects when no row matches (the pg-promise convention), the null checks on lines 7 and 13 are dead code and one unknown id aborts the loop with the earlier members already attached.
  Evidence: `target-app/src/actions/team-actions.js:11-19`
  Do: Run the whole attach in one transaction and return the attached and skipped ids (or throw when any id is unknown) instead of an unconditional { ok: true }.
  _Revised: p1 edit detail_

- **f-0004** · should · score 2 · confidence 0.70 · effort xs · state-and-concurrency — Insert into campaign_members has no duplicate guard
  Each member is inserted with a plain INSERT. Attaching someone who is already on the campaign, or passing the same id twice in memberIds, either creates a duplicate row or, if a unique constraint exists, throws in the middle of the loop and leaves the earlier inserts committed.
  Evidence: `target-app/src/actions/team-actions.js:14-16`
  Do: Make the insert idempotent with ON CONFLICT (campaign_id, member_id) DO NOTHING, backed by a unique constraint on that pair, and de-duplicate memberIds before the loop.

- **f-0005** · could · score 3 · confidence 0.75 · effort s · boundary-conditions — memberIds is not validated and is processed with one sequential query pair per id
  memberIds is iterated without checking that it is an array, and a string argument is iterated character by character. There is no upper bound, and each id costs two sequential round trips, so a large list holds a connection for a long time.
  Evidence: `target-app/src/actions/team-actions.js:3-3`, `target-app/src/actions/team-actions.js:11-17`
  Do: Validate that memberIds is a non-empty array of ids with a sane maximum length, then replace the loop with a single INSERT ... SELECT ... WHERE id = ANY(...) scoped to the tenant.

### Billing screen `app.screens.billing`
`target-app/src/screens/billing.jsx`

- **f-0008** · must · score 1 · confidence 0.95 · effort xs · correctness — Both upgrade buttons start a Business checkout; the selected tier is ignored
  startUpgrade(selectedTier) always calls onCheckout({ plan: 'business', sourceTier: selectedTier }). Clicking 'Upgrade to Pro' on the $29 card therefore requests the $99 Business plan, and the chosen tier is only passed along as sourceTier.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-14`, `target-app/src/screens/billing.jsx:19-19`
  Do: Send the clicked tier: onCheckout({ plan: selectedTier }). Add a test that clicking 'Upgrade to Pro' calls onCheckout with plan 'pro' and 'Upgrade to Business' with plan 'business'.

- **f-0009** · should · score 2 · confidence 0.70 · effort s · error-handling — Checkout buttons have no in-flight guard and a rejected onCheckout is unhandled
  The click handlers return the onCheckout promise to React, which ignores it. A failed checkout start becomes an unhandled promise rejection with no message to the user, and because the buttons are never disabled a double click starts two checkout sessions.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14-19`
  Do: Track a pending state, disable both buttons while a checkout is starting, await onCheckout in a try/catch, and render an error message with a retry on failure.

- **f-0010** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Invoice list crashes when invoices is missing and prints raw amounts
  invoices.length is read without a default, so the screen throws while invoices is still undefined or null. Each row renders inv.amount as-is, with no currency or minor-unit formatting, so a Stripe amount of 2900 would display as 2900.
  Evidence: `target-app/src/screens/billing.jsx:25-28`
  Do: Default the prop (invoices = []) and format amounts with Intl.NumberFormat using the invoice currency and the correct minor-unit divisor.

### Dashboard screen `app.screens.dashboard`
`target-app/src/screens/dashboard.jsx`

- **f-0011** · must · score 1 · confidence 0.97 · effort xs · error-handling — Failed summary load leaves the dashboard stuck on the loading skeleton forever
  The catch handler sets error but never sets isLoading to false. Because the isLoading check renders before the error check, a rejected fetchSummary shows 'Loading workspace...' indefinitely and the error banner can never appear.
  Evidence: `target-app/src/screens/dashboard.jsx:15-17`, `target-app/src/screens/dashboard.jsx:20-26`
  Do: Clear loading on both paths, for example .finally(() => setIsLoading(false)), and give the error banner a retry action. Add a test that a rejected fetchSummary renders the error banner.

- **f-0012** · should · score 2 · confidence 0.80 · effort m · correctness — Setup wizard discards its inputs, jumps to an undefined step, and reappears on every mount
  currentStep always starts at 'welcome', so every visit shows the wizard regardless of what the loaded summary says. The two inputs are uncontrolled with no name or state, so whatever is typed is thrown away. 'Next' sets the step to 'configure', which no branch handles, so the code falls through to the overview. One of the fields asks end users for an 'Internal schema version'.
  Evidence: `target-app/src/screens/dashboard.jsx:7-7`, `target-app/src/screens/dashboard.jsx:28-37`
  Do: Decide whether the wizard is real. If it is, hold the inputs in state, persist them through the api before advancing, derive the starting step from the summary, and remove the internal schema version field. If it is not, delete the wizard branch and the currentStep state.

- **f-0013** · could · score 3 · confidence 0.70 · effort xs · state-and-concurrency — Summary fetch effect has no cancellation and does not reset state when api changes
  The effect never returns a cleanup, so a response that arrives after unmount or after the api prop changes still calls setSummary, and an older response can overwrite a newer one. When the effect re-runs it does not set isLoading back to true or clear a previous error.
  Evidence: `target-app/src/screens/dashboard.jsx:9-18`
  Do: Use a cancelled flag (or AbortController) in the effect cleanup, and reset isLoading and error at the start of each run.

### Invitations screen `app.screens.invitations`
`target-app/src/screens/invitations.jsx`

- **f-0014** · must · score 1 · confidence 0.90 · effort s · correctness — Invitations table shows each named participant's individual score, breaking the survey's privacy promise
  The table has an 'Individual Score' column that renders `${p.individualScore}%` next to each participant's name once they complete. The survey screen tells respondents that nobody at the company sees what they answered and that leadership only sees one combined reading. This screen shows exactly the per-person result that promise rules out.
  Evidence: `target-app/src/screens/invitations.jsx:12-12`, `target-app/src/screens/invitations.jsx:21-21`, `target-app/src/screens/survey.jsx:8-12`
  Do: Remove the Individual Score column and stop sending individualScore to this screen at all, so the per-person value never reaches the client. Keep only completion status.

- **f-0015** · should · score 2 · confidence 0.60 · effort s · correctness — Every participant's survey magic link is listed in plain text
  The table prints /survey/{p.surveyHash} for every participant. The hash is the only credential on the /survey/:hash route, so anyone who can view this screen can open another person's survey and submit or resubmit answers as them, including people who have already completed.
  Evidence: `target-app/src/screens/invitations.jsx:13-13`, `target-app/src/screens/invitations.jsx:22-22`, `target-app/src/router.js:3-3`
  Do: Do not render the raw link. Deliver links to participants by email, offer a 'resend invite' action here instead, and invalidate the hash once the survey is completed.

- **f-0016** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — Table has no guard for missing participants or missing score
  participants.map throws when the prop is undefined, an empty list renders a header-only table with no explanation, and a completed participant without an individualScore renders 'undefined%'.
  Evidence: `target-app/src/screens/invitations.jsx:17-21`
  Do: Default participants to an empty array and render an empty state when there are none. The score cell disappears with the privacy fix.

### Results screen `app.screens.results`
`target-app/src/screens/results.jsx`

- **f-0018** · must · score 1 · confidence 0.90 · effort s · correctness — Results unlock after one completion, although respondents are promised a minimum of three
  The gate is `campaign.completedCount < 1` and the empty-state copy says results unlock 'as soon as one person completes a checkup'. The survey screen promises that leadership only sees a combined reading once at least 3 teammates have completed. With one or two completions the 'Combined Reading' and overall score are effectively one identifiable person's answers, and the PDF export link is available at the same point.
  Evidence: `target-app/src/screens/results.jsx:4-9`, `target-app/src/screens/results.jsx:14-18`, `target-app/src/screens/survey.jsx:9-11`
  Do: Gate on a shared MIN_RESPONDENTS = 3 constant, change the empty-state copy to match, and render the number in the survey privacy paragraph (survey.jsx line 10) from the same constant so the promise and the gate cannot drift apart. Enforce the same threshold on the server for both the aggregate endpoint and /api/campaigns/:id/pdf-export so the client is not the only guard.
  _Revised: p1 edit recommendation_

- **f-0019** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Results screen dereferences aggregate without a guard
  aggregate.overall is read unconditionally, so the screen throws when aggregate has not loaded or is null. A campaign whose completedCount is undefined also passes the gate, because undefined < 1 is false, and the heading then reads 'Combined Reading ( answered)' with the results shown.
  Evidence: `target-app/src/screens/results.jsx:4-4`, `target-app/src/screens/results.jsx:14-15`
  Do: Treat a missing aggregate or a non-numeric completedCount as not-ready and render the locked or loading state instead of the results.
  _Revised: p1 change severity, p1 change confidence, p1 change score, p2 edit detail_

### Stripe webhook route `webhook.routes.stripe`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0025** · must · score 1 · confidence 0.95 · effort m · state-and-concurrency — Event is marked as processed before it is handled, so a failed upgrade is dropped for good
  The handler inserts the event id into stripe_webhook_events first and only then runs applyPlanUpgrade. If the upgrade throws, the handler returns 500 but leaves the row in place. Stripe retries, the insert hits ON CONFLICT DO NOTHING, rowCount is 0, and the handler answers 200 duplicate without doing the work. The customer has paid and the plan is never applied. A concurrent second delivery that arrives while the first is still running is acknowledged the same way.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
  Do: Run the dedupe insert and applyPlanUpgrade in one database transaction so a failure rolls the event row back and Stripe's retry is processed. Alternatively store a status column (received, processed, failed) and only short-circuit on processed. Ship this together with the atomic seat update in billing-worker.js, because once retries are processed again the additive seat change must apply exactly once. Add a test in which the first delivery throws and the second delivery applies the upgrade.
  _Revised: p1 edit recommendation_

- **f-0027** · should · score 2 · confidence 0.75 · effort xs · error-handling — Failures are not logged, the raw error message is returned, and JSON.parse sits outside the try block
  The catch block returns err.message in the response body and logs nothing, so a failed upgrade leaves no server-side trace while internal error text goes back to the caller. JSON.parse(rawBody) on line 11 and the read of event.id and event.type on line 14 happen before the try block opens, so a correctly signed body that is not JSON, or is the JSON literal null, throws out of the handler as an unhandled exception. The event shape is never validated: an event without an id is written to the dedupe table under an empty key.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11-15`, `webhook-billing-slice/src/routes/stripe-webhook.js:26-28`
  Do: Move parsing inside the try and return 400 for an unparseable or shapeless body, log the error with the event id and type, and return a generic 500 body.
  _Revised: p2 edit detail, p2 edit evidence_

- **f-0026** · should · score 2 · confidence 0.60 · effort s · correctness — Upgrade is applied on checkout.session.completed without checking that payment succeeded
  The handler upgrades on every checkout.session.completed event. For delayed payment methods Stripe sends that event with payment_status 'unpaid' and reports the outcome later through checkout.session.async_payment_succeeded or async_payment_failed, so an organisation can be upgraded for a payment that never clears.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-24`
  Do: Apply the upgrade only when session.payment_status is 'paid' (or 'no_payment_required'), and also handle checkout.session.async_payment_succeeded.

### applyPlanUpgrade worker `webhook.workers.billing`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0028** · must · score 1 · confidence 0.70 · effort m · correctness — Organisation is resolved by customer_email, which can be null, mistyped, or shared
  The worker finds the organisation with billing_email = customer_email. On a Checkout Session, customer_email is null unless it was prefilled when the session was created; the address the customer typed is in customer_details.email. The address is chosen by the payer and matched exactly, so a different address or different casing raises 'Organization not found' and the paid upgrade is lost, while typing another organisation's billing address upgrades that organisation. If two organisations share a billing email, rows[0] picks one arbitrarily.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:2-2`, `webhook-billing-slice/src/workers/billing-worker.js:6-14`
  Do: Set client_reference_id (or metadata.org_id) to the organisation id when creating the Checkout Session and look the organisation up by that id. Fail loudly when it is missing rather than falling back to email.

- **f-0029** · should · score 2 · confidence 0.85 · effort s · state-and-concurrency — Seat limit is updated with a non-atomic read-modify-write and is not idempotent
  The worker reads seat_limit, adds the delta in JavaScript, and writes back an absolute value. Two events for the same organisation processed concurrently both read the old value and one increment is lost. Because the change is additive, any redelivery that does reach the worker adds the seats a second time.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-20`
  Do: Do the arithmetic in SQL (SET seat_limit = seat_limit + $2 ... RETURNING) or SELECT ... FOR UPDATE inside the same transaction as the webhook dedupe insert, so each event applies exactly once.

- **f-0030** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Seat count from metadata is not validated and silently defaults to 5
  seatDelta is Number(metadata?.seats \|\| 5). Stripe metadata values are strings, so 'abc' becomes NaN and the UPDATE fails or stores NaN, '-3' reduces the seat limit, and '2.5' produces a fractional limit. A missing value grants 5 seats without anyone asking for them. If the driver returns seat_limit as a string, org.seat_limit + seatDelta concatenates ('10' + 5 is '105').
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4-4`, `webhook-billing-slice/src/workers/billing-worker.js:15-15`
  Do: Convert seats with Number() and require Number.isInteger(n) and n > 0 within a sane maximum, and throw on anything else instead of defaulting (Number.parseInt is too lenient here: it reads '2.5' as 2 and '10abc' as 10). Coerce seat_limit with Number() before adding, or do the addition in SQL.
  _Revised: p3 edit recommendation_

- **f-0031** · should · score 2 · confidence 0.70 · effort xs · correctness — Plan tier from metadata is not validated and silently defaults to pro
  targetTier is metadata?.tier \|\| 'pro' and is written to plan_tier unchanged on every completed checkout. Any string in metadata becomes the organisation's plan, and a session with no tier metadata is recorded as pro whatever was actually bought, so a Business organisation that buys extra seats through a session without tier metadata is silently rewritten to pro. The billing screen sends the choice under the key plan, not tier, so unless the unseen checkout-creation code renames it, a Business purchase would be stored as pro.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3-3`, `webhook-billing-slice/src/workers/billing-worker.js:17-19`, `target-app/src/screens/billing.jsx:5-5`
  Do: Validate the tier against an allowlist of known plans and throw when it is missing or unknown. Better, derive the tier from the purchased Stripe price id rather than from free-form metadata.
  _Revised: p1 edit detail_

### Route table `app.router`
`target-app/src/router.js`

- **f-0001** · should · score 1 · confidence 0.90 · effort xs · correctness — Route /settings/legacy-export points at a component file that does not exist
  The route table maps /settings/legacy-export to src/screens/legacy-export.jsx, but no such file exists in target-app/src/screens (the other five component paths all resolve). Whatever loads components from this table will fail for that route: a lazy import rejects at navigation time, and a build-time resolver fails the build.
  Evidence: `target-app/src/router.js:7-7`
  Do: Either delete the /settings/legacy-export entry or add the missing legacy-export.jsx screen. Add a test that asserts every routes[].component path exists on disk so a dangling entry fails CI.

### Stripe signature verification `webhook.lib.crypto`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0022** · should · score 2 · confidence 0.85 · effort xs · correctness — Signature check ignores the timestamp, so a captured webhook can be replayed indefinitely
  The t value is only used as HMAC input. It is never compared with the current time, so a validly signed payload stays acceptable forever. A probe with a timestamp from 2001 verified as true. Stripe's scheme expects a tolerance window (5 minutes by default) for this reason. Today the route's event-id dedupe table turns a replay of an already-seen event into a no-op, so the exposure is limited to events the endpoint never recorded and to any future caller of this helper that has no dedupe.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6-10`
  Do: Parse t as an integer and reject when it is not a number or when \|now - t\| exceeds a tolerance (300 seconds), with the tolerance as a parameter so tests can control it.
  _Revised: p1 edit detail_

- **f-0023** · should · score 2 · confidence 0.85 · effort s · correctness — Only the last v1 signature in the header is checked, so valid webhooks fail during secret rotation
  The header is turned into an object with Object.fromEntries, which keeps only the last value for a repeated key. Stripe sends several v1 entries while an endpoint secret is being rolled. A probe with two v1 values returned false when the matching signature came first and true when it came last, so legitimate events can be rejected with 401.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:12-14`
  Do: Collect every v1 value into an array and accept when any of them matches the expected digest. Keep the length check for each candidate before calling timingSafeEqual, because it throws when the two buffers differ in length.
  _Revised: p3 edit recommendation_

- **f-0024** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — Header parsing is lenient about malformed input
  Buffer.from(parts.v1, 'hex') stops at the first non-hex character, so a correct signature followed by junk still verifies (confirmed by probe). A header with a space after the comma fails because the key becomes ' v1', and a non-string header throws on .split instead of returning false. None of these is a bypass, since a valid signature is still required.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:4-5`, `webhook-billing-slice/src/lib/webhook-crypto.js:11-13`
  Do: Return false unless header is a string, trim keys and values, and require each v1 to match /^[0-9a-f]{64}$/i before decoding.

### sql tagged-template helper `app.lib.safe-query`
`target-app/src/lib/safe-query.js`

- **f-0007** · could · score 3 · confidence 0.90 · effort xs · boundary-conditions — sql helper silently accepts non-tag calls and nested fragments
  Nothing checks that sql was invoked as a template tag. Calling it as a plain function with a concatenated string, sql('... id = ' + id), returns that string as text with an empty values array, so an injectable query passes through a helper named safe-query. Nesting one sql fragment inside another binds the inner object as a parameter value instead of composing it. Both behaviours were confirmed by running a copy of the function.
  Evidence: `target-app/src/lib/safe-query.js:1-9`
  Do: Throw unless the first argument is an array with a .raw property, and either support nested fragments by splicing and renumbering placeholders or throw when a value is itself a sql fragment.

- **f-0006** · note · score 4 · confidence 0.95 · effort xs · correctness — sql tag binds every interpolated value as a positional parameter (no injection found)
  Checked for SQL injection and found none: each interpolation becomes $1..$n in text and the raw value goes to the values array. A probe with the value `1; DROP TABLE x` produced text `... id = $1 AND t = $2` and values ["1; DROP TABLE x", 2]. Recorded so the file counts as reviewed; no change needed for this point.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: No change. Keep all queries going through the tag.

### Legacy V1 modal (unrouted) `app.screens.legacy-v1-modal`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0017** · could · score 2 · confidence 0.80 · effort xs · maintainability — LegacyV1Modal is dead code: nothing imports it and no route references it
  A search of both source trees finds no import of legacy-v1-modal.jsx and no router entry for it, so the component cannot be opened. It also renders #ccc text on a #fff background with no dialog role or focus handling, so it would be close to unreadable if it were ever wired up.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-10`, `target-app/src/router.js:1-8`
  Do: Delete the file. If the legacy settings are still needed, wire it in deliberately and fix the contrast and dialog semantics at that point.

### Survey screen `app.screens.survey`
`target-app/src/screens/survey.jsx`

- **f-0021** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Survey form has no guards for missing props
  questions.map throws when questions is undefined. A missing companyName leaves a blank in the heading and in the privacy paragraph ('nobody at  sees what you answered'). onSubmit is passed straight to the form, so a handler that forgets preventDefault causes a full-page GET that puts the answers in the URL.
  Evidence: `target-app/src/screens/survey.jsx:3-3`, `target-app/src/screens/survey.jsx:7-7`, `target-app/src/screens/survey.jsx:14-15`
  Do: Default questions to an empty array, handle a missing companyName, and wrap submission in a local handler that calls preventDefault and passes parsed answers to onSubmit.
  _Revised: p2 edit detail_

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0020` (app.screens.survey) — Privacy promise hard-codes a threshold that no code enforces · retracted in pass 1 by the skeptic: Same root cause as f-0018 counted from the other file: survey.jsx:10 is the spec (3 respondents), results.jsx:4 is the defect. The one distinct action (render the number from the shared constant) moves into f-0018's recommendation.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.80) — Mechanical check first: all 31 findings' path:line anchors resolve and sit inside file length (0 problems); three unit+dimension pairs share two findings each (invitations f-0014/f-0015, crypto f-0022/f-0023, worker f-0028/f-0031) and on reading each pair names a different defect, so none is a duplicate. Runtime probes back f-0007, f-0022, f-0023, f-0024 directly. f-0006 is a deliberate non-finding: safe-query.js:6 emits $n and line 9 returns values -> SQLi false, kept only as a note. One kill: f-0020 says the survey promise is not backed by a constant, which is the root cause of f-0018 counted a second time from the other file; the survey copy is the spec, not the defect -> retract and let f-0018 carry the copy change. f-0028 leans on unseen checkout-creation code (a prefilled customer_email would make the lookup mostly work) but its detail already says so and 0.7 is honest. f-0019 and the other missing-prop findings are true of the code and unproven as reachable; that is a ranking question for the Empath, not a deletion. NOT DONE.
- **builder** (confidence 0.80) — Every finding names a file, a line and a change someone could make tomorrow; four needed sharpening. f-0018 must absorb the survey.jsx:10 copy change now that f-0020 is retracted. f-0003 should state that if db.one rejects on zero rows (pg-promise convention) the null checks on lines 7 and 13 are dead and an unknown id aborts mid-loop. f-0031 was missing its worst concrete outcome: a business organisation buying seats with no tier metadata is rewritten to pro. f-0022 should say the dedupe table is the current mitigation. f-0025 needs a sequencing note: making retries work exposes the additive seat update, so the dedupe fix and the atomic seat update ship together. Fix order for the webhook slice is route transaction -> worker atomic update -> org lookup by id -> validation. NOT DONE.
- **dreamer** (confidence 0.70) — Ran two corpus queries instead of re-reading findings. Import graph: 10 import lines, router.js:7 names src/screens/legacy-export.jsx which is absent, and legacy-v1-modal.jsx has zero importers and no route -> both already held by f-0001 and f-0017. Dimension sweep: resource-lifecycle has no finding; the only lifecycle-bearing code is the dashboard effect (f-0013), db handles are injected, no timers or listeners exist -> nothing to add, absence is real. The through-line no single finding carries: this codebase is locally tidy and wrong at its seams. survey.jsx:10 promises 3, results.jsx:4 enforces 1, invitations.jsx:21 prints per-person scores; billing.jsx:5 sends plan 'business' whatever was clicked while billing-worker.js:3 reads metadata.tier and defaults to 'pro'; stripe-webhook.js:13 records the event before billing-worker can fail. Every must sits on a boundary between two files that each look fine alone. Considered and did not add: missing downgrade/refund event handling (not in this slice), completion-status differencing against the aggregate (product design, not a bug-fix item), survey double-submit (caller-owned, no evidence). NOT DONE: seams found in pass 1 need a second independent read before I trust that there are no more.
- **empath** (confidence 0.75) — Ranked from the files, by who is hurt. Top of the plan: f-0025 (customer paid, plan silently never applied, and f-0027 means nobody is told), f-0008 (clicked $29, sent to $99), f-0014 and f-0018 (respondents answered candidly on a promise the product breaks), f-0002 (another tenant's people pulled into a campaign), f-0011 (any API blip strands every user on a spinner), f-0028 (payment credited to nobody or to the wrong organisation). Those seven musts stand at confidence 0.7-0.97. One re-rank: f-0019 is a crash that needs a caller to pass a campaign without its aggregate, and no caller is in the slice -> could at 0.6, alongside the other unguarded-prop findings it resembles. f-0001 stays should: a dead route in a legacy settings corner, no data harm. f-0022 stays should but the route's event-id dedupe blunts replay today, which the detail must say. NOT DONE until the trimmed set is re-read.

Resolution: 5 edit, 1 change, 1 delete (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-ran the anchor check on the 30 live findings: 0 unresolved paths, 0 out-of-range lines, 0 references to retracted ids. Then tested claims sentence by sentence. Held under execution: f-0025 (first delivery 500, retry 200 duplicate, org unchanged), f-0029 (two concurrent +10 from 5 gives 15, reapplying gives a second +10), f-0026 (unpaid session returns 200 and upgrades), f-0028 (null email and A@X.co both 500 'Organization not found'; shared email updates only the first row), f-0030/f-0031 (seats 'abc' gives NaN, string seat_limit gives '105', null metadata turns a business org into pro with +5 seats), f-0002/f-0004/f-0003 (foreign-tenant m9 inserted, m1 inserted twice, unknown id skipped with ok:true). Three sentences are false and must be corrected, though the findings they sit in survive: f-0027 says event.data.object is outside the try, but stripe-webhook.js:23 is inside the try opened on line 21 (probe: 500, not a throw) -> only JSON.parse on line 11 and the event.id / event.type read on line 14 are unguarded; f-0019 says 'undefined answered' and f-0021 says 'undefined Team Checkup', but JSX renders undefined as nothing, so the real output is '( answered)' and a blank company name. No finding is unsupported or duplicated, so no delete. NOT DONE until those three are fixed.
- **builder** (confidence 0.85) — Three edits, all correcting text someone would otherwise act on wrongly. f-0027: rewrite the detail so it says line 11 (JSON.parse) and line 14 (event.id / event.type) are outside the try while line 23 is inside it, add that a signed body of null or without an id reaches the insert unvalidated, and move the evidence anchor from line 23 to lines 11-15. f-0019 and f-0021: replace the 'undefined ...' renderings with what JSX actually prints. Recommendations are unchanged and remain doable as written. Checked that f-0018's recommendation now carries the survey.jsx change from retracted f-0020 and that no live finding points at f-0020. DONE after these land.
- **dreamer** (confidence 0.75) — Changed method instead of re-reading: ran copies of the three webhook files and team-actions.js against fake databases, feeding each function what a caller would hand it. Inputs tried: failed UPDATE then Stripe retry, concurrent events, payment_status unpaid, null and mis-cased customer_email, two organisations sharing an email, seats 'abc' / '-500' / missing, metadata null, signed non-JSON and shapeless bodies, foreign-tenant / duplicate / unknown / string / undefined memberIds. Every behaviour that surfaced maps onto an existing finding (f-0002..f-0005, f-0025..f-0031); the one new observation, an event without an id being recorded under an undefined key, is a sub-case of the unvalidated-shape finding f-0027, not new ground. Also weighed a missing root or catch-all route in router.js and hard-coded prices in billing.jsx: both depend on code outside the slice and neither is a defect I can evidence. No add this pass. The seam through-line from pass 1 stands and the probes sharpen it: the webhook slice fails silently in exactly the cases where money has already moved. DONE on new ground, pending one more quiet confirmation.
- **empath** (confidence 0.80) — Opened the evidence for all seven musts again and matched each to probe output or a direct line read: f-0025, f-0008, f-0011, f-0014, f-0018, f-0002 are certain as written; f-0028 is certain in mechanism and still depends on how the unseen checkout-creation code sets customer_email, so 0.7 stays. Considered raising f-0026 now that the probe shows an unpaid session upgrading, but the open question was never the code path, it is whether delayed payment methods are enabled on the account, and the probe does not answer that -> 0.6 stays, should stays. Considered lowering f-0030 because metadata is written by the product's own server rather than the payer; the silent +5 seats on missing metadata is still a real mis-grant on every session without seats -> should stays. Order for Monday is unchanged from pass 1. No change this pass. DONE.

Resolution: 3 edit.

### Pass 3

- **skeptic** (confidence 0.85) — Anchor check on 30 live findings after pass 2's edits: 0 problems, including the moved f-0027 anchor (lines 11-15 and 26-28 exist and show what the detail says). Re-read the three sentences corrected last pass against the code and the probe output; they now match. Then attacked recommendations rather than findings. Two fail as written: f-0030 says to parse seats with Number.parseInt and throw on anything else, but parseInt('2.5') is 2 and parseInt('10abc') is 10, so the fix would silently accept the inputs the finding complains about; f-0023 says to accept when any v1 matches using timingSafeEqual, and a literal any-match throws ERR_CRYPTO_TIMING_SAFE_EQUAL_LENGTH on a short v1, turning a bad header into an exception instead of false. A sketch with strict parsing and a per-value length guard passes all seven signature probes. Both are wording faults in sound findings, so they are edits, not deletes. Nothing is unsupported or duplicated. DONE once those two are fixed.
- **builder** (confidence 0.85) — Walked every recommendation as if writing the patch. Twenty-seven are directly doable and close their bug; the signature trio (f-0022, f-0023, f-0024) was sketched together and passes the pass-1 probes: fresh valid true, both rotation orders true, 2001 timestamp rejected, trailing junk rejected, short v1 and array header return false without throwing. Two recommendations need rewording so the patch they describe is the right one: f-0030 should say convert with Number() and require Number.isInteger and a positive value, and f-0023 should keep a length check on each v1 before timingSafeEqual. Suggested order stays: webhook route transaction with the atomic seat update, organisation lookup by id, billing tier click, dashboard loading flag, the two privacy fixes, tenant scope on members, then the shoulds. DONE after these two edits.
- **dreamer** (confidence 0.80) — Looked for ground the first two passes could not see by treating the 29 recommendations as one combined patch and asking what the system does afterwards. One interaction surfaced: once the dedupe row rolls back on failure (f-0025) and the worker throws on bad metadata or an unknown organisation (f-0028, f-0030, f-0031), a permanently invalid event is retried by Stripe until it gives up; that is the intended visible failure, and f-0027's logging recommendation is what makes it visible, so the plan already carries it and a separate finding would be the same instruction twice. Re-ran the lens dimension sweep on the live set: correctness 11, boundary-conditions 9, error-handling 4, state-and-concurrency 4, maintainability 1, resource-lifecycle 0, and the zero is still real because no file owns a handle, timer or listener. No add. DONE.
- **empath** (confidence 0.85) — Re-read the ranking as the person who will work the list top-down. The seven musts are the seven things that hurt a customer or respondent directly, each is xs to m effort, and none is a must on the strength of prose alone: six are certain from the lines or from probe output and f-0028 carries its dependency on unseen code in its own detail at 0.7. The shoulds are failures that need a second condition (a rotation window, a delayed payment method, a concurrent event, a double click). The coulds are guards and dead code. I would not move any of them, and nothing changed in the code or the evidence since pass 2 to justify a re-rank. No change. DONE.

Resolution: 2 edit.

### Pass 4

- **skeptic** (confidence 0.90) — Anchor check after pass 3's two edits: 30 live findings, 0 unresolved paths, 0 out-of-range lines, 0 references to the retracted f-0020. Re-read the two reworded recommendations (f-0030, f-0023) against the node output that prompted them; both now describe the patch that passes the probes. Looked once more for a duplicate among the three same-unit same-dimension pairs and for any claim resting only on prose: none, every must is backed by a line read or an executed probe, and f-0028 states its own dependency. The retracted f-0020 stays retracted; nothing since pass 1 argues for restoring it. No delete. DONE.
- **builder** (confidence 0.90) — Read all 29 actionable recommendations in file order as the work plan they will become. Each names the file, the line and the change, and after pass 3 none describes a patch that would fail its own finding's probe. Cross-finding instructions are consistent: f-0025 and f-0029 share one transaction, f-0018 owns the shared threshold constant that survey.jsx renders, f-0016 defers its score cell to f-0014. Nothing to reword. DONE.
- **dreamer** (confidence 0.85) — Ran a line-coverage query: for each of the 12 files, every non-blank line not cited by a live finding's evidence. 67 lines came back and I read each. They are imports, function signatures, state initialisers, static JSX (headings, table headers, plan labels and prices), the tenant-scoped campaign lookup at team-actions.js:4-8, and the raw-body read and 401 path at stripe-webhook.js:5-8, which is the correct order (verify the exact bytes, then parse). None is a defect; the only suggestive ones, 'Pro (Recommended)' at billing.jsx:12 and the number input at survey.jsx:18, are context for f-0008 and benign respectively. Correction to my pass-3 argument: the dimension tallies I quoted there were wrong; the measured live counts are correctness 13, boundary-conditions 8, error-handling 4, state-and-concurrency 4, maintainability 1, resource-lifecycle 0. The conclusion drawn from them is unchanged because the zero was right. If the reader takes one paragraph: every file here reads cleanly on its own and the damage is where two of them meet, so the fixes should be tested across those seams (deliver-fail-retry on the webhook, survey promise against results gate and invitations table, clicked tier against stored tier), not file by file. No add. DONE.
- **empath** (confidence 0.85) — Compared the final ranking with what a customer, a respondent and the on-call engineer would each put first, using the files rather than the write-ups: paid-but-not-upgraded (f-0025, f-0028), overcharged tier (f-0008), broken anonymity (f-0014, f-0018), cross-tenant attach (f-0002), dashboard stuck on failure (f-0011). That is the must list, unchanged for three passes. No should deserves promotion on the evidence available and no must rests below 0.7. No change. DONE.

Resolution: no deltas.

## Ledger

43 deltas across 4 passes: 31 add, 10 edit, 1 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 31 add, 5 edit, 1 change, 1 delete | builder, empath, skeptic |
| 2 | 3 edit | builder |
| 3 | 2 edit | builder |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
