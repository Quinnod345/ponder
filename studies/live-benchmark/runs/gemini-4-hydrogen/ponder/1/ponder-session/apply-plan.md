# Apply plan — target-app and webhook-billing-slice bug audit

`target-app-and-webhook-billing-slice-bug-2026-12-10` · lens **code** · 26 open findings at severity **could** or above · generated 2026-12-10T20:15:12.411Z

Work top to bottom. Ponder does not edit source — this plan is the handoff.

## 1. target-app/src/router.js `target-app.router`
`target-app/src/router.js`

- [ ] **f-0004 · must · score 1 · effort xs** — Route /settings/legacy-export targets a nonexistent screen file
      Line 7 maps /settings/legacy-export to 'src/screens/legacy-export.jsx', but no legacy-export.jsx file exists anywhere under target-app/src/screens/.
      Evidence: `target-app/src/router.js:7`
      Do: Remove the dead /settings/legacy-export route entry from target-app/src/router.js (or implement and register the intended export screen if it is still required).

## 2. target-app/src/screens/billing.jsx `target-app.screens.billing`
`target-app/src/screens/billing.jsx`

- [ ] **f-0006 · must · score 1 · effort xs** — Pro upgrade button checks out for the Business plan
      startUpgrade(selectedTier) ignores selectedTier for the target plan and hardcodes plan: 'business' ($99/month) while passing sourceTier: selectedTier. Clicking 'Upgrade to Pro' ($29/month) sends a checkout payload for 'business'.
      Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14`, `target-app/src/screens/billing.jsx:19`
      Do: Change startUpgrade to pass plan: selectedTier (e.g. onCheckout({ plan: selectedTier })) instead of hardcoding plan: 'business'.
- [ ] **f-0007 · should · score 2 · effort xs** — Missing guard when invoices prop is null or undefined
      Line 25 evaluates invoices.length === 0 directly. If invoices is omitted or undefined during loading or partial data fetch, the component throws a TypeError during render.
      Evidence: `target-app/src/screens/billing.jsx:3`, `target-app/src/screens/billing.jsx:25-29`
      Do: Default invoices = [] in the component signature (and guard Array.isArray(invoices)) and format inv.amount consistently with currency.

## 3. target-app/src/screens/dashboard.jsx `target-app.screens.dashboard`
`target-app/src/screens/dashboard.jsx`

- [ ] **f-0008 · must · score 1 · effort xs** — Error state is unreachable because fetch rejection leaves isLoading true
      In useEffect, the .then branch calls setIsLoading(false), but the .catch branch only calls setError(...) and never sets isLoading to false. Because line 20 checks `if (isLoading)` before line 24 `if (error)`, any failed fetch traps the user on the skeleton loader permanently.
      Evidence: `target-app/src/screens/dashboard.jsx:9-26`
      Do: Move setIsLoading(false) into a .finally() block on api.fetchSummary() (or call setIsLoading(false) inside .catch) so rejected requests exit the skeleton state and render the error banner.
- [ ] **f-0009 · should · score 2 · effort s** — useEffect lacks cancellation on unmount or api change and does not reset loading/error
      When api changes or the component unmounts mid-request, the unresolved promise still calls setSummary/setError, risking stale data overwriting a newer response. Re-running the effect when api changes also does not reset error to null or isLoading to true.
      Evidence: `target-app/src/screens/dashboard.jsx:9-18`
      Do: Track a boolean cancelled flag (or AbortController) in useEffect cleanup, and reset setIsLoading(true) and setError(null) at the start of each fetch.
- [ ] **f-0010 · should · score 2 · effort s** — Welcome wizard inputs are uncontrolled and discarded on Next
      The 'welcome' step renders two uncontrolled inputs ('Priority' and 'Internal schema version') without state or submission handlers, and clicking Next calls setCurrentStep('configure') which skips straight to Workspace Overview without saving anything or rendering a configure step.
      Evidence: `target-app/src/screens/dashboard.jsx:28-38`
      Do: Either persist the Priority field with controlled React state, a proper <label>, and a real 'configure' step, or remove the incomplete welcome wizard and its internal 'Internal schema version' placeholder.

## 4. target-app/src/screens/results.jsx `target-app.screens.results`
`target-app/src/screens/results.jsx`

- [ ] **f-0014 · must · score 1 · effort xs** — Results unlock at 1 completion instead of the promised 3-person threshold
      Line 4 gates results on campaign.completedCount < 1 (and tells users 'Results unlock as soon as one person completes a checkup'), directly violating SurveyScreen's privacy guarantee that leadership only sees one combined reading once at least 3 teammates have completed.
      Evidence: `target-app/src/screens/results.jsx:4-10`, `target-app/src/screens/survey.jsx:9-11`
      Do: Raise the minimum completion gate in ResultsScreen from 1 to 3 (campaign.completedCount < 3) and update the empty-results copy to state the 3-respondent minimum (enforcing the same threshold server-side on the aggregate and PDF export endpoints).
- [ ] **f-0015 · should · score 2 · effort xs** — Unguarded aggregate.overall access crashes when aggregate is missing
      Line 15 accesses aggregate.overall without checking whether aggregate is null or undefined after campaign.completedCount passes the threshold check.
      Evidence: `target-app/src/screens/results.jsx:15`
      Do: Guard against missing aggregate (e.g. if (!aggregate) return a loading/unavailable fallback) before reading aggregate.overall.

## 5. webhook-billing-slice/src/lib/webhook-crypto.js `webhook-billing-slice.lib.webhook-crypto`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- [ ] **f-0019 · must · score 1 · effort xs** — Missing timestamp validation and replay-window tolerance check
      verifyStripeSignature checks only that parts.t is truthy, never validating that it is a valid integer Unix timestamp or within an acceptable tolerance window (e.g., 300 seconds). Valid signed requests can be replayed indefinitely.
      Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:6-14`
      Do: Validate parts.t as a finite integer and reject signatures whose timestamp age exceeds a configured tolerance (default 300s).
- [ ] **f-0018 · must · score 1 · effort s** — Signature header parser overwrites multiple v1 signatures and mangles '=' characters
      Object.fromEntries(header.split(',').map((kv) => kv.split('='))) drops all but the last v1 signature when Stripe sends multiple v1 entries during secret rotation, and kv.split('=') drops characters after a second '='.
      Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`, `webhook-billing-slice/src/lib/webhook-crypto.js:11-14`
      Do: Parse header entries using indexOf('=') with trimmed keys/values, collect all v1 signatures into an array, and return true if any v1 signature matches expected via timingSafeEqual.
- [ ] **f-0020 · should · score 2 · effort xs** — Hex decoding silently ignores invalid trailing characters in v1
      Buffer.from(parts.v1, 'hex') in Node stops decoding at the first non-hex character without throwing. A 64-char valid hex prefix followed by non-hex characters still decodes to 32 bytes and passes the length check.
      Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:11-14`
      Do: Verify typeof header === 'string', typeof payload === 'string' (or Buffer), and /^[0-9a-f]{64}$/i.test(sig) on each candidate v1 before Buffer.from(..., 'hex').

## 6. webhook-billing-slice/src/routes/stripe-webhook.js `webhook-billing-slice.routes.stripe-webhook`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- [ ] **f-0022 · must · score 1 · effort xs** — JSON.parse runs outside try/catch and catch block leaks internal error messages
      Line 11 calls JSON.parse(rawBody) before the try block, causing an unhandled SyntaxError on malformed payloads, and line 27 exposes err.message directly in the 500 HTTP response body.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-28`
      Do: Parse and validate the event payload inside a dedicated try/catch returning 400 on malformed JSON or missing id/type/data.object, and return a generic 500 error body while logging err internally.
- [ ] **f-0021 · must · score 1 · effort m** — Event ID inserted before upgrade runs without a transaction, permanently dropping retries on failure
      Lines 12-15 commit event.id into stripe_webhook_events before applyPlanUpgrade runs on line 23. When applyPlanUpgrade throws and line 27 returns 500, Stripe's retry hits ON CONFLICT DO NOTHING at line 13 and line 18 returns 200 duplicate:true without ever applying the upgrade.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-28`
      Do: Wrap the stripe_webhook_events insert and applyPlanUpgrade in a single database transaction (COMMIT on success, ROLLBACK on error) so failed deliveries do not leave the event marked processed.
- [ ] **f-0023 · should · score 2 · effort xs** — Unconfigured STRIPE_WEBHOOK_SECRET returns 401 and responses lack Content-Type header
      If process.env.STRIPE_WEBHOOK_SECRET is missing, line 7 falls into 401 Invalid signature instead of failing closed with a 500 configuration error, and none of the JSON Response objects set Content-Type: application/json.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7-9`, `webhook-billing-slice/src/routes/stripe-webhook.js:18`, `webhook-billing-slice/src/routes/stripe-webhook.js:25-27`
      Do: Check process.env.STRIPE_WEBHOOK_SECRET explicitly at startup or handler entry (returning 500 if unset) and add { 'content-type': 'application/json' } headers to all Response objects.

## 7. webhook-billing-slice/src/workers/billing-worker.js `webhook-billing-slice.workers.billing-worker`
`webhook-billing-slice/src/workers/billing-worker.js`

- [ ] **f-0027 · must · score 1 · effort xs** — Plan upgrade runs without verifying checkoutSession.payment_status === 'paid'
      stripe-webhook.js dispatches checkout.session.completed straight to applyPlanUpgrade, and applyPlanUpgrade upgrades plan_tier and seat_limit without inspecting checkoutSession.payment_status. For delayed/async payment methods (ACH, SEPA, Boleto), Stripe emits checkout.session.completed with payment_status: 'unpaid', granting free upgrades before funds settle.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-24`, `webhook-billing-slice/src/workers/billing-worker.js:1-20`
      Do: Require checkoutSession?.payment_status === 'paid' before calling applyPlanUpgrade (or guard inside applyPlanUpgrade), and handle checkout.session.async_payment_succeeded for delayed payments.
- [ ] **f-0024 · must · score 1 · effort s** — Non-atomic seat_limit read-modify-write loses concurrent upgrades
      applyPlanUpgrade reads org.seat_limit at lines 6-9, computes org.seat_limit + seatDelta in JS at line 15, and writes the absolute value at lines 17-20. Concurrent upgrades for the same organization read the same baseline and overwrite one another.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-20`
      Do: Perform an atomic UPDATE organizations SET plan_tier = $1, seat_limit = COALESCE(seat_limit, 0) + $2, updated_at = NOW() WHERE billing_email = $3 RETURNING id (or lock the org row with SELECT ... FOR UPDATE inside the webhook transaction).
- [ ] **f-0025 · must · score 1 · effort s** — Unvalidated metadata.seats and metadata.tier allow zero-clobbering, negative seats, NaN, and arbitrary tiers
      Line 4 uses Number(metadata?.seats \|\| 5), which treats 0 as 5, accepts negative numbers (shrinking seat_limit), floats, or NaN (from non-numeric strings). Line 3 silently defaults missing metadata?.tier to 'pro' (even when billing.jsx sends 'plan' instead of 'tier') and accepts any arbitrary string without validating against known plans.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3-5`, `webhook-billing-slice/src/workers/billing-worker.js:15`
      Do: Reject missing/unknown tiers against an explicit allowlist (e.g. 'pro', 'business') instead of defaulting to 'pro', validate seats using Number.isInteger(seats) && seats > 0 (using nullish coalescing ?? rather than \|\|), or derive tier/seats from verified Stripe price IDs.
- [ ] **f-0026 · should · score 2 · effort xs** — Fragile customer_email lookup without null, fallback, or case handling
      Line 2 destructures customer_email without checking for null/undefined, without falling back to customer_details?.email (common in Stripe Checkout sessions), and queries billing_email = $1 case-sensitively.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:2`, `webhook-billing-slice/src/workers/billing-worker.js:6-15`
      Do: Resolve email = (checkoutSession?.customer_email \|\| checkoutSession?.customer_details?.email)?.trim().toLowerCase(), validate it is non-empty before querying, and match against normalized LOWER(billing_email) (or prefer lookup via organization_id / stripe_customer_id).

## 8. target-app/src/actions/team-actions.js `target-app.actions.team-actions`
`target-app/src/actions/team-actions.js`

- [ ] **f-0001 · must · score 1 · effort s** — Missing tenant isolation when attaching members to a campaign
      attachMembersToCampaign filters the campaign by currentUser.tenantId at line 5, but queries members at line 12 by id alone without scoping to currentUser.tenantId. An authenticated user in one tenant can attach member IDs from any other tenant into their campaign.
      Evidence: `target-app/src/actions/team-actions.js:4-6`, `target-app/src/actions/team-actions.js:11-18`
      Do: Guard that currentUser?.tenantId is present, scope the member lookup by tenant_id = currentUser.tenantId (rejecting if any memberId is missing or in another tenant), and only then insert into campaign_members.
- [ ] **f-0002 · should · score 2 · effort s** — Non-transactional N+1 inserts without duplicate or input validation
      attachMembersToCampaign loops over memberIds with sequential db.one/db.exec calls and no transaction, no Array.isArray/empty check, and no ON CONFLICT handling. A failure mid-loop leaves partial campaign_members rows committed, and duplicate memberIds trigger unique-constraint errors or duplicate rows.
      Evidence: `target-app/src/actions/team-actions.js:11-19`
      Do: Validate memberIds as a non-empty array of valid IDs, wrap the operation in a transaction, verify all requested members exist in the tenant, and perform a single bulk INSERT ... ON CONFLICT DO NOTHING.

## 9. target-app/src/screens/invitations.jsx `target-app.screens.invitations`
`target-app/src/screens/invitations.jsx`

- [ ] **f-0011 · must · score 1 · effort s** — Invitations table exposes individual participant scores despite anonymity promise
      SurveyScreen promises respondents that nobody at the company sees individual answers and leadership only sees a combined reading. InvitationsScreen renders an 'Individual Score' column showing p.individualScore% per named participant row.
      Evidence: `target-app/src/screens/invitations.jsx:12`, `target-app/src/screens/invitations.jsx:21`, `target-app/src/screens/survey.jsx:8-12`
      Do: Remove the 'Individual Score' column and p.individualScore rendering from InvitationsScreen so only completion status (Completed / Pending) is visible per participant.
- [ ] **f-0012 · should · score 2 · effort xs** — Missing null/empty guard on participants prop
      Line 17 calls participants.map(...) directly without checking if participants is null/undefined or rendering an empty state when participants.length === 0.
      Evidence: `target-app/src/screens/invitations.jsx:3`, `target-app/src/screens/invitations.jsx:17-25`
      Do: Default participants = [] in InvitationsScreen, render an explicit empty-state message when participants.length === 0, and format the Magic Link cell as a copyable/clickable URL or button.

## 10. target-app/src/screens/survey.jsx `target-app.screens.survey`
`target-app/src/screens/survey.jsx`

- [ ] **f-0016 · should · score 2 · effort s** — Survey form submit handler does not prevent default browser submission or track submission state
      Line 14 passes onSubmit straight to <form onSubmit={onSubmit}> without calling e.preventDefault(), extracting named answers, or disabling the submit button while submitting. If onSubmit expects values or is async without preventDefault, submitting triggers a full page GET reload with answers in query params.
      Evidence: `target-app/src/screens/survey.jsx:14-22`
      Do: Wrap form submission in a handler that calls event.preventDefault(), extracts/validates the integer responses, tracks pending/error state, and awaits onSubmit.
- [ ] **f-0017 · could · score 3 · effort xs** — Survey questions lack integer step constraint, input labels, and empty/null guard
      Line 15 calls questions.map without guarding missing/empty questions, and line 18 uses <input type='number' min='1' max='5'> without step='1' (allowing decimals) or an explicit <label> association.
      Evidence: `target-app/src/screens/survey.jsx:15-20`
      Do: Default questions = [], add step='1' and an accessible <label htmlFor> (or aria-label) to each question input.

## 11. target-app/src/screens/legacy-v1-modal.jsx `target-app.screens.legacy-v1-modal`
`target-app/src/screens/legacy-v1-modal.jsx`

- [ ] **f-0013 · could · score 2 · effort xs** — Unreferenced legacy modal has unreadable contrast and no dialog semantics
      LegacyV1Modal is not imported anywhere in target-app, and renders '#ccc' text on '#fff' background (~1.61:1 contrast ratio, failing WCAG AA 4.5:1) inside a plain div with no role='dialog', aria-modal, or Escape-key close handler.
      Evidence: `target-app/src/screens/legacy-v1-modal.jsx:3-11`
      Do: Delete LegacyV1Modal if superseded by v2, or if retained, fix foreground text contrast to >= 4.5:1 and add accessible dialog role, modal attributes, and Escape handling.

## 12. target-app/src/lib/safe-query.js `target-app.lib.safe-query`
`target-app/src/lib/safe-query.js`

- [ ] **f-0003 · could · score 3 · effort xs** — No guard against non-tagged invocation or nested fragment interpolation
      sql(strings, ...values) assumes it is always called as a flat tagged template literal. Calling sql('SELECT ...') directly iterates characters of the string, and interpolating a nested sql`...` object binds the object as a single $N parameter instead of rejecting or flattening it.
      Evidence: `target-app/src/lib/safe-query.js:1-10`
      Do: Assert Array.isArray(strings) && Array.isArray(strings.raw) at entry and throw a clear TypeError if sql() is invoked as a regular function.

## Shape of the work

12 files · 26 findings · effort 16×xs, 9×s, 1×m

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
