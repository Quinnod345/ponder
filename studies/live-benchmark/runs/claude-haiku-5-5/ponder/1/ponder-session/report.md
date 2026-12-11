# Ponder — bug audit of target-app/ and webhook-billing-slice/

`bug-audit-full-2026-12-10` · lens **code** · status **converged** · 4 passes of a 6-pass budget · generated 2026-12-10T20:26:17.156Z

| | |
|---|---|
| Subject | bug audit of target-app/ and webhook-billing-slice/ |
| Lens | code — unit = file, 6 dimensions |
| Project | `/workspace` |
| Passes | 4 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 28 total · 28 open · 0 resolved · 0 deferred · 0 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 1.00 | — | — | — | — | 0 | 0.00 | 4 | continue (min-passes) | continue |
| 2 | 1.00 | 0.14 | 0.14 | 0.00 | 0.31 | 0 | 0.00 | 4 | continue (default) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.05 | 1 | 0.00 | 4 | continue (default) | continue |
| 4 | 1.00 | 0.00 | 0.00 | 0.00 | 0.03 | 2 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.90 | — | — | Pass 1 will surface a cross-tenant IDOR in attachMembersToCampaign, a billing tier mismatch in billing.jsx, a privacy-threshold and individual-score leak across results and invitations, a webhook event recorded before apply (data loss on retry), and a wrong-org match in applyPlanUpgrade; the rest will be second-order. |
| 2 | 0.45 | 0.14 | 0.31 | Pass 2 will add 3-5 narrow findings on rendering crashes and webhook ops failure modes not yet covered, and will not retract any must. |
| 3 | 0.05 | 0.00 | 0.05 | Pass 3 re-checks the 28 live findings against their cited lines and finds no new ground; the only change is confirmation of the header and hex behaviours. |
| 4 | 0.03 | 0.00 | 0.03 | Pass 4 traces each end-to-end user flow (checkout, webhook, invitations, results) across units and finds no new ground. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### target-app/src/actions/team-actions.js `u1`
`target-app/src/actions/team-actions.js`

- **f-0001** · must · score 1 · confidence 0.80 · effort s · correctness — Member lookup is not tenant-scoped; cross-tenant members can be attached
  The campaign is checked against currentUser.tenantId (line 5), but each memberId is looked up with only WHERE id = $1 (line 12). A caller who knows a member id from another tenant can insert it into their own campaign_members row set.
  Evidence: `target-app/src/actions/team-actions.js:11-16`
  Do: Scope the member lookup by tenant (AND tenant_id = currentUser.tenantId, or one batched query WHERE id = ANY($1) AND tenant_id = $2), and throw if the number of matched members differs from memberIds.length. Add a test that a cross-tenant memberId is rejected.

- **f-0022** · should · score 2 · confidence 0.80 · effort s · state-and-concurrency — Member attachment is non-transactional and silently skips unknown ids
  Each member is inserted with a separate statement (lines 11-17). A failure midway leaves the campaign partly attached. Unknown member ids are skipped silently (line 13) and the function still returns { ok: true }. A non-iterable memberIds throws a TypeError. Duplicate ids may insert duplicate rows if no unique constraint exists, which this slice cannot show.
  Evidence: `target-app/src/actions/team-actions.js:11-19`
  Do: Validate memberIds as an array and dedupe it. Run the inserts in one transaction or a single batched INSERT ... ON CONFLICT DO NOTHING. Return the count attached and the ids that were not found.

- **f-0023** · could · score 3 · confidence 0.40 · effort s · correctness — No role check on attaching members
  The only gate is the tenant match on the campaign (line 5). This file does not check the caller's role, so any user in the tenant can attach members. The check may live upstream, which this slice cannot show.
  Evidence: `target-app/src/actions/team-actions.js:3-9`
  Do: Confirm an upstream permission check. If none exists, require an admin or owner role before mutating campaign membership.

### webhook-billing-slice/src/routes/stripe-webhook.js `u11`
`webhook-billing-slice/src/routes/stripe-webhook.js`

- **f-0014** · must · score 1 · confidence 0.90 · effort m · state-and-concurrency — Event is recorded before its side effect; a failed upgrade is never retried
  The event row is inserted with ON CONFLICT DO NOTHING (lines 12-15) and committed before applyPlanUpgrade runs (line 23). If the apply throws, the handler returns 500 (line 27) but the row remains. Stripe's retry then hits the duplicate branch (lines 17-18) and gets 200, so the upgrade is silently lost.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-19`, `webhook-billing-slice/src/routes/stripe-webhook.js:21-27`
  Do: Run the insert and the apply in one transaction so a throw rolls both back. Alternatively, insert with status 'processing', and short-circuit duplicates only when status is 'processed'. Add a test where applyPlanUpgrade throws once and the retry must apply the upgrade.

- **f-0027** · should · score 2 · confidence 0.85 · effort xs · error-handling — Missing webhook secret fails closed with no log or startup check
  process.env.STRIPE_WEBHOOK_SECRET is read on each request (stripe-webhook.js:7). When it is unset, verifyStripeSignature returns false (webhook-crypto.js:4) and the handler returns 401 with no log line. A deploy that loses the secret silently refuses every upgrade until someone notices.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:7-9`, `webhook-billing-slice/src/lib/webhook-crypto.js:4`
  Do: Validate the secret once at startup and fail fast if it is absent. Log a rejected signature with the event id and reason, without logging the secret or the payload.

- **f-0024** · should · score 2 · confidence 0.80 · effort m · maintainability — No regression tests on webhook retry, replay or duplicate delivery
  Nothing in webhook-billing-slice exercises a failed apply followed by a Stripe retry, a stale-timestamp replay, or a duplicate event. The paths that lose money (f-0014) and accept replays (f-0011) are exactly the ones that would catch a regression.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:12-28`, `webhook-billing-slice/src/lib/webhook-crypto.js:3-15`
  Do: Add tests for: apply throws then retry succeeds; stale timestamp rejected; duplicate event returns duplicate without re-applying; two v1 signatures with the second matching.

- **f-0015** · should · score 2 · confidence 0.60 · effort xs · correctness — Async-payment checkout is upgraded before funds clear
  checkout.session.completed fires for delayed payment methods with payment_status 'unpaid'. The handler applies the upgrade unconditionally (lines 22-23).
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:22-23`
  Do: Apply the upgrade only when event.data.object.payment_status === 'paid', and handle checkout.session.async_payment_succeeded for delayed methods.

- **f-0017** · could · score 3 · confidence 0.80 · effort xs · error-handling — Internal error messages are returned to the webhook caller
  The 500 body includes err.message (line 27), which can expose internal text such as 'Organization not found for billing email'.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:26-28`
  Do: Log the full error server-side and return a generic message to the caller.

- **f-0016** · could · score 3 · confidence 0.70 · effort xs · error-handling — Malformed JSON after signature check throws unhandled
  JSON.parse(rawBody) (line 11) sits outside the try block that guards the apply step. Only a signed-but-malformed body reaches it, so exposure is low.
  Evidence: `webhook-billing-slice/src/routes/stripe-webhook.js:11`
  Do: Wrap the parse and return 400 on failure.

### webhook-billing-slice/src/workers/billing-worker.js `u12`
`webhook-billing-slice/src/workers/billing-worker.js`

- **f-0018** · must · score 1 · confidence 0.60 · effort s · correctness — Organization is matched by billing email with no uniqueness guarantee
  The lookup is WHERE billing_email = $1 (line 7). If two orgs share an email, rows[0] is upgraded silently (line 14), which may be the wrong org. A case mismatch returns 'not found', the handler throws, and Stripe retries indefinitely. No unique constraint is visible in this slice, so the risk is inferred.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-14`
  Do: Match on the Stripe customer id stored on the org. If email stays the key, require rowCount === 1 and throw otherwise, add a UNIQUE constraint, and normalise case on both sides.

- **f-0019** · must · score 2 · confidence 0.80 · effort s · correctness — Missing tier silently grants Pro
  targetTier falls back to 'pro' when metadata.tier is absent (line 3). The client sends plan, not tier (billing.jsx:5), so a Business purchase whose metadata lacks tier is upgraded to Pro with no error. The mapping lives outside this slice.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:3`, `target-app/src/screens/billing.jsx:5`
  Do: Throw when tier is missing or not in an allowlist such as {pro, business}. Align the client key (plan) with the metadata key (tier) and cover the mapping with a test.
  _Revised: p1 change severity_

- **f-0020** · should · score 2 · confidence 0.80 · effort s · boundary-conditions — Seat count is unvalidated and additive instead of set
  Number(metadata?.seats \|\| 5) yields NaN for non-numeric input (line 4), and that NaN is written to seat_limit. Negative and fractional values are accepted. Line 15 adds seatDelta to the current limit, so the same event produces a different total on each apply.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:4`, `webhook-billing-slice/src/workers/billing-worker.js:15-19`
  Do: Validate seats as an integer in a sane range and throw otherwise. Derive seat_limit from the plan's allowance rather than adding to it.

- **f-0021** · should · score 2 · confidence 0.75 · effort s · state-and-concurrency — Seat update is a read-modify-write race
  seat_limit is read on line 6 and written back as a computed value on line 17. Two concurrent events for the same org can lose one increment.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-20`
  Do: Use UPDATE organizations SET seat_limit = seat_limit + $2 WHERE id = $3 inside the same transaction that inserts the webhook event (see f-0014), so retries and concurrent events cannot lose an increment.
  _Revised: p1 edit recommendation_

- **f-0025** · should · score 2 · confidence 0.75 · effort m · error-handling — Unmatched billing email drops the upgrade with no record or alert
  applyPlanUpgrade throws 'Organization not found' when no org matches the email (billing-worker.js:10-12). That is a permanent condition, not a transient one. The handler returns 500 once, then every Stripe retry hits the duplicate branch and returns 200 (stripe-webhook.js:17-18), so the paid upgrade is dropped with no dead-letter row and no alert.
  Evidence: `webhook-billing-slice/src/workers/billing-worker.js:6-12`, `webhook-billing-slice/src/routes/stripe-webhook.js:17-18`
  Do: On a permanent mismatch, write the event to a dead-letter table or set its status to 'failed' with the reason, and alert. Do not let the duplicate branch return 200 for a failed event.

### target-app/src/screens/billing.jsx `u4`
`target-app/src/screens/billing.jsx`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Pro upgrade button checks out the Business plan
  startUpgrade(selectedTier) ignores selectedTier and always sends plan: 'business' (line 5). The Pro button (line 14) therefore starts a $99/month Business checkout. sourceTier is sent but never used.
  Evidence: `target-app/src/screens/billing.jsx:4-6`, `target-app/src/screens/billing.jsx:14`, `target-app/src/screens/billing.jsx:19`
  Do: Send onCheckout({ plan: selectedTier }) and remove the unused sourceTier. Keep the payload key in sync with the one the webhook reads (see the metadata.tier finding on billing-worker.js).

- **f-0028** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Billing page assumes invoices is always an array
  invoices.length (line 25) and invoices.map (line 28) are evaluated with no default. A missing prop throws and blanks the page. Amounts are also rendered raw (line 28) with no currency formatting.
  Evidence: `target-app/src/screens/billing.jsx:23-29`
  Do: Default invoices to [] at the prop boundary, and format amounts with a currency formatter.

### target-app/src/screens/invitations.jsx `u6`
`target-app/src/screens/invitations.jsx`

- **f-0007** · must · score 1 · confidence 0.85 · effort s · correctness — Leadership invitations view exposes each participant's individual score
  Each row shows p.individualScore next to the name and completion status (lines 20-21). The survey promises 'nobody at {companyName} sees what you answered' (survey.jsx:9-11). The same table also shows each participant's survey hash as a magic link (line 22).
  Evidence: `target-app/src/screens/invitations.jsx:17-24`, `target-app/src/screens/survey.jsx:9-11`
  Do: Remove individualScore from this view, and make sure the API never returns individual scores to leadership roles. Confirm the magic-link column is intended for this audience.

### target-app/src/screens/results.jsx `u8`
`target-app/src/screens/results.jsx`

- **f-0009** · must · score 1 · confidence 0.85 · effort s · correctness — Combined results unlock after one completion, not the promised three
  The results screen renders once completedCount >= 1 (line 4). The survey copy promises that leadership sees a combined reading only after at least 3 teammates complete (survey.jsx:9-11). With one or two respondents the 'combined' figure is effectively an individual's score. The PDF export (line 16) is also reachable from this screen.
  Evidence: `target-app/src/screens/results.jsx:3-4`, `target-app/src/screens/results.jsx:16`, `target-app/src/screens/survey.jsx:9-11`
  Do: Gate at completedCount >= 3 here, and enforce the same threshold server-side in the aggregate API and /api/campaigns/:id/pdf-export. The UI check is not a security boundary.

- **f-0026** · should · score 2 · confidence 0.80 · effort xs · error-handling — Results page crashes when aggregate is missing
  The early return guards only on campaign and completedCount (line 4). When completedCount is at least 1 but aggregate is null or still loading, aggregate.overall (line 15) throws a TypeError and the whole results screen fails to render.
  Evidence: `target-app/src/screens/results.jsx:4`, `target-app/src/screens/results.jsx:15`
  Do: Guard on aggregate as well as campaign, or render a loading or error state when aggregate is absent. Add a test with completedCount 3 and aggregate null.

### webhook-billing-slice/src/lib/webhook-crypto.js `u10`
`webhook-billing-slice/src/lib/webhook-crypto.js`

- **f-0011** · should · score 2 · confidence 0.80 · effort s · correctness — Webhook timestamp is parsed but never checked, so captured events replay
  verifyStripeSignature reads t and signs it (lines 5-9) but never compares it with the current time. A captured, validly signed delivery stays acceptable indefinitely. Event-id dedupe limits the damage, but not for events whose dedupe row is absent or pruned.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-9`, `webhook-billing-slice/src/routes/stripe-webhook.js:7`
  Do: Parse t as an integer and reject when \|now - t\| exceeds 300 seconds. Add a test for a valid-but-stale signature.

- **f-0012** · should · score 2 · confidence 0.75 · effort s · correctness — Only the last v1 signature in the header is compared
  Object.fromEntries keeps the last duplicate key (line 5), so v1 holds only one value. Stripe can send several v1 signatures during secret rotation. Valid deliveries are then rejected whenever the signature that survives does not match.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:5-6`
  Do: Collect every v1 value from the header and accept if any one matches, using timingSafeEqual for each comparison. Add a test with two v1 values.

- **f-0013** · could · score 3 · confidence 0.50 · effort xs · boundary-conditions — Signature hex is decoded without validating its format
  Buffer.from(parts.v1, 'hex') stops silently at the first non-hex character (line 12). The length check on line 13 catches most malformed input, but the format is never asserted explicitly.
  Evidence: `webhook-billing-slice/src/lib/webhook-crypto.js:11-13`
  Do: Reject any v1 value that does not match /^[0-9a-f]{64}$/ before decoding.

### target-app/src/router.js `u3`
`target-app/src/router.js`

- **f-0003** · should · score 1 · confidence 0.95 · effort xs · correctness — Route points at a component file that does not exist
  The /settings/legacy-export route references src/screens/legacy-export.jsx. No such file exists. The only legacy screen is legacy-v1-modal.jsx, and nothing imports it.
  Evidence: `target-app/src/router.js:7`
  Do: Point the route at the real component or remove the route. Add a check that every routes[].component path resolves on disk.

### target-app/src/screens/dashboard.jsx `u5`
`target-app/src/screens/dashboard.jsx`

- **f-0005** · should · score 2 · confidence 0.90 · effort xs · error-handling — Failed dashboard load spins forever; error banner is unreachable
  The catch handler sets error but never clears isLoading (lines 15-17). The isLoading check on line 20 runs before the error check on line 24, so any fetch failure keeps 'Loading workspace...' on screen indefinitely.
  Evidence: `target-app/src/screens/dashboard.jsx:9-26`
  Do: Call setIsLoading(false) in the catch (or use finally), and render the error branch before the loading branch. Add a test where api.fetchSummary rejects.

- **f-0006** · should · score 2 · confidence 0.80 · effort s · correctness — Setup wizard inputs are discarded and 'configure' step does not exist
  The two inputs are uncontrolled and never read (lines 32-33). Next calls setCurrentStep('configure') (line 34), which no branch renders, so the user falls through to Workspace Overview and the entered values are lost.
  Evidence: `target-app/src/screens/dashboard.jsx:28-37`
  Do: Either wire the inputs to state and render a real configure step that persists the values, or remove the half-built wizard until it is ready.

### target-app/src/lib/safe-query.js `u2`
`target-app/src/lib/safe-query.js`

- **f-0002** · could · score 3 · confidence 0.70 · effort s · maintainability — sql tag is a placeholder builder, not a safety boundary
  sql() only numbers $n placeholders. Safety depends on every caller interpolating values and never raw identifiers or strings. A nested sql fragment passed as a value is bound as a single object parameter with no error, so composition silently produces wrong queries.
  Evidence: `target-app/src/lib/safe-query.js:1-10`
  Do: Throw on non-primitive interpolated values unless they are explicit fragments, or support fragment composition. Document the contract, and add unit tests for placeholder numbering and nested-fragment handling.

### target-app/src/screens/legacy-v1-modal.jsx `u7`
`target-app/src/screens/legacy-v1-modal.jsx`

- **f-0008** · could · score 2 · confidence 0.90 · effort xs · maintainability — LegacyV1Modal is dead code with near-invisible text
  Nothing imports LegacyV1Modal; ripgrep finds only its definition. Its inline style puts #ccc text on a #fff background, a contrast ratio of about 1.6:1, far below WCAG AA.
  Evidence: `target-app/src/screens/legacy-v1-modal.jsx:1-11`
  Do: Delete the component if it is dead. If it is needed, move its colours to theme tokens that pass AA contrast.

### target-app/src/screens/survey.jsx `u9`
`target-app/src/screens/survey.jsx`

- **f-0010** · could · score 3 · confidence 0.60 · effort xs · boundary-conditions — Answer range 1-5 is enforced only by client HTML attributes
  min and max on the number input (line 18) are the only range check visible in this slice. Browsers can be bypassed, and the server-side validator is not in scope.
  Evidence: `target-app/src/screens/survey.jsx:17-18`
  Do: Confirm the submit handler rejects non-integer or out-of-range values from any client, and add a test for that.

## Retracted

Nothing was retracted.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.80) — Three findings rest on inference rather than code visible in this slice. billing-worker.js:6-14 (billing_email uniqueness, confidence 0.6) assumes the schema has no unique constraint; the schema is not in the slice, so that must stays provisional. stripe-webhook.js:22-23 (payment_status, 0.6) depends on which Stripe events are subscribed to, which is configured outside the slice. team-actions.js:3-9 (no role check, 0.4) may be enforced upstream, so it stays at could. Re-checked the rest against the source: team-actions.js:12 has no tenant_id clause while the campaign query at line 5 does (holds); billing.jsx:5 always sends 'business' (holds); dashboard.jsx:15-24 never clears isLoading on catch (holds); results.jsx:4 gates at completedCount < 1 against the three-teammate promise at survey.jsx:9-11 (holds); stripe-webhook.js:12-27 records the event before apply (holds); legacy-v1-modal.jsx has no importer and router.js:7 names a file that is absent (both verified by search). No finding is a style opinion that should be deleted.
- **builder** (confidence 0.75) — The six must findings reduce to four changes. (1) Wrap stripe-webhook.js:12-23 in one transaction so the event insert and the upgrade roll back together; this closes the lost-upgrade must and is the right place to land the atomic seat update at billing-worker.js:15-19. (2) Add AND tenant_id = currentUser.tenantId to team-actions.js:12 and replace the per-member loop at 11-17 with one batched insert; this closes the cross-tenant must and the partial-write should together. (3) billing.jsx:5 becomes onCheckout({ plan: selectedTier }), and the server key must match billing-worker.js:3; in the same change replace the default-to-pro with a thrown error for a missing or unknown tier. (4) The privacy pair is one change: results.jsx:4 threshold to 3, and invitations.jsx:20-21 drops individualScore, with the same threshold enforced in the aggregate API. Sequence: (1) and (2) first because they affect data integrity, then (3), then (4), then the dashboard and router fixes, which are each under ten lines.
- **dreamer** (confidence 0.70) — The inventory has a blind spot: no test file exists in either folder, so none of the 23 findings is covered by a regression test today. Every recommendation assumes one will be written. Recording that as a cross-cutting should on stripe-webhook.js, where the retry, replay and duplicate-delivery paths all meet. Also, the anonymity threshold the survey promises is not enforced anywhere visible in this slice; the aggregate and pdf-export endpoints are out of scope, so the privacy must is closed only on the UI side here. Recording the server-side enforcement as a should on results.jsx. Finally, router.js:7 and legacy-v1-modal.jsx together point at an abandoned legacy settings feature; that is cleanup, not a correctness bug, and the existing findings already cover it.
- **empath** (confidence 0.80) — Three user-facing harms, in order. (a) A Pro-button press starts a $99/month Business checkout (billing.jsx:14, 19), and a paid upgrade can be silently lost on Stripe retry (stripe-webhook.js:17-18). Both are money-facing and both are must. (b) A leadership viewer sees each person's individual score (invitations.jsx:20-21), and results unlock after one response instead of three (results.jsx:4). Both break the explicit promise in survey.jsx:9-11, so the damage lands on the people who answered. (c) A failed dashboard load leaves the user on a spinner with no error (dashboard.jsx:20-24), with no sign that the page failed. The wizard, the dead modal, and hex-format validation affect polish or maintainability rather than money or privacy, so they go last. Priority: billing and privacy first, error UX second, cleanup last.

Resolution: 1 add, 1 edit, 1 change (plus 23 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.80) — Re-read all 12 files for the failure modes pass 1 had not named: null inputs, missing configuration, and permanent errors. The 24 live findings hold: f-0014 (record-before-apply), f-0004 (plan hardcoded), f-0001 (members unscoped) and f-0009 (threshold) are each still visible at the cited lines. The two inferred musts (f-0018 billing_email uniqueness at 0.6, f-0015 payment_status at 0.6) stay at their confidence: no new evidence in the slice raises them. Nothing is retracted. Challenge to the set: f-0013 (hex format, could, 0.5) is below the confidence bar for a finding that matters, but it is cheap and correct, so it stays.
- **builder** (confidence 0.80) — The new findings are all narrow and each has a single-line fix. (1) billing-worker.js:6-12 throws 'Organization not found' on a permanent mismatch; stripe-webhook.js:17-18 then returns 200 duplicate on every retry, so the event is dropped with no alert. The fix is a dead-letter record or an alert on that throw, not more retries. (2) results.jsx:15 dereferences aggregate.overall with no guard, so a null aggregate blanks the screen. One optional-chain or a guard clause fixes it. (3) stripe-webhook.js:7 reads STRIPE_WEBHOOK_SECRET per request and turns a missing secret into silent 401s; validating it at startup and logging the reject fixes it. (4) billing.jsx:23-25 assumes invoices is an array; default to [] at the prop boundary. None of these changes the fix order set in pass 1.
- **dreamer** (confidence 0.75) — New ground in the webhook path: the event row is written before the apply (f-0014), so a permanent failure looks identical to a successful one from Stripe's side. That means the fix for f-0014 is incomplete without an outcome record: a status column or a dead-letter table so that a human can see what was dropped. Second new ground is operational: STRIPE_WEBHOOK_SECRET is read at request time and never validated, so a deploy that loses the secret produces three days of silent 401s before anyone notices. Third, the results and billing screens both assume non-null props (aggregate, invoices) that the survey pipeline can legitimately leave empty. These are four real gaps and none of them duplicates a pass-1 finding.
- **empath** (confidence 0.80) — The ones that matter to a person: a paid customer whose org is not matched by email gets an upgrade that silently never happens, and nobody is told (the dead-letter point). A deploy that drops the webhook secret means every paying customer's upgrade is refused for days with no visible error to them. A campaign lead whose results page has no aggregate sees a blank screen with no explanation at the moment they most want the answer. These raise the urgency of the operational items relative to the cosmetic ones, but none of them outranks the billing musts already set, so their severity is should and the invoices one is could.

Resolution: 4 add.

### Pass 3

- **skeptic** (confidence 0.85) — Re-checked the cited lines of every live finding against the source in context. Line references hold for all 28. Ran two Node checks in isolation to test claims I had only inferred: with duplicate keys, Object.fromEntries keeps the last v1 value (the 'bbbb' value survives), which confirms f-0012. Buffer.from(..., 'hex') stops at the first non-hex character and returned 31 bytes from a 64-character string containing 'zz', so the length check in webhook-crypto.js:13 is the only thing rejecting malformed input. That is safe today, which keeps f-0013 at could, but it is the only guard, so the finding holds. No finding is retracted and none is inflated.
- **builder** (confidence 0.80) — The recommendations are unchanged and still ordered correctly. The two confirmed behaviours give concrete test cases for the fixes: a two-v1 header test for f-0012, and a malformed-hex test that expects rejection before decoding for f-0013. No recommendation needs rewording. Fix order remains: transaction and dead-letter (f-0014, f-0026), tenant scope and batching (f-0001, f-0022), billing payload and tier validation (f-0004, f-0019), privacy pair (f-0007, f-0009), then the crash and dashboard fixes.
- **dreamer** (confidence 0.70) — Looked for ground the 28 do not cover: HTTP method handling in stripe-webhook.js (the handler takes req without checking the method, which the router is assumed to enforce; the router is outside the slice, so this is a question, not a finding); the survey submit path (survey.jsx has no handler in the slice, so it is covered only by f-0010); and whether legacy-v1-modal's inline colour matches any theme (it does not, and f-0008 covers it). No new unit is warranted. The honest answer is that the pass found nothing new.
- **empath** (confidence 0.80) — The user-facing priority did not change on re-reading. The billing and privacy musts still describe the harms a person would feel: a wrong checkout, a lost upgrade, a visible individual score, and an early results page. The crash and dashboard items are real but recoverable on reload. Nothing in this pass moves an item between tiers.

Resolution: no deltas.

### Pass 4

- **skeptic** (confidence 0.85) — Traced the checkout flow end to end: billing.jsx:5 sends plan, the checkout session that carries metadata is created outside this slice, Stripe posts checkout.session.completed, stripe-webhook.js verifies and records it, then billing-worker.js reads metadata.tier and customer_email. The break points are exactly the ones already filed: f-0004 (hardcoded plan), f-0019 (key mismatch defaults to pro), f-0018 (email match), f-0014 (record before apply). Traced the team-attach flow: campaign check at team-actions.js:5, member loop at 11-17, both already filed (f-0001, f-0022, f-0023). Traced the invitations and results flows: the survey copy at survey.jsx:9-11 is the single promise both screens break (f-0007, f-0009). No flow has a break point without a finding.
- **builder** (confidence 0.80) — The trace confirms the fix plan has no missing step. The checkout fix depends on the metadata key agreement (f-0004 with f-0019), which has to be settled in the checkout-creation code, outside this slice; the plan should say so explicitly so it is not missed. The privacy fix depends on the aggregate and pdf-export endpoints, also outside the slice. Both are recorded as dependencies in existing recommendations, so no new finding is required.
- **dreamer** (confidence 0.70) — Looked for a path the trace could have missed: a repeat checkout for an org already on the target plan. The handler applies the upgrade again and adds seatDelta a second time (billing-worker.js:15). That is the same defect as the additive seat finding f-0020, not a new one. Looked for a second entry into the webhook path: none in the slice. No new unit or finding is warranted; the two open questions (HTTP method enforcement and the server-side results threshold) are already recorded as recommendations or questions outside the slice.
- **empath** (confidence 0.80) — Walking the flows as the people who use them: a Pro buyer, a Business buyer, a team lead attaching members, a leadership viewer, and a respondent. Each harm on that walk has a live finding with a severity that matches what the person would feel. Nothing on the walk was left unrated. The priority order is unchanged.

Resolution: no deltas.

## Ledger

30 deltas across 4 passes: 28 add, 1 edit, 1 change.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 24 add, 1 edit, 1 change | builder, dreamer, empath |
| 2 | 4 add | builder, dreamer |
| 3 | no deltas | — |
| 4 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
