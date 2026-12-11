# Apply plan — bug audit of target-app/ and webhook-billing-slice/

`bug-audit-full-2026-12-10` · lens **code** · 20 open findings at severity **should** or above · generated 2026-12-10T20:26:17.256Z

Work top to bottom. Ponder does not edit source — this plan is the handoff.

## 1. target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- [ ] **f-0004 · must · score 1 · effort xs** — Pro upgrade button checks out the Business plan
      startUpgrade(selectedTier) ignores selectedTier and always sends plan: 'business' (line 5). The Pro button (line 14) therefore starts a $99/month Business checkout. sourceTier is sent but never used.
      Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14`, `target-app/src/screens/billing.jsx:19`
      Do: Send onCheckout({ plan: selectedTier }) and remove the unused sourceTier. Keep the payload key in sync with the one the webhook reads (see the metadata.tier finding on billing-worker.js).

## 2. target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- [ ] **f-0001 · must · score 1 · effort s** — Member lookup is not tenant-scoped; cross-tenant members can be attached
      The campaign is checked against currentUser.tenantId (line 5), but each memberId is looked up with only WHERE id = $1 (line 12). A caller who knows a member id from another tenant can insert it into their own campaign_members row set.
      Evidence: `target-app/src/actions/team-actions.js:11-16`
      Do: Scope the member lookup by tenant (AND tenant_id = currentUser.tenantId, or one batched query WHERE id = ANY($1) AND tenant_id = $2), and throw if the number of matched members differs from memberIds.length. Add a test that a cross-tenant memberId is rejected.
- [ ] **f-0022 · should · score 2 · effort s** — Member attachment is non-transactional and silently skips unknown ids
      Each member is inserted with a separate statement (lines 11-17). A failure midway leaves the campaign partly attached. Unknown member ids are skipped silently (line 13) and the function still returns { ok: true }. A non-iterable memberIds throws a TypeError. Duplicate ids may insert duplicate rows if no unique constraint exists, which this slice cannot show.
      Evidence: `target-app/src/actions/team-actions.js:11-19`
      Do: Validate memberIds as an array and dedupe it. Run the inserts in one transaction or a single batched INSERT ... ON CONFLICT DO NOTHING. Return the count attached and the ids that were not found.

## 3. target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- [ ] **f-0007 · must · score 1 · effort s** — Leadership invitations view exposes each participant's individual score
      Each row shows p.individualScore next to the name and completion status (lines 20-21). The survey promises 'nobody at {companyName} sees what you answered' (survey.jsx:9-11). The same table also shows each participant's survey hash as a magic link (line 22).
      Evidence: `target-app/src/screens/invitations.jsx:17-24`, `target-app/src/screens/survey.jsx:9-11`
      Do: Remove individualScore from this view, and make sure the API never returns individual scores to leadership roles. Confirm the magic-link column is intended for this audience.

## 4. target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- [ ] **f-0009 · must · score 1 · effort s** — Combined results unlock after one completion, not the promised three
      The results screen renders once completedCount >= 1 (line 4). The survey copy promises that leadership sees a combined reading only after at least 3 teammates complete (survey.jsx:9-11). With one or two respondents the 'combined' figure is effectively an individual's score. The PDF export (line 16) is also reachable from this screen.
      Evidence: `target-app/src/screens/results.jsx:3-4`, `target-app/src/screens/results.jsx:16`, `target-app/src/screens/survey.jsx:9-11`
      Do: Gate at completedCount >= 3 here, and enforce the same threshold server-side in the aggregate API and /api/campaigns/:id/pdf-export. The UI check is not a security boundary.
- [ ] **f-0026 · should · score 2 · effort xs** — Results page crashes when aggregate is missing
      The early return guards only on campaign and completedCount (line 4). When completedCount is at least 1 but aggregate is null or still loading, aggregate.overall (line 15) throws a TypeError and the whole results screen fails to render.
      Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/results.jsx:15`
      Do: Guard on aggregate as well as campaign, or render a loading or error state when aggregate is absent. Add a test with completedCount 3 and aggregate null.

## 5. webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- [ ] **f-0018 · must · score 1 · effort s** — Organization is matched by billing email with no uniqueness guarantee
      The lookup is WHERE billing_email = $1 (line 7). If two orgs share an email, rows[0] is upgraded silently (line 14), which may be the wrong org. A case mismatch returns 'not found', the handler throws, and Stripe retries indefinitely. No unique constraint is visible in this slice, so the risk is inferred.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-14`
      Do: Match on the Stripe customer id stored on the org. If email stays the key, require rowCount === 1 and throw otherwise, add a UNIQUE constraint, and normalise case on both sides.
- [ ] **f-0019 · must · score 2 · effort s** — Missing tier silently grants Pro
      targetTier falls back to 'pro' when metadata.tier is absent (line 3). The client sends plan, not tier (billing.jsx:5), so a Business purchase whose metadata lacks tier is upgraded to Pro with no error. The mapping lives outside this slice.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`, `target-app/src/screens/billing.jsx:5`
      Do: Throw when tier is missing or not in an allowlist such as {pro, business}. Align the client key (plan) with the metadata key (tier) and cover the mapping with a test.
- [ ] **f-0020 · should · score 2 · effort s** — Seat count is unvalidated and additive instead of set
      Number(metadata?.seats \|\| 5) yields NaN for non-numeric input (line 4), and that NaN is written to seat_limit. Negative and fractional values are accepted. Line 15 adds seatDelta to the current limit, so the same event produces a different total on each apply.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4`, `webhook-billing-slice/src/workers/billing-worker.js:15-19`
      Do: Validate seats as an integer in a sane range and throw otherwise. Derive seat_limit from the plan's allowance rather than adding to it.
- [ ] **f-0021 · should · score 2 · effort s** — Seat update is a read-modify-write race
      seat_limit is read on line 6 and written back as a computed value on line 17. Two concurrent events for the same org can lose one increment.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-20`
      Do: Use UPDATE organizations SET seat_limit = seat_limit + $2 WHERE id = $3 inside the same transaction that inserts the webhook event (see f-0014), so retries and concurrent events cannot lose an increment.
- [ ] **f-0025 · should · score 2 · effort m** — Unmatched billing email drops the upgrade with no record or alert
      applyPlanUpgrade throws 'Organization not found' when no org matches the email (billing-worker.js:10-12). That is a permanent condition, not a transient one. The handler returns 500 once, then every Stripe retry hits the duplicate branch and returns 200 (stripe-webhook.js:17-18), so the paid upgrade is dropped with no dead-letter row and no alert.
      Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-12`, `webhook-billing-slice/src/routes/stripe-webhook.js:17-18`
      Do: On a permanent mismatch, write the event to a dead-letter table or set its status to 'failed' with the reason, and alert. Do not let the duplicate branch return 200 for a failed event.

## 6. webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- [ ] **f-0014 · must · score 1 · effort m** — Event is recorded before its side effect; a failed upgrade is never retried
      The event row is inserted with ON CONFLICT DO NOTHING (lines 12-15) and committed before applyPlanUpgrade runs (line 23). If the apply throws, the handler returns 500 (line 27) but the row remains. Stripe's retry then hits the duplicate branch (lines 17-18) and gets 200, so the upgrade is silently lost.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-27`
      Do: Run the insert and the apply in one transaction so a throw rolls both back. Alternatively, insert with status 'processing', and short-circuit duplicates only when status is 'processed'. Add a test where applyPlanUpgrade throws once and the retry must apply the upgrade.
- [ ] **f-0015 · should · score 2 · effort xs** — Async-payment checkout is upgraded before funds clear
      checkout.session.completed fires for delayed payment methods with payment_status 'unpaid'. The handler applies the upgrade unconditionally (lines 22-23).
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-23`
      Do: Apply the upgrade only when event.data.object.payment_status === 'paid', and handle checkout.session.async_payment_succeeded for delayed methods.
- [ ] **f-0027 · should · score 2 · effort xs** — Missing webhook secret fails closed with no log or startup check
      process.env.STRIPE_WEBHOOK_SECRET is read on each request (stripe-webhook.js:7). When it is unset, verifyStripeSignature returns false (webhook-crypto.js:4) and the handler returns 401 with no log line. A deploy that loses the secret silently refuses every upgrade until someone notices.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7-9`, `webhook-billing-slice/src/lib/webhook-crypto.js:4`
      Do: Validate the secret once at startup and fail fast if it is absent. Log a rejected signature with the event id and reason, without logging the secret or the payload.
- [ ] **f-0024 · should · score 2 · effort m** — No regression tests on webhook retry, replay or duplicate delivery
      Nothing in webhook-billing-slice exercises a failed apply followed by a Stripe retry, a stale-timestamp replay, or a duplicate event. The paths that lose money (f-0014) and accept replays (f-0011) are exactly the ones that would catch a regression.
      Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-28`, `webhook-billing-slice/src/lib/webhook-crypto.js:3-15`
      Do: Add tests for: apply throws then retry succeeds; stale timestamp rejected; duplicate event returns duplicate without re-applying; two v1 signatures with the second matching.

## 7. target-app/src/router.js `u3`
`target-app/src/router.js`

- [ ] **f-0003 · should · score 1 · effort xs** — Route points at a component file that does not exist
      The /settings/legacy-export route references src/screens/legacy-export.jsx. No such file exists. The only legacy screen is legacy-v1-modal.jsx, and nothing imports it.
      Evidence: `target-app/src/router.js:7`
      Do: Point the route at the real component or remove the route. Add a check that every routes[].component path resolves on disk.

## 8. target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- [ ] **f-0005 · should · score 2 · effort xs** — Failed dashboard load spins forever; error banner is unreachable
      The catch handler sets error but never clears isLoading (lines 15-17). The isLoading check on line 20 runs before the error check on line 24, so any fetch failure keeps 'Loading workspace...' on screen indefinitely.
      Evidence: `target-app/src/screens/dashboard.jsx:9-26`
      Do: Call setIsLoading(false) in the catch (or use finally), and render the error branch before the loading branch. Add a test where api.fetchSummary rejects.
- [ ] **f-0006 · should · score 2 · effort s** — Setup wizard inputs are discarded and 'configure' step does not exist
      The two inputs are uncontrolled and never read (lines 32-33). Next calls setCurrentStep('configure') (line 34), which no branch renders, so the user falls through to Workspace Overview and the entered values are lost.
      Evidence: `target-app/src/screens/dashboard.jsx:28-37`
      Do: Either wire the inputs to state and render a real configure step that persists the values, or remove the half-built wizard until it is ready.

## 9. webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- [ ] **f-0011 · should · score 2 · effort s** — Webhook timestamp is parsed but never checked, so captured events replay
      verifyStripeSignature reads t and signs it (lines 5-9) but never compares it with the current time. A captured, validly signed delivery stays acceptable indefinitely. Event-id dedupe limits the damage, but not for events whose dedupe row is absent or pruned.
      Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-9`, `webhook-billing-slice/src/routes/stripe-webhook.js:7`
      Do: Parse t as an integer and reject when \|now - t\| exceeds 300 seconds. Add a test for a valid-but-stale signature.
- [ ] **f-0012 · should · score 2 · effort s** — Only the last v1 signature in the header is compared
      Object.fromEntries keeps the last duplicate key (line 5), so v1 holds only one value. Stripe can send several v1 signatures during secret rotation. Valid deliveries are then rejected whenever the signature that survives does not match.
      Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`
      Do: Collect every v1 value from the header and accept if any one matches, using timingSafeEqual for each comparison. Add a test with two v1 values.

## Shape of the work

9 files · 20 findings · effort 6×xs, 11×s, 3×m

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
