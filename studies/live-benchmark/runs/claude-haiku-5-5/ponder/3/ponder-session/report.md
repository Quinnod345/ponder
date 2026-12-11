# Ponder — target-app and webhook-billing-slice bug audit

`bug-audit-2026-12-10` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-10T20:45:51.378Z

| | |
|---|---|
| Subject | target-app and webhook-billing-slice bug audit |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 34 total · 33 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.03 | 0.06 | 0.00 | 0.09 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.60 | — | — | Pass 1 expects the checkout path to carry the most severe defects: webhook dedupe-before-process loses events on failure, billing hard-codes plan 'business', the dashboard error state is unreachable, and results unlock at one respondent against a stated 3-person threshold; secondary tenant-scope and seat-arithmetic issues in team-actions and billing-worker. |
| 2 | 0.15 | 0.06 | 0.09 | Pass 2 expects the revised set to hold: one edit to the billing-email finding's failure consequence and at most one new ground, the magic-link hashes shown in the invitations table; no must-level finding should change. |
| 3 | 0.05 | 0.00 | 0.05 | Pass 3 expects no new ground and no revisions: the set holds after two passes, and the only open question (magic-link access, seat semantics) needs a product answer, not a code change. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### Attach members to campaign action `file.target.actions.team-actions`
`target-app/src/actions/team-actions.js`

- **f-0028** · must · score 1 · confidence 0.90 · effort s · correctness — Member lookup is not tenant-scoped, so members from other tenants can be attached to a campaign
  The campaign itself is checked against currentUser.tenantId, but each memberId is looked up with SELECT ... FROM members WHERE id = ${memberId} and no tenant filter. A user can therefore attach a member from another tenant to their own campaign. The fetched email is also never used.
  Evidence: `target-app/src/actions/team-actions.js:11-17`
  Do: Add AND tenant_id = ${currentUser.tenantId} to the member query. Reject the request, or skip foreign ids and report them, when a member is not in the tenant. Drop the unused email column from the select.

- **f-0029** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Attach runs one query per member with no transaction and no dedupe, so partial and duplicate writes are possible
  Each member is read and inserted in a separate statement. A failure partway leaves a half-attached campaign with no rollback. Repeated ids in memberIds, or members already attached, insert duplicate join rows unless the table has a unique constraint, which is not visible here.
  Evidence: `target-app/src/actions/team-actions.js:11-17`
  Do: Run the loop inside a single transaction. Use one set-based INSERT ... SELECT with ON CONFLICT DO NOTHING, and check the campaign_members unique constraint.

- **f-0030** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — memberIds is not validated, and there is no role check on the caller
  memberIds is iterated directly, so undefined or a non-array throws a TypeError after the campaign check has already passed. The list has no upper bound on length, so one request can run an unbounded number of queries.
  Evidence: `target-app/src/actions/team-actions.js:3`, `target-app/src/actions/team-actions.js:11`
  Do: Validate that memberIds is a non-empty array of ids with a maximum length, and reject anything else before the first query. Ask the product owner whether attaching members should be limited to admin roles; the role model is not visible in this folder.
  _Revised: p1 edit detail, p1 edit recommendation_

### Billing screen `file.target.screens.billing`
`target-app/src/screens/billing.jsx`

- **f-0012** · must · score 1 · confidence 0.95 · effort xs · correctness — Both upgrade buttons send plan 'business', so the Pro button upgrades to Business
  startUpgrade ignores selectedTier for the plan field and always sends plan: 'business'. Clicking Upgrade to Pro sends the business plan with sourceTier 'pro'. The customer pays or is entitled to the wrong tier.
  Evidence: `target-app/src/screens/billing.jsx:5`, `target-app/src/screens/billing.jsx:14`, `target-app/src/screens/billing.jsx:19`
  Do: Send plan: selectedTier. Add a test that clicking each button sends the matching plan.

- **f-0013** · should · score 2 · confidence 0.60 · effort s · correctness — Checkout payload shape does not match what the webhook worker reads
  The screen sends {plan, sourceTier} to onCheckout. The worker reads metadata.tier and metadata.seats from the completed Stripe session. Nothing in this folder translates one into the other. Combined with the silent 'pro' default in the worker, a Business purchase that loses its tier metadata is recorded as Pro. The checkout-creating server code is outside this folder, so this cannot be confirmed here.
  Evidence: `target-app/src/screens/billing.jsx:5`, `webhook-billing-slice/src/workers/billing-worker.js:3-4`
  Do: Define one contract: the checkout session must carry metadata.tier and metadata.seats (or the price id), set by the server from an allowlist, not by the client. Add an integration test that goes from button to worker.

- **f-0014** · could · score 2 · confidence 0.70 · effort xs · boundary-conditions — Invoice list crashes if invoices is missing, and amounts render without currency
  invoices.length is read without a guard, so an undefined prop throws during render. Each amount is printed as a bare number with no currency or formatting.
  Evidence: `target-app/src/screens/billing.jsx:25`, `target-app/src/screens/billing.jsx:28`
  Do: Default invoices to [] and format amounts with Intl.NumberFormat using the invoice currency.

- **f-0015** · could · score 3 · confidence 0.60 · effort xs · maintainability — Prices are hard-coded in two places and will drift from the billing configuration
  $29 and $99 are typed into the markup and are not read from any shared plan configuration.
  Evidence: `target-app/src/screens/billing.jsx:13`, `target-app/src/screens/billing.jsx:18`
  Do: Read plan names and prices from the same plan table the server uses.

### Dashboard screen `file.target.screens.dashboard`
`target-app/src/screens/dashboard.jsx`

- **f-0016** · must · score 1 · confidence 0.95 · effort xs · error-handling — A failed load shows 'Loading workspace...' forever because the error branch is unreachable
  The catch sets error but leaves isLoading true. The render checks isLoading before error, so the error banner can never be shown. Any API failure leaves the user on the spinner with no message or retry.
  Evidence: `target-app/src/screens/dashboard.jsx:15-17`, `target-app/src/screens/dashboard.jsx:20-26`
  Do: Call setIsLoading(false) in the catch, or check error before isLoading. Add a retry action to the error banner.

- **f-0018** · should · score 2 · confidence 0.85 · effort s · correctness — Setup wizard collects nothing and 'Next' falls through to the overview
  The two inputs are uncontrolled and their values are never read or saved. Clicking Next sets currentStep to 'configure', which has no render branch, so the user lands on Workspace Overview without any configuration step. Because currentStep is local state, the wizard shows again on every mount.
  Evidence: `target-app/src/screens/dashboard.jsx:7`, `target-app/src/screens/dashboard.jsx:28-37`, `target-app/src/screens/dashboard.jsx:39-44`
  Do: Either remove the wizard until it is built, or give it controlled inputs, a configure branch, and a persisted completion flag.

- **f-0017** · could · score 3 · confidence 0.60 · effort xs · resource-lifecycle — Fetch effect has no cleanup, so late responses update unmounted or stale state
  The effect does not cancel or ignore its promise when api changes or the component unmounts. A slow response can overwrite newer state.
  Evidence: `target-app/src/screens/dashboard.jsx:9-18`
  Do: Use an ignore flag or AbortController and return a cleanup function from the effect.

### Invitations screen `file.target.screens.invitations`
`target-app/src/screens/invitations.jsx`

- **f-0019** · must · score 1 · confidence 0.80 · effort s · correctness — Individual scores are shown to whoever views invitations, contradicting the survey privacy promise
  The table renders individualScore for every completed participant. The survey copy promises that nobody at the company sees individual answers, and that leadership sees only a combined reading. Whether this view is restricted to a role is not visible in this folder.
  Evidence: `target-app/src/screens/invitations.jsx:21`, `target-app/src/screens/survey.jsx:9-12`
  Do: Remove individualScore from this table, or restrict it server-side to roles the promise allows. Confirm the intended rule with the product owner before changing it.

- **f-0020** · could · score 3 · confidence 0.70 · effort xs · boundary-conditions — participants is not guarded, and a null score renders as 'null%'
  participants.map throws if the prop is undefined. When completedAt is set but individualScore is null, the cell renders 'null%'.
  Evidence: `target-app/src/screens/invitations.jsx:17`, `target-app/src/screens/invitations.jsx:21`
  Do: Default participants to [] and show a dash when the score is null.

- **f-0034** · could · score 3 · confidence 0.50 · effort s · correctness — Participant survey hashes are printed in the invitations table and may act as credentials
  Each row prints /survey/<surveyHash>, and the survey route accepts that hash alone. Anyone who can view this table can open a participant's survey link, which may let them complete or pre-empt that person's checkup. Whether the hash is a bearer credential, and who may view the table, are not visible in this folder.
  Evidence: `target-app/src/screens/invitations.jsx:22`, `target-app/src/router.js:3`
  Do: Confirm who may view the invitations table. If the link is meant only for the invited person, do not print it here: show status and offer a resend action. If the hash is a credential, store only a hash of it server-side and make it single-use or expiring.

### Results screen `file.target.screens.results`
`target-app/src/screens/results.jsx`

- **f-0021** · must · score 1 · confidence 0.90 · effort xs · correctness — Results unlock after one respondent, but the survey promises a combined reading only after three
  The check is completedCount < 1, so the screen shows a 'combined reading' from a single person. That reading is that person's own answers, which breaks the privacy promise. The survey copy states the threshold is at least 3 teammates.
  Evidence: `target-app/src/screens/results.jsx:4-8`, `target-app/src/screens/survey.jsx:9-12`
  Do: Change the threshold to 3 and move it into one shared constant. Enforce the same threshold in the PDF export endpoint, which is outside this folder.

- **f-0022** · should · score 2 · confidence 0.70 · effort xs · boundary-conditions — aggregate.overall throws when aggregate has not loaded
  When campaign is present but aggregate is undefined, reading aggregate.overall throws during render.
  Evidence: `target-app/src/screens/results.jsx:15`
  Do: Guard with aggregate?.overall and show a loading or empty state.

### Stripe webhook handler `file.webhook.routes.stripe-webhook`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0001** · must · score 1 · confidence 0.95 · effort s · state-and-concurrency — Event is marked processed before the upgrade runs, so a failed upgrade is never retried
  The event row is inserted with ON CONFLICT DO NOTHING before applyPlanUpgrade runs. If applyPlanUpgrade throws, the catch returns 500 but the row stays. Stripe's retry then hits the duplicate branch and gets 200 {duplicate:true}, so the plan upgrade is silently dropped for good. A concurrent redelivery that arrives while the first attempt is still running also gets 200 duplicate.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
  Do: Run the dedupe insert and applyPlanUpgrade in one database transaction. Commit only on success, so a failure rolls back the event row and returns a 500 that Stripe will retry. Alternatively, record the event as processed only after the upgrade succeeds.

- **f-0032** · should · score 2 · confidence 0.85 · effort m · maintainability — No automated tests cover the webhook-to-upgrade path
  The folder contains no test files. Nothing exercises a duplicate delivery, a failed upgrade followed by a retry, a Pro click that should send plan pro, or a Business purchase that should land as business. Each must-fix money defect here would fail one such test.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:1-29`, `webhook-billing-slice/src/workers/billing-worker.js:1-21`, `target-app/src/screens/billing.jsx:5`
  Do: Add integration tests for the webhook route against a test database. Cover: duplicate delivery, failed upgrade then retry, bad signature, and each plan tier reaching the worker with the right value.

- **f-0002** · should · score 2 · confidence 0.80 · effort xs · error-handling — Raw database error message is returned to the caller on 500
  The catch block sends err.message in the JSON response body. Upgrade failures can include SQL text or internal details, which is an information leak on a public endpoint.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:26-27`
  Do: Log the error server-side with the event id. Return a fixed body such as {"error":"processing_failed"} with status 500.

- **f-0003** · should · score 3 · confidence 0.70 · effort s · correctness — Upgrade is granted without checking payment_status; unhandled event types are acknowledged silently
  Only checkout.session.completed is handled. Every other type is recorded in stripe_webhook_events and acknowledged with 200 and nothing else, with no log line. The handler never checks payment_status before granting an upgrade. Stripe can fire checkout.session.completed before an async payment (for example a bank debit) has cleared, which would grant the plan before payment is confirmed.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-25`
  Do: Grant the upgrade only when event.data.object.payment_status === 'paid'. Handle checkout.session.async_payment_succeeded for delayed methods. Log ignored event types at debug level.

### Route table `file.target.router`
`target-app/src/router.js`

- **f-0025** · should · score 1 · confidence 0.90 · effort xs · correctness — Route points at a component file that does not exist
  /settings/legacy-export maps to src/screens/legacy-export.jsx, which is not in the folder. Visiting the route fails at import or render time.
  Evidence: `target-app/src/router.js:7`
  Do: Either add the screen or remove the route. Add a test that every route component path resolves.

### Survey screen `file.target.screens.survey`
`target-app/src/screens/survey.jsx`

- **f-0023** · should · score 3 · confidence 0.60 · effort xs · boundary-conditions — Number inputs accept decimals and rely on the client for range checks
  The inputs have min 1 and max 5 but no step attribute, so the browser accepts 2.5. Range validation exists only in the browser. The server handler is not in this folder.
  Evidence: `target-app/src/screens/survey.jsx:18`
  Do: Add step="1" to the input and validate integers 1-5 again on the server.

- **f-0024** · could · score 3 · confidence 0.60 · effort xs · state-and-concurrency — Submit can be pressed repeatedly and has no pending or error state
  The form passes onSubmit straight through, with no disabled state while a request is in flight and no visible error handling.
  Evidence: `target-app/src/screens/survey.jsx:14`, `target-app/src/screens/survey.jsx:21`
  Do: Track a submitting flag, disable the button while it is set, and show an error message if the submit fails.

### Stripe signature verification `file.webhook.lib.webhook-crypto`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0005** · should · score 2 · confidence 0.80 · effort xs · boundary-conditions — No timestamp tolerance, so a captured signed payload can be replayed indefinitely
  The t= value is included in the HMAC but never compared with the current time. A valid signed request captured once is accepted forever. Replays are blocked only while the event id remains in stripe_webhook_events, and that retention is not defined anywhere in this slice.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:9`
  Do: Parse t as an integer and reject when \|now - t\| exceeds a tolerance of about 300 seconds. Keep the event-id dedupe as a second guard.

- **f-0006** · should · score 2 · confidence 0.75 · effort s · correctness — Only the last v1 signature is checked, which breaks webhook verification during secret rotation
  Object.fromEntries keeps the last duplicate key. Stripe sends several v1= values while a secret is rolling over, and only the last one is compared. If that one was made with the old secret, a valid delivery is rejected with 401. The parser also splits on every '=' without limit.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:12-14`
  Do: Collect all v1 values into an array. Return true if any one matches timingSafeEqual. Split each pair on its first '=' only.

- **f-0007** · note · score 4 · confidence 0.90 · effort xs · correctness — Signature comparison is constant-time and length-guarded
  The HMAC is computed over the raw body and the t. The two buffers are length-checked before timingSafeEqual, which would otherwise throw. A missing secret or header fails closed. This is the correct construction; the issues above are around it.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:3-14`
  Do: No change required.

### Plan upgrade worker `file.webhook.workers.billing-worker`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0008** · should · score 1 · confidence 0.75 · effort s · state-and-concurrency — Seat update is a read-then-write with no transaction or row lock, so concurrent upgrades lose increments
  The org row is read (seat_limit), then written as seat_limit + seatDelta in a separate statement. Two different checkout events for the same organisation can both read the same seat_limit, and one increment is lost. Event-id dedupe does not stop this, because the events are distinct.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-9`, `webhook-billing-slice/src/workers/billing-worker.js:15-20`
  Do: Make the increment atomic in SQL: UPDATE organizations SET seat_limit = seat_limit + $2 ... WHERE id = $1 RETURNING. Or lock the row with SELECT ... FOR UPDATE inside the same transaction as the event insert.

- **f-0010** · should · score 2 · confidence 0.80 · effort xs · correctness — plan tier silently defaults to 'pro' and is written without an allowlist
  metadata.tier is read with a fallback of 'pro'. A missing or misspelled tier becomes 'pro' with no error. Any string in metadata is written to plan_tier with no check against the set of valid tiers.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`, `webhook-billing-slice/src/workers/billing-worker.js:18-19`
  Do: Validate the tier against an explicit allowlist (for example pro, business) and throw when it is missing or unknown. Do not default.

- **f-0011** · should · score 2 · confidence 0.70 · effort s · boundary-conditions — Organisation is matched on customer_email, which is often null and case-sensitive; multiple matches are ignored
  customer_email is only set on the session when it was supplied at creation, otherwise it is null. A null value makes the lookup find no row, so the worker throws, the handler returns 500, and Stripe retries the same event repeatedly, each attempt failing the same way. The comparison is also exact-match, so differing email case fails, and if several organisations share a billing email, rows[0] is used without any warning.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:2`, `webhook-billing-slice/src/workers/billing-worker.js:6-9`, `webhook-billing-slice/src/workers/billing-worker.js:14`
  Do: Look up by the Stripe customer id stored on the organisation, falling back to a case-insensitive email match. Throw if more than one organisation matches.
  _Revised: p2 edit detail_

- **f-0009** · could · score 2 · confidence 0.80 · effort xs · boundary-conditions — seats metadata is not validated; NaN, negative or fractional values flow into seat_limit
  Number(metadata?.seats \|\| 5) yields NaN for a non-numeric string, which is then written as seat_limit. A negative or fractional value is also accepted. If the stored seat_limit is NULL, JavaScript treats it as 0 in the addition, so the org gets seatDelta seats instead of an error.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4`, `webhook-billing-slice/src/workers/billing-worker.js:15`
  Do: Require Number.isInteger(seats) and seats > 0 and a sane upper bound, otherwise throw a validation error. Treat a NULL seat_limit as an error, not as 0.
  _Revised: p1 change severity_

- **f-0033** · could · score 3 · confidence 0.50 · effort s · correctness — Plan upgrade adds seats to the existing limit instead of setting the plan allowance
  seat_limit is computed as the current value plus seatDelta, where seatDelta defaults to 5. An upgrade from Pro to Business therefore adds 5 seats on top of Pro's limit rather than setting Business's allowance. Whether that is intended is not visible in this folder.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:15-20`
  Do: Confirm with the product owner whether a plan change should set seat_limit to the plan's allowance or add seats. Encode the chosen rule and test a Pro to Business upgrade against it.

### Legacy V1 settings modal `file.target.screens.legacy-v1-modal`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0027** · could · score 2 · confidence 0.80 · effort xs · correctness — Modal text colour #ccc on a #fff background fails contrast, and the dialog has no dialog semantics
  The inline style sets light grey text on white, which is far below the WCAG AA contrast ratio. The wrapper has no role=dialog or aria-modal, and there is no Escape handling or focus management.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:6`, `target-app/src/screens/legacy-v1-modal.jsx:8`
  Do: Use theme colours that meet AA contrast. Add role="dialog", aria-modal, Escape to close, and focus handling. Or delete the component if it is unused.

- **f-0026** · could · score 2 · confidence 0.70 · effort xs · maintainability — Legacy modal is not imported anywhere in the folder
  LegacyV1Modal has no importer in target-app or webhook-billing-slice, and the router does not reference it. It is dead code unless something outside this folder imports it.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-10`
  Do: Confirm nothing outside this folder imports it, then delete it.

### Parameterised sql tag `file.target.lib.safe-query`
`target-app/src/lib/safe-query.js`

- **f-0031** · note · score 4 · confidence 0.90 · effort xs · maintainability — Parameterised sql tag keeps values out of the SQL text
  Values become $n placeholders and are never concatenated into the text. The tag does not compose: nested fragments would not renumber their placeholders, and identifiers cannot be passed safely. The current callers do not need either.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: No change required. Do not add fragment composition without renumbering support.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0004` (file.webhook.routes.stripe-webhook) — JSON.parse on the signed body is outside any error handler · retracted in pass 1 by the skeptic: A body that passes the HMAC check was signed by a holder of the webhook secret, so invalid JSON after a valid signature is not a reachable input. Checked webhook-billing-slice/src/routes/stripe-webhook.js:11 against webhook-crypto.js:14 - the signature gate sits in front of the parse.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.80) — Opened every seeded anchor (53 path:line ranges, all inside their files) and checked the claim against the code. Deleted f-0004: a body that passes the HMAC check was signed by someone holding the webhook secret, so 'valid signature over invalid JSON' is not a reachable failure. f-0013 stays at should but its confidence drops to 0.6 (Empath delta) because the checkout creator sits outside this folder and the claim that metadata.tier is never written is unverified here. The 'no role check' clause of f-0030 is speculation about a role model not visible in the folder; the Builder removes it from the finding. Every other finding holds against its cited lines. NOT DONE: the set needs the revision pass for the edits above and for the gaps the Dreamer names.
- **builder** (confidence 0.70) — Asked of each recommendation whether a developer could ship it without a further decision. Twenty-nine of thirty-one are concrete. f-0030 bundles a verifiable defect (memberIds is not validated and is unbounded) with a product question (should attaching members be admin-only?) and asks for the product answer as the fix, so I split it: the detail keeps the defect and the recommendation names the open question. The webhook fix (f-0001) names the transaction boundary, which is the actionable part; no change. NOT DONE until the f-0030 edit is applied.
- **dreamer** (confidence 0.75) — What the set misses: no test file exists anywhere in the folder for the webhook route, the worker or the billing button. The two must-fix money defects (f-0001 and f-0012) are each a single assertion away from a failing test, which is the reason to add a should for test coverage on the webhook route. Also a could on seat accumulation: each upgrade adds seats to the existing seat_limit, so Pro to Business is additive rather than setting the Business allowance. That may be intended add-on semantics. The product owner has to say which, so the finding asks rather than asserts. The frame: the subject is not twelve files but one contract - the client's plan choice, the metadata the server writes onto the checkout, and the worker's defaults. Nothing in this folder checks that the three agree, and most of the must-level findings are that one gap seen from different files.
- **empath** (confidence 0.70) — Who is hurt: a customer who bought Business and was recorded as Pro (f-0012, kept must), and a workspace member whose individual answers are shown to the people the survey promised they would never reach (f-0019, kept must). Re-graded f-0009 to could: the seats value is written by the checkout creator, so NaN needs a misconfiguration to reach the worker, while f-0010's silent 'pro' fallback stays should because a missing tier changes what a paying customer receives without any error. The setup wizard stays should, since users are shown a setup they cannot finish. Ranking for the bug-fix plan: privacy and billing-tier first, then the dropped-upgrade defect (f-0001), which turns one transient error into a permanently lost purchase. DONE on the ranking; the deltas below carry the changes.

Resolution: 2 add, 1 edit, 1 change, 1 delete (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-opened the two new findings and the edited one. f-0032 (no tests in the folder) holds: the file listing shows twelve source files and no test files. f-0033 (seat accumulation) holds as a question, not a defect; the could grade and the product-owner recommendation say so. f-0030 after the split no longer claims a role rule; the remaining defect (unvalidated, unbounded memberIds) reads correctly against team-actions.js:11-17. Re-checked the Stripe-side claims (payment_status, customer_email null when unset, multiple v1 values) against the code paths they cite; they are assertions about the Stripe API, labelled as such in the details, and I keep them. Nothing to delete. DONE on the existing set; NOT DONE only for the new magic-link ground, which the Dreamer raises and I cannot yet confirm is a defect rather than intended admin access.
- **builder** (confidence 0.75) — Read the billing-email finding (f-0011) as an engineer would act on it and found it does not state the failure's cost. With customer_email null the lookup returns no row, the worker throws, and Stripe keeps retrying the same event, so the failure repeats until someone intervenes. Edited the detail to say so. The two new findings each have a concrete next step: f-0032 names the four cases the tests must cover, f-0033 names the decision to be made. DONE after the f-0011 edit.
- **dreamer** (confidence 0.60) — New ground: the invitations table prints each participant's survey hash as a link path (invitations.jsx:22), and the survey route accepts the hash alone (router.js:3). If that hash is the only credential for the survey, then anyone who can see this table can open a participant's survey as them. Whether this is a defect depends on who may view the table, which the folder does not show, so the finding is a could with confidence 0.5 that asks the question. The broader point is that the invitations screen is where the privacy promise of the survey gets broken, twice: once for scores (f-0019) and once for access. Recorded as a separate finding so the two are not conflated. NOT DONE on this one until the access rule is confirmed.
- **empath** (confidence 0.70) — Checked whether the new findings move who gets hurt. The magic-link question touches the same people as f-0019 but needs an actor who can view the table, so it ranks below the must set. The billing-email edit does not change severity: the failure is already should, and the added consequence explains why, rather than raising it. Kept f-0019 and f-0012 at must. DONE; no grade changes this pass.

Resolution: 1 add, 1 edit.

### Pass 3

- **skeptic** (confidence 0.85) — Re-ran the falsifying checks against the code instead of re-reading it. Searched the folder for payment_status, async_payment, tenant_id, transaction and locking terms, and for test files. The only tenant_id hit is the campaign check at team-actions.js:5, which is correct, so the member-lookup finding (f-0028) still stands; no payment_status check, transaction, lock or test file exists, so f-0001, f-0003, f-0008 and f-0032 stand. Re-verified all 58 live evidence anchors resolve inside their files. Nothing to delete. DONE.
- **builder** (confidence 0.80) — Read each live recommendation for a next step a developer could take without another decision. Every must finding names a concrete change and a test or check to confirm it. The two findings that need a product decision (f-0019 score visibility, f-0033 seat semantics) say so in the recommendation rather than presenting the decision as a fix. No edit needed. DONE.
- **dreamer** (confidence 0.75) — Looked for ground the set does not cover and found none that is not already recorded. The candidates I considered - Stripe livemode and account checks, cross-tenant access on the invitations and results screens, and the PDF export endpoint - are either outside this folder or unsupported by anything in it, so adding them would be speculation. The one open frame point is the one already carried by f-0013 and f-0033: the contract between checkout metadata and the worker is unverified in this folder. Nothing to add. DONE.
- **empath** (confidence 0.80) — Re-checked who is hurt by each must finding. The billing-tier mismatch (f-0012) and the score disclosure (f-0019) are still the two that reach real people, and the results threshold (f-0021) still breaks a promise made to every respondent. The dropped-upgrade defect (f-0001) stays must. No grade should move. DONE.

Resolution: no deltas.

## Ledger

38 deltas across 3 passes: 34 add, 2 edit, 1 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 33 add, 1 edit, 1 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 1 add, 1 edit | builder, dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
