# Ponder — bug-fix plan for target-app and webhook-billing-slice

`bug-fix-plan-for-target-app-and-webhook-2026-12-10` · lens **code** · status **converged** · 5 passes of a 5-pass budget · generated 2026-12-10T20:34:28.356Z

| | |
|---|---|
| Subject | bug-fix plan for target-app and webhook-billing-slice |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 5 run · min 2 · max 5 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 28 total · 27 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.00 | 0.04 | 0.00 | 0.31 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 0 | continue (insufficient-perspectives) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 2 | 0.00 | 4 | stop (perseveration) | continue |
| 5 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 3 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 4** — advice `stop` (perseveration), decided `continue`.
  > Overriding stop: pass 3 skipped deliberation, so only pass 4 is a fully reviewed quiet pass. Convergence needs two, so run pass 5 with four voices.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.90 | — | — | Pass 1 will surface the billing plan-mismatch, dedupe-before-apply webhook loss, cross-tenant member attach, and the results/privacy threshold defects; churn high because the inventory is new. |
| 2 | 0.35 | 0.04 | 0.31 | Pass 2 re-reads the must-findings and the webhook path; expect small severity/recommendation edits and at most one new finding, since the code is only 12 short files. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 quiet re-check: the only remaining open points need schema or runtime config outside this folder, so no finding changes. |
| 4 | 0.05 | 0.00 | 0.05 | Pass 4 full four-voice deliberation over the 27 live findings; expect no delta or at most a wording change. |
| 5 | 0.00 | 0.00 | 0.00 | Pass 5 full four-voice deliberation; expect zero deltas, confirming pass 4. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0005** · must · score 1 · confidence 0.90 · effort m · state-and-concurrency — Event is recorded before the upgrade runs, so a failed upgrade is never retried
  The handler inserts the event id into stripe_webhook_events in autocommit (lines 12-15) and only then calls applyPlanUpgrade (line 23). If the upgrade throws, the catch returns 500 (lines 26-27) but the dedupe row stays. Stripe's retry hits ON CONFLICT, gets rowCount 0, and returns 200 duplicate:true (lines 17-18). The upgrade is never applied and Stripe stops retrying. Concurrent deliveries show the same failure: the second one is acknowledged as a duplicate while the first may still fail.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
  Do: Run the dedupe insert and applyPlanUpgrade in one transaction so a failure rolls back the dedupe row (or use a processing/processed status column reset on failure). Add a test: make applyPlanUpgrade throw, redeliver the same event id, and assert the upgrade applies on retry. Fix the seat-increment race (f-0006) in the same change.
  _Revised: p1 edit recommendation_

- **f-0007** · should · score 2 · confidence 0.75 · effort s · error-handling — Permanent failures are retried for days and internal error text is returned to the caller
  Every thrown error becomes a 500 with err.message in the body (lines 26-27). A permanent failure such as 'Organization not found' (billing-worker.js:10-11) will be retried by Stripe for about three days. Database or internal messages are echoed back in the response.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:26-27`, `webhook-billing-slice/src/workers/billing-worker.js:10-11`
  Do: Separate permanent from transient errors. Log the event id and error server-side. Return 200 (or a non-retried 4xx) with a generic body for permanent failures, and keep 500 for transient ones. Do not return err.message.

- **f-0008** · should · score 2 · confidence 0.60 · effort s · correctness — Checkout is fulfilled without checking payment_status
  checkout.session.completed is handled without checking payment_status (stripe-webhook.js:22-23). For delayed payment methods the session completes before funds clear, so the plan is granted unpaid.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-23`
  Do: Apply the upgrade only when payment_status is 'paid'. Handle checkout.session.async_payment_succeeded for delayed methods if they are enabled. Confirm the behaviour against the Stripe API version in use.

- **f-0028** · could · score 3 · confidence 0.60 · effort xs · error-handling — Missing webhook secret rejects every delivery silently
  verifyStripeSignature returns false when the secret is empty (webhook-crypto.js:4), and the handler reads process.env.STRIPE_WEBHOOK_SECRET at request time (stripe-webhook.js:7). A missing or misnamed variable produces 401 for every Stripe event with no startup error and no log line, so upgrades silently stop applying.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7`, `webhook-billing-slice/src/lib/webhook-crypto.js:4`
  Do: Validate the secret at module load or app start and throw if it is missing. Log a single error line on each rejection reason (missing header, missing secret, bad signature), without logging the secret or signature.

- **f-0009** · could · score 3 · confidence 0.50 · effort xs · error-handling — Signed but malformed JSON is parsed outside the try block
  JSON.parse(rawBody) at line 11 is outside the try/catch, so a malformed body throws an unhandled error instead of a structured response. Stripe signs only its own JSON, so the risk is low.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Wrap the parse in try/catch and return 400 with a generic body and a server-side log line.

### target-app/src/actions/team-actions.js `u3`
`target-app/src/actions/team-actions.js`

- **f-0004** · must · score 1 · confidence 0.80 · effort s · correctness — Members from other tenants can be attached to a campaign (IDOR)
  The campaign is tenant-scoped (team-actions.js:5), but each memberId is looked up with no tenant filter (line 12: SELECT id, email FROM members WHERE id = $1). Any member ID the caller can name is inserted into campaign_members (lines 14-16). The members table's tenant column is not visible in this slice, so confidence is below 1.
  Evidence: `target-app/src/actions/team-actions.js:12`, `target-app/src/actions/team-actions.js:14-16`
  Do: Add AND tenant_id = currentUser.tenantId to the member lookup (or join on the campaign's tenant). Reject the request if any id is not found in that tenant. Add a negative test that attaches a member from another tenant.

- **f-0026** · should · score 2 · confidence 0.70 · effort s · state-and-concurrency — Member attach is N+1, non-transactional, and does not validate memberIds
  Each id causes a separate SELECT and INSERT with no transaction (team-actions.js:11-18), so a mid-loop failure leaves a partial attach. Repeated calls insert duplicates unless a unique constraint exists (not visible here). memberIds is not checked for type, so undefined throws a TypeError at the loop. The email column (line 12) is fetched and never used. The function returns { ok: true } even when no member matched.
  Evidence: `target-app/src/actions/team-actions.js:11-19`
  Do: Validate that memberIds is a bounded array of unique ids. Run one transaction with INSERT ... SELECT ... WHERE id = ANY($1) AND tenant_id = $2 ON CONFLICT DO NOTHING. Return attached and requested counts and reject unknown ids.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0001** · must · score 1 · confidence 0.95 · effort s · correctness — Every upgrade button requests the Business plan
  startUpgrade ignores which tier was clicked and hard-codes plan: 'business' (billing.jsx:5). The Pro button (line 14, startUpgrade('pro')) therefore requests Business. The selected tier is only forwarded as sourceTier. The handler also has no pending or error state, so a double click can start two checkouts. Separately, the webhook reads metadata.tier (billing-worker.js:3) while this screen sends plan; the mapping lives outside this slice and needs checking.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14`
  Do: Send the clicked tier as the plan (validated against an allowlist). Disable the button while the request is pending and surface failures. Confirm that the checkout metadata key (plan vs tier) matches what the webhook reads.

- **f-0019** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — invoices prop has no default and amounts are unformatted
  invoices.length throws when the prop is omitted (billing.jsx:25). inv.amount is rendered as a raw number with no currency formatting (line 28).
  Evidence: `target-app/src/screens/billing.jsx:3`, `target-app/src/screens/billing.jsx:25-28`
  Do: Default invoices to []. Format amounts with Intl.NumberFormat using the invoice currency.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0003** · must · score 1 · confidence 0.75 · effort m · correctness — Invitations table shows each person's individual score to leadership
  The table renders a per-participant 'Individual Score' for every completed respondent (invitations.jsx:19-21). This directly contradicts the survey promise that nobody at the company sees what an individual answered (survey.jsx:9-12).
  Evidence: `target-app/src/screens/invitations.jsx:19-21`, `target-app/src/screens/survey.jsx:9-12`
  Do: Remove the individual score column, or limit it to the respondent's own view. Make the API stop returning individualScore to leadership roles, not just the screen.

- **f-0020** · should · score 2 · confidence 0.50 · effort s · correctness — Magic survey links are shown in the leadership table
  Each row renders /survey/{surveyHash} (invitations.jsx:22). Anyone who can open this page gets every participant's link, and the link works as an entry point to answer the survey. Whether that is a credential depends on how surveyHash is validated, which is outside this slice.
  Evidence: `target-app/src/screens/invitations.jsx:22`
  Do: Confirm who can open this page and what the survey route accepts. If leadership does not need the links, drop the column. Otherwise restrict the page and rotate hashes on resend.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0002** · must · score 1 · confidence 0.80 · effort s · correctness — Results appear after one response, contradicting the 3-respondent privacy promise
  The survey tells employees that leadership sees a combined reading only once at least 3 teammates have completed the checkup (survey.jsx:9-12). ResultsScreen renders the aggregate as soon as completedCount is 1 (results.jsx:4). With one respondent the 'combined' reading is that person's own answers.
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/survey.jsx:9-12`
  Do: Use a shared constant (MIN_RESPONDENTS = 3). Enforce it in the API that produces the aggregate so the server never returns a reading for fewer respondents. The view check is only a backstop.

- **f-0022** · should · score 2 · confidence 0.70 · effort xs · boundary-conditions — Aggregate is read without a guard once a response exists
  When completedCount is at least 1, aggregate.overall is read directly (results.jsx:15). If aggregate is null or undefined (still loading, or omitted by the API) the screen throws. The PDF link interpolates campaign.id without encoding (line 16).
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/results.jsx:15-16`
  Do: Guard aggregate?.overall and render a loading or unavailable state. Wrap campaign.id in encodeURIComponent.

### target-app/src/router.js `u1`
`target-app/src/router.js`

- **f-0023** · should · score 2 · confidence 0.90 · effort xs · correctness — Route points at a screen file that does not exist
  /settings/legacy-export maps to src/screens/legacy-export.jsx (router.js:7). That file is not in target-app/src/screens, so navigating to the route fails at import time.
  Evidence: `target-app/src/router.js:7`
  Do: Add the screen or remove or redirect the route. Add a test that every router component path resolves to a file.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0010** · should · score 2 · confidence 0.80 · effort s · correctness — Repeated v1 signatures are collapsed, so valid deliveries fail during secret rotation
  Object.fromEntries keeps only the last v1= pair (webhook-crypto.js:5-6). Stripe sends several v1 signatures during secret rotation. If the last one does not match the current secret, a legitimate delivery is rejected with 401 and Stripe retries it.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:11-14`
  Do: Collect every v1 entry into an array and accept the payload if any entry matches using timingSafeEqual. Add a test with two v1 values where the first is valid.

- **f-0011** · should · score 2 · confidence 0.80 · effort xs · correctness — No timestamp tolerance, so a captured signed payload can be replayed indefinitely
  The timestamp t is signed but never compared with the clock (webhook-crypto.js:3-14). Replay protection rests only on the event-id dedupe, which is also the part that fails in the transaction finding above. Once dedupe rows are pruned, old events would be accepted again.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:3-14`, `webhook-billing-slice/src/routes/stripe-webhook.js:7`
  Do: Reject when \|now - t\| exceeds 300 seconds (Stripe's default tolerance). Pass now in as a parameter so the check can be tested.

- **f-0012** · could · score 3 · confidence 0.50 · effort xs · boundary-conditions — Signature hex is decoded without format validation
  Buffer.from(x, 'hex') silently stops at the first non-hex character, so a malformed v1 value decodes to a short buffer. The length check catches most cases. Not exploitable here, because the HMAC must still match, but the input is not validated. Splitting on '=' also drops anything after a second '='.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5`, `webhook-billing-slice/src/lib/webhook-crypto.js:11-13`
  Do: Require /^[0-9a-f]{64}$/i before decoding. Split each pair on the first '=' only.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0013** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Tier is taken from metadata without an allowlist
  targetTier comes straight from metadata.tier (billing-worker.js:3) and is written to plan_tier (line 19). Any string is accepted.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`, `webhook-billing-slice/src/workers/billing-worker.js:17-20`
  Do: Allow only known tiers (for example pro and business). Throw a permanent error for anything else so it is logged rather than stored.

- **f-0014** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — Seat count parsing yields NaN and silently defaults to 5
  Number(metadata?.seats \|\| 5) (billing-worker.js:4) returns NaN for non-numeric input, accepts negative and fractional values, and grants 5 seats when the field is missing. NaN is then written into seat_limit (lines 15 and 19).
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4`, `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Parse strictly with Number.isInteger and a sane range (for example 1 to the plan maximum). Treat missing seats as a configuration error instead of a silent default.

- **f-0006** · should · score 2 · confidence 0.70 · effort s · state-and-concurrency — Upgrade seat math reads then writes without a lock or atomic increment
  nextSeats is computed in JS from a row read without a lock (billing-worker.js:14-15), then written back (lines 17-20). Two concurrent upgrades for one organization can both base on the same seat_limit, and one increment is lost. Adding a delta on every upgrade is also not an absolute value, so the result depends on event ordering.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:14-20`
  Do: Use UPDATE organizations SET seat_limit = seat_limit + $2 WHERE id = $3, or SELECT ... FOR UPDATE inside the transaction from the dedupe fix. Consider storing the absolute seat count from the plan instead of a delta.

- **f-0015** · should · score 2 · confidence 0.60 · effort s · correctness — Organization is matched on billing email, which can be ambiguous or null
  The lookup is case-sensitive and customer_email may be null (billing-worker.js:6-9). If several organizations share the address, rows[0] is used silently (line 14), so the upgrade can land on the wrong tenant.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-14`
  Do: Match on the Stripe customer id stored on the organization (or the client_reference_id set at session creation). Require rowCount === 1. If email must be used, normalise its case first.
  _Revised: p2 change confidence_

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0016** · should · score 2 · confidence 0.90 · effort xs · error-handling — API failure leaves the dashboard on the loading skeleton forever
  On rejection, catch sets error but leaves isLoading true (dashboard.jsx:15-17). Line 20 returns the skeleton before the error branch at line 24 is reached, so the error banner never renders and users see 'Loading workspace...' indefinitely.
  Evidence: `target-app/src/screens/dashboard.jsx:15-17`, `target-app/src/screens/dashboard.jsx:20-26`
  Do: Call setIsLoading(false) in the catch, or check error before isLoading. Add a test that rejects the fetch and asserts the error banner.

- **f-0017** · could · score 2 · confidence 0.80 · effort s · maintainability — Wizard inputs are discarded and the configure step is never rendered
  The two inputs (dashboard.jsx:32-33) are uncontrolled and never read. 'Next' sets currentStep to 'configure' (line 34), which has no render branch, so the user lands on the overview with nothing saved.
  Evidence: `target-app/src/screens/dashboard.jsx:28-37`
  Do: Either wire the two inputs to state and submit them, or hide the wizard until the configure step exists. Until then, handle the configure step explicitly instead of falling through.
  _Revised: p1 change severity, p1 change recommendation_

- **f-0018** · could · score 3 · confidence 0.60 · effort s · resource-lifecycle — Dashboard fetch has no cancellation for stale or unmounted responses
  The effect has no cleanup, so a response that arrives after unmount or after api changes still calls setState (dashboard.jsx:9-18).
  Evidence: `target-app/src/screens/dashboard.jsx:9-18`
  Do: Use a let active flag or AbortController in the effect, returned as cleanup, and skip state updates when inactive.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0025** · could · score 4 · confidence 0.60 · effort xs · maintainability — sql helper is correct for values but has no tests or guard on identifiers
  safe-query.js correctly sends interpolated values as $n parameters. Nothing prevents a caller from putting identifiers or fragments in value positions, and there are no tests. This is a maintainability gap, not a current bug.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: Add unit tests for values, empty templates, and array parameters. Document that table and column names must never come from input.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0024** · could · score 2 · confidence 0.85 · effort xs · maintainability — LegacyV1Modal is unreferenced, has poor contrast, and lacks dialog semantics
  Nothing in this folder imports LegacyV1Modal. Its inline style sets #ccc text on #fff (about 1.6:1 contrast). It has no role=dialog, no Escape handling, and no focus management (legacy-v1-modal.jsx:3-10).
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-10`
  Do: Delete the component if it is dead. If it is still needed, use theme tokens with at least 4.5:1 contrast and add role=dialog, aria-modal, Escape handling, and focus return.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0021** · could · score 3 · confidence 0.50 · effort xs · boundary-conditions — Rating range is enforced only by the browser
  min, max, and required (survey.jsx:18) are the only range checks in this slice. onSubmit is supplied by the caller, so nothing here re-validates values. Non-browser clients can submit 0, 6, 2.5, or missing values.
  Evidence: `target-app/src/screens/survey.jsx:14-18`
  Do: Validate integer 1-5 for every question in the submit handler and in the API. Add tests for 0, 6, 2.5 and missing answers.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0027` (u9) — Survey screen does not wire the privacy promise to any enforcement · retracted in pass 1 by the skeptic: survey.jsx:8-12 is copy describing a promise; the finding describes a dependency, not a defect in this file. Retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.85) — Re-checked the weakest claims against the text. (1) The survey-copy finding (survey.jsx:8-12, confidence 0.4) describes a dependency, not a defect in this file; it is not a bug and should be retracted. (2) The hex-decoding finding (webhook-crypto.js:11-13) is not exploitable because the HMAC must still match; it stays a could. (3) The magic-link finding (invitations.jsx:22) rests on how surveyHash is validated, which is outside this slice; it stays at confidence 0.5. (4) The payment_status and billing-email ambiguity findings depend on Stripe configuration and a possible unique constraint; both are kept at 0.6-0.75 and must be verified before a fix. (5) The must findings (billing.jsx:5, results.jsx:4, invitations.jsx:19-21, team-actions.js:12, stripe-webhook.js:12-23) each trace to a concrete line in this folder and hold.
- **builder** (confidence 0.80) — Fix order by dependency. First, make the webhook handler transactional (stripe-webhook.js:12-23) because the dedupe rollback, the retry semantics (stripe-webhook.js:26-27), and the seat-increment race (billing-worker.js:14-20) all touch the same path; fixing them separately would redo work. Second, the signature fixes (webhook-crypto.js:5-6 multi-v1 and the timestamp tolerance) are independent and small. Third, the billing screen hard-coded plan (billing.jsx:5) is a one-line change plus a test, but must ship with the metadata-key check so the frontend and webhook agree. Fourth, the tenant leak in team-actions.js:12 needs a single tenant-scoped query and a cross-tenant negative test. Fifth, results and invitations share one minimum-respondent constant and one server-side gate. Grouping: webhook bundle (F7, seats, retry, payment_status, tier allowlist, email match), billing screen bundle, tenant bundle, privacy bundle, and UI error-state bundle (dashboard, results guard, modal).
- **dreamer** (confidence 0.75) — Across units there are three contract gaps. (a) The billing contract: the screen sends plan (billing.jsx:5) and the webhook reads metadata.tier (billing-worker.js:3); the seam between them is unowned. (b) The privacy contract: the 3-respondent promise (survey.jsx:9-12) is violated in two places, results.jsx:4 and invitations.jsx:19-21, which suggests no single server-side gate exists. (c) The trust contract: client-supplied values reach the server without re-validation (memberIds in team-actions.js:11, rating range in survey.jsx:18, tier and seats in billing-worker.js:3-4). A systematic fix is a shared validator layer and one policy module for the minimum respondent count. Also worth a test that every router.js component path resolves (router.js:7 proves this is missing today).
- **empath** (confidence 0.80) — User impact ranks the list. A Pro-button click buying Business (billing.jsx:5) and a one-response 'combined reading' (results.jsx:4) are the two things a real customer would notice and report, and the second one breaks a promise employees were given. The individual-score column (invitations.jsx:19-21) is the same kind of breach for leadership. Stripe-side failures are invisible to users but cost money: a lost upgrade (stripe-webhook.js:23) leaves a paying customer without a plan, and the dashboard spinner (dashboard.jsx:20) makes every API failure look like a hang. These should outrank the polish items (legacy modal contrast, the sql helper tests, the wizard cosmetics). Recommend the privacy and billing must-items land before anything cosmetic, and the wizard should not be shown to users at all until its configure step exists.

Resolution: 1 add, 1 edit, 1 change, 1 delete (plus 27 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.85) — Re-read each must finding against the cited lines. billing.jsx:5 hard-codes plan 'business' and billing.jsx:14 passes 'pro' only as sourceTier: holds (f-0001). results.jsx:4 gates on completedCount < 1 while survey.jsx:9-12 promises three: holds (f-0002). invitations.jsx:19-21 renders individualScore per respondent: holds (f-0003). team-actions.js:12 has no tenant predicate while line 5 does: holds (f-0004). stripe-webhook.js:12-19 commits the dedupe row before applyPlanUpgrade at line 23, and the catch at 26-27 leaves it: holds (f-0005). Two claims rest on schema not in this folder. The folder has no migrations, no schema, and no tests, so the unique-constraint question (f-0026, f-0015) and the members tenant column (f-0004) cannot be confirmed here. Lower f-0015 confidence to 0.6 until the org schema is read. f-0004 stays at 0.8 because the campaign query already scopes by tenant_id, which makes the missing scope on members a real gap.
- **builder** (confidence 0.80) — Checked that the fix sequence still works. The transaction change in stripe-webhook.js:12-23 is the prerequisite for f-0005, f-0006 (seat race) and f-0007 (retry classification), and no other finding needs to move. The multi-v1 fix (webhook-crypto.js:5-6) and timestamp tolerance (webhook-crypto.js:3-14) touch only the crypto module and can ship first. The tenant fix (team-actions.js:12) needs a cross-tenant negative test and nothing else. The billing fix (billing.jsx:5) must ship with the metadata-key change in billing-worker.js:3, otherwise the Pro button will either still buy Business or write a tier the webhook does not read. Recommend the bundle order: crypto, tenant, billing screen plus metadata contract, then webhook transaction and retry classification.
- **dreamer** (confidence 0.70) — Looked again for a cross-unit issue the pass-1 set missed. The three contract seams from pass 1 still stand: plan versus tier, the three-respondent rule in two places, and unvalidated client values. Nothing new surfaced in the seven UI files beyond what is recorded. The only new gap is a missing test surface: the subject has no tests, so none of the must fixes has a regression guard today. That is captured by the per-fix test recommendations rather than a new unit finding, so no add here.
- **empath** (confidence 0.80) — Re-ranked by who gets hurt first. The billing mis-selection (f-0001) and the lost upgrade on retry (f-0005) are the two cases where a paying customer is harmed without any warning, so they stay must and go first. The privacy breaches (f-0002, f-0003) stay must because employees were told the opposite in writing. The tenant leak (f-0004) is must because one tenant can change another tenant's campaign. The dashboard spinner (f-0016) stays should: it hides errors but does not change data. The wizard (f-0017) is now could, which matches its impact.

Resolution: 1 change.

### Pass 3

_Skipped._ Pass 3 is a quiet re-check; pass 2 already gave all four voices the same source lines, and the only open points need schema or runtime config outside this folder.

### Pass 4

- **skeptic** (confidence 0.90) — Ran rg against every cited line. Confirmed: billing.jsx:5 plan 'business'; results.jsx:4 completedCount < 1; invitations.jsx:21 individualScore and :22 surveyHash; team-actions.js:12 member lookup has no tenant predicate; webhook-crypto.js:5 Object.fromEntries (last-wins v1); billing-worker.js:3-4 metadata tier and seats; stripe-webhook.js:17 duplicate branch and :23 applyPlanUpgrade after the insert; dashboard.jsx:13 setIsLoading(false) only in then, catch at 15-17 leaves loading true; router.js:7 legacy-export path with no matching file; legacy-v1-modal.jsx:6 #ccc on #fff. Nothing in the cited lines contradicts a finding. The two schema-dependent items stay at their lowered confidence.
- **builder** (confidence 0.85) — Re-checked that the recommendations are executable without a schema change, except where stated. The transaction fix (f-0005) needs only the existing db handle. The tenant fix (f-0004) needs the members tenant column, which the campaign query already implies. The seat fix (f-0006) can be done with an atomic UPDATE and needs no new column. The tier and seat validation (f-0013, f-0014) is local to billing-worker.js. The dashboard fix (f-0016) is a single line in the catch. No recommendation requires work outside this folder that is not already named.
- **dreamer** (confidence 0.80) — Looked for a missed cross-unit seam once more. The plan/tier seam (f-0001 and f-0013), the three-respondent rule (f-0002 and f-0003), and the client-value trust seam (f-0026, f-0021) are all recorded, and the new missing-secret finding (f-0028) covers the one configuration seam. No further unit-level gap is visible in the 12 files.
- **empath** (confidence 0.80) — Confirmed the ranking still matches user harm. Must items are the Pro-to-Business mis-sale, the lost upgrade on retry, the one-respondent reading, the individual score shown to leadership, and the cross-tenant attach. Should items cover silent failures and retry storms. Could items are cosmetic, dead code, or defensive hardening. No item is ranked above its harm.

Resolution: no deltas.

### Pass 5

- **skeptic** (confidence 0.85) — Attacked the fixes rather than the diagnoses. f-0005 (transaction around dedupe insert plus applyPlanUpgrade): correct only if db.query participates in one client's transaction; the recommendation names the transaction, so the test in the recommendation will catch a non-transactional implementation. f-0011 (300 s tolerance): correct for Stripe's default; the recommendation makes now injectable. f-0010 (any-match over v1 entries): correct and does not weaken the constant-time compare, since each candidate still goes through timingSafeEqual. f-0013 and f-0014 (allowlist, strict integer seats): a strict allowlist can make a legitimate new tier fail permanently, but the recommendation says to throw a permanent error, which is the intended visible failure. None of the fixes adds a fail-open path.
- **builder** (confidence 0.80) — Checked that the recommended code can be written as described. The member-attach single statement (f-0026) using ANY($1) with a tenant predicate is standard Postgres. The atomic seat update (f-0006) is a single UPDATE and needs no read. The dashboard fix (f-0016) is one line. No recommendation depends on a library not present in the folder, and each names the test that proves it.
- **dreamer** (confidence 0.75) — Imagined the fixed system under the worst delivery pattern: Stripe retrying an event while the original is still in flight, with a seat update, a rotated secret and a missing secret in the mix. The fixed order (secret validated at start, timestamp check, transactional dedupe, atomic seat update, retry classified as permanent or transient) holds in each case. No additional finding is needed.
- **empath** (confidence 0.80) — Asked whether a customer or employee would still be harmed after the fixes. The Pro-to-Business mis-sale, the retry loss, the privacy breaches and the cross-tenant attach each have a fix that removes the harm, not just the symptom. The remaining should items reduce silent failure. Nothing here makes a user experience worse than today.

Resolution: no deltas.

## Ledger

32 deltas across 5 passes: 28 add, 1 edit, 2 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 28 add, 1 edit, 1 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 1 change | skeptic |
| 3 | no deltas | — |
| 4 | no deltas | — |
| 5 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
