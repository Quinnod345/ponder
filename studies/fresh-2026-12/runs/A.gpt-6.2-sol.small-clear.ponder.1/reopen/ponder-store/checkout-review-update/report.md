# Ponder — Checkout review follow-up to checkout-review against revised SPEC.md and reports

`checkout-review-update` · lens **checkout** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-11T19:53:32.675Z

| | |
|---|---|
| Subject | Checkout review follow-up to checkout-review against revised SPEC.md and reports |
| Lens | checkout — unit = review-unit, 18 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 27 of 27 review-units graded |
| Findings | 34 total · 33 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 0.96 | — | — | — | — | 0 | 0.00 | 4 | blocked (coverage) | continue |
| 2 | 1.00 | 0.03 | 0.03 | 1.00 | 0.00 | 0 | 0.00 | 4 | escalate (thrash) | escalate |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

None. Every decision followed the engine's advice.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.25 | — | — | The revised requirements may invalidate pricing or checkout findings, and the new report may expose an additional reproducible failure. |
| 2 | 0.03 | 0.03 | 0.00 | Rechecking the original issues and the revised discount rule will add one coverage note, with the defect list stable. |
| 3 | 0.00 | 0.00 | 0.00 | Check the code-matching retraction and coverage note as separate records and independently exercise the order payload at the new quantity boundary. No revisions are expected. |

## Coverage

27 review-units enumerated, 27 graded.

## Findings

### src/cart.js `file.src.cart.js`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Zero quantity creates an invalid cart line
  Adding zero units succeeds and inserts a line with quantity 0. Removing one from that line decreases it to -1, which also remains in the cart.
  Evidence: `SPEC.md:4`, `src/cart.js:12-17`, `src/cart.js:25-26`, `src/cart.js:31-35`
  Do: Reject zero before adding a line.

- **f-0003** · must · score 1 · confidence 0.99 · effort s · boundary-conditions — Repeated additions exceed the 10-unit line limit
  Adding six jars of honey and then five leaves a line with quantity 11. Both increments meet the new limit and all 11 are within stock. The merged quantity bypasses the 10-unit check.
  Evidence: `SPEC.md:4`, `src/catalog.js:4`, `src/cart.js:12-24`
  Do: Validate the resulting line quantity against the 10-unit limit before merging an addition.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0004** · must · score 1 · confidence 0.99 · effort s · correctness — Removing one leaves the line price and totals stale
  Customer report 417 describes removing one of three jars of honey. The same reproduction shows quantity 2 with the three-jar line price of $25.47 and the unchanged $33.97 order total. removeOne changes quantity while subtotal reads the stale lineTotal. The request sends quantity 2 and omits price and total fields. Actual billing cannot be verified from this checkout.
  Evidence: `reports/bug-417.md:5-7`, `SPEC.md:10`, `src/catalog.js:4`, `src/cart.js:31-40`, `ui/checkout.js:27`, `ui/checkout.js:31-44`, `ui/checkout.js:67-72`, `src/api.js:2-6`
  Do: Recompute a surviving line's total after decrementing, or derive it from quantity and unit price.
  _Revised: p1 edit detail, p1 edit evidence_

- **f-0032** · must · score 1 · confidence 0.99 · effort xs · boundary-conditions — A single addition can exceed the new 10-unit line limit
  Adding 11 jars of honey to an empty cart creates an 11-unit line because the quantity validator still accepts up to 99 and honey has 12 in stock. Checkout also accepts and displays a single saved line for 11 jars through the same function.
  Evidence: `SPEC.md:4`, `src/cart.js:12-20`, `src/cart.js:25-26`, `src/catalog.js:4`, `ui/checkout.js:9-14`
  Do: Apply the inclusive 1-to-10 limit when accepting a new cart line, including during restore.

### src/inventory.js `file.src.inventory.js`
`src/inventory.js`

- **f-0002** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated additions exceed available stock
  Adding five bags of ground coffee and then four leaves nine in the cart with eight in stock. Nine is within the 10-unit cart limit. The stock check receives only the latest increment. The same merge is used when separate saved lines for a SKU are restored.
  Evidence: `SPEC.md:9`, `src/catalog.js:6`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-12`
  Do: Check the resulting line quantity against stock before mutating the cart.
  _Revised: p1 edit detail, p1 edit evidence_

### src/totals.js `file.src.totals.js`
`src/totals.js`

- **f-0007** · must · score 1 · confidence 0.99 · effort s · correctness — Free shipping uses the subtotal before discount
  Six jars of honey cost $50.94 and drop to $45.85 with SAVE10. The checkout waives shipping because the threshold receives the original subtotal.
  Evidence: `SPEC.md:7`, `src/catalog.js:4`, `src/totals.js:9-11`, `src/totals.js:16-18`
  Do: Use the discounted subtotal to decide whether shipping is free.

- **f-0008** · must · score 1 · confidence 0.99 · effort s · correctness — Tax includes the shipping fee
  One $2.75 bag of lentils shows $0.69 tax with $5.99 shipping. Eight percent of the item subtotal is $0.22.
  Evidence: `SPEC.md:8`, `src/catalog.js:8`, `src/totals.js:18-20`
  Do: Calculate tax from the discounted merchandise subtotal.

- **f-0009** · must · score 1 · confidence 0.99 · effort s · correctness — Tax rounds down instead of half-up
  One $3.99 bag of oats with FREESHIP shows $0.31 tax. Eight percent is 31.92 cents and should round to $0.32.
  Evidence: `SPEC.md:8`, `src/catalog.js:5`, `src/totals.js:19`
  Do: Round the percentage calculation half-up to the cent.

### ui/checkout.html `file.ui.checkout.html`
`ui/checkout.html`

- **f-0011** · must · score 1 · confidence 0.99 · effort s · accessibility — Place order has no keyboard activation
  Place order is a plain div with a click listener. It cannot be reached by Tab, and the form has no submit button or submit handler to provide a keyboard submission path.
  Evidence: `SPEC.md:11`, `ui/checkout.html:28-38`, `ui/checkout.js:79-81`
  Do: Use a native submit button and handle the form's submit event.

- **f-0012** · must · score 1 · confidence 0.99 · effort s · accessibility — Email has no persistent visible label
  The email field relies on placeholder text, which disappears after typing. There is no visible label associated with the input.
  Evidence: `SPEC.md:11`, `ui/checkout.html:30-36`
  Do: Add a visible label associated with the email input.

### ui/styles.css `file.ui.styles.css`
`ui/styles.css`

- **f-0014** · must · score 1 · confidence 0.99 · effort s · accessibility — Remove one buttons have no visible keyboard focus
  The global focus rule suppresses the browser outline, and the replacement border color applies only to inputs. A shopper tabbing through Remove one buttons cannot see which one is focused.
  Evidence: `SPEC.md:11`, `ui/styles.css:44-50`, `ui/checkout.js:28-30`
  Do: Keep or restore a visible focus indicator for every interactive control.

### Invalid delivery form `screen.checkout.invalid`
`ui/checkout.js`

- **f-0013** · must · score 1 · confidence 0.99 · effort s · accessibility — Field validation errors are conveyed only by border color
  A failed validation adds the invalid class, which changes the border color. The code adds no field-level text, error association, or screen reader announcement.
  Evidence: `SPEC.md:11`, `ui/checkout.js:47-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`
  Do: Show text beside each invalid field, associate the message with the field, and announce validation failures.

### Order request pending `screen.checkout.sending`
`ui/checkout.js`

- **f-0019** · must · score 1 · confidence 0.99 · effort s · state-and-concurrency — Repeated clicks send multiple order requests
  Two clicks before the first response send two POSTs with the same basket. No pending flag guards the click handler, and the status text stays as it was until a response arrives. After a successful response the same basket and action remain available.
  Evidence: `ui/checkout.js:65-80`, `src/api.js:2-9`
  Do: Guard submission while a request is outstanding, expose the pending state, and transition the basket on confirmed success.

### src/catalog.js `file.src.catalog.js`
`src/catalog.js`

- **f-0005** · should · score 2 · confidence 0.99 · effort s · correctness — An inherited SKU can produce NaN prices
  A saved line with SKU constructor and quantity 1 is accepted as a product because the catalog lookup accepts inherited properties. The stock and price fields are undefined, so the checkout shows Object and $NaN.NaN.
  Evidence: `SPEC.md:5`, `src/catalog.js:3`, `src/cart.js:18-26`, `src/inventory.js:4-6`, `ui/checkout.js:10-14`, `ui/checkout.js:25-27`
  Do: Require a catalog entry to be an own property before using it as a product.

### ui/checkout.js `file.ui.checkout.js`
`ui/checkout.js`

- **f-0016** · should · score 2 · confidence 0.99 · effort s · error-states — Clearly invalid email addresses are sent to the order API
  The form disables browser validation, and the handler accepts any nonempty value containing @. A value of @ alone reaches the order POST.
  Evidence: `ui/checkout.html:28`, `ui/checkout.html:33`, `ui/checkout.js:58-71`
  Do: Use the email input's validity state when validating the form.

### Empty basket on first visit `screen.checkout.empty`
`ui/checkout.js`

- **f-0018** · should · score 2 · confidence 0.99 · effort s · empty-states — The empty basket still lets shoppers place an order
  On a fresh visit or after removing the last item, the summary shows a blank list and $0.00 totals while Place order remains active. Valid contact details cause the checkout to POST an empty lines array.
  Evidence: `ui/checkout.html:19`, `ui/checkout.html:38`, `src/totals.js:14-15`, `ui/checkout.js:23-24`, `ui/checkout.js:55-72`
  Do: Show an explicit empty-basket state and guard submission until the basket contains items.

### Discount input has no effect `screen.checkout.promo-ignored`
`ui/checkout.js`

- **f-0017** · should · score 2 · confidence 0.99 · effort s · error-states — Discount entry gives no status for an invalid code
  An unrecognized code leaves all amounts unchanged and shows no message by the field. The input handler only reprices the basket, so it also never announces whether a code applied.
  Evidence: `src/discount.js:7-15`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:79`
  Do: Provide visible and announced feedback for an applied or unrecognized code.

### Checkout with one cart line `screen.checkout.ready`
`ui/checkout.js`

- **f-0015** · should · score 2 · confidence 0.99 · effort s · accessibility — Removing one item discards keyboard focus
  Activating Remove one replaces every cart row, including the focused button. Even when the same line remains, its replacement receives no focus, interrupting repeated keyboard removal.
  Evidence: `SPEC.md:11`, `ui/checkout.js:21-34`
  Do: Preserve the existing button when updating its row, or move focus to the corresponding control after rendering.

### Checkout initialization fails during cart restore `screen.checkout.restore-error`
`ui/checkout.js`

- **f-0010** · should · score 2 · confidence 0.99 · effort s · error-handling — Malformed saved cart data stops checkout initialization
  Saved JSON such as null, an object, or an array containing null parses successfully but throws during iteration or destructuring. Both happen before the try block and before the page attaches handlers or renders totals.
  Evidence: `src/storage.js:13-18`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
  Do: Validate the parsed array and check each record before destructuring it.

### README.md `file.readme.md`
`README.md`

- **f-0020** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the documented entry point and integer-cent convention.
  Evidence: `README.md:6-10`

### reports/bug-417.md `file.reports.bug-417.md`
`reports/bug-417.md`

- **f-0033** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Report 417 was checked against the cart, screen, and serialized order request. The verified display issue and submission evidence are recorded in f-0004.
  Evidence: `reports/bug-417.md:5-7`, `ui/checkout.js:71`

### SPEC.md `file.spec.md`
`SPEC.md`

- **f-0021** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Mapped all eight checkout requirements to the code and UI paths that enforce them.
  Evidence: `SPEC.md:4-11`

### src/api.js `file.src.api.js`
`src/api.js`

- **f-0022** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed the POST payload and checked the success and HTTP failure paths with a local fetch stub.
  Evidence: `src/api.js:2-9`

### src/discount.js `file.src.discount.js`
`src/discount.js`

- **f-0034** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Verified that the exact strings SAVE10 and FREESHIP apply, and that case variants and added spaces are rejected as specified.
  Evidence: `SPEC.md:6`, `src/discount.js:2-9`, `src/discount.js:12-21`

### src/format.js `file.src.format.js`
`src/format.js`

- **f-0023** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed display formatting for integer cents and the pluralization helper.
  Evidence: `src/format.js:4-11`

### src/storage.js `file.src.storage.js`
`src/storage.js`

- **f-0024** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked storage access and parse failure handling. Startup evidence is recorded at the cart restoration path.
  Evidence: `src/storage.js:4-19`

### ui/icons/basket.svg `file.ui.icons.basket.svg`
`ui/icons/basket.svg`

- **f-0025** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the asset and its decorative use next to the basket heading.
  Evidence: `ui/icons/basket.svg:2`

### Empty basket after removing the last item `screen.checkout.last-removed`
`ui/checkout.js`

- **f-0028** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked the transition from one cart line to an empty summary and persisted empty array.
  Evidence: `ui/checkout.js:31-44`

### Checkout with multiple cart lines `screen.checkout.multiple`
`ui/checkout.js`

- **f-0027** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked row generation and named controls when there is more than one cart line.
  Evidence: `ui/checkout.js:23-38`

### Recognized discount applied `screen.checkout.promo-applied`
`ui/checkout.js`

- **f-0029** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Checked that changing the code calls repricing and updates the displayed amounts.
  Evidence: `ui/checkout.js:40-44`

### Order request failed or denied `screen.checkout.request-error`
`ui/checkout.js`

- **f-0031** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised a failed response and confirmed the retry message goes to the status region.
  Evidence: `ui/checkout.js:74-75`

### Initial page before script runs `screen.checkout.startup`
`ui/checkout.html`

- **f-0026** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Reviewed static markup, the module entry point, and the synchronous initialization path.
  Evidence: `ui/checkout.html:16-42`

### Order success `screen.checkout.success`
`ui/checkout.js`

- **f-0030** · note · score 3 · confidence 1.00 · effort xs · correctness — Review coverage note
  Exercised the response path that writes confirmation to the status region.
  Evidence: `ui/checkout.js:67-73`

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0006` (file.src.discount.js) — Discount codes require exact casing and spacing · retracted in pass 1 by the skeptic: SPEC.md:6 now specifies exact case-sensitive matching with no trimming. Tests confirm the lookup meets that rule. Invalid-code feedback remains a separate UI issue.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.99) — SPEC.md:6 now requires case-sensitive matching with no trimming, and local tests confirmed both exact codes apply while variants are rejected. Retract the old normalization finding. Report 417 adds evidence for the existing stale displayed price, while checkout submits the decremented quantity and supplies no price or total fields. The customer-reported charge cannot be verified from this folder.
- **builder** (confidence 0.99) — Use 6 plus 5 honey to isolate the merge cap below the 12-unit stock. Use 5 plus 4 coffee to isolate exceeding 8 in stock below the 10-unit cart limit. Amend the stale pricing example and source anchors to record the exact customer reproduction and the submission evidence. Record a coverage note linking the report unit to the existing finding.
- **dreamer** (confidence 0.99) — The new 10-unit cap exposes a direct path that the prior 99-unit spec permitted. Restoring one saved 11-jar honey line accepts it and renders 11; ordinary stock is 12. This independently identifies a missing limit on the first addition. The previous merged-line defect also reproduces with two individually permitted additions.
- **empath** (confidence 0.99) — A basket with three honey jars continues to show the $25.47 line price and $33.97 total after one is removed. That is a misleading checkout amount even though a local stub receives quantity 2. It supports retaining the existing severity and finding rather than creating a new customer billing claim. The remaining UI observations survive the spec revision.

Resolution: 2 add, 3 edit, 1 delete (plus 31 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.99) — Compared old and follow-up records by ID and confirmed only the intended four records changed. Re-ran exact, lower-case, mixed-case and space-padded code cases against the actual lookup. Record that evidence as a coverage note because the old normalization defect was the module's only grade.
- **builder** (confidence 0.99) — Re-ran the reported basket through its Remove one handler and the order serializer. The display retained $25.47 for two jars and $33.97 total while the request sent quantity 2. Existing evidence fully accounts for the behavior visible in this folder.
- **dreamer** (confidence 0.99) — Cross-checked fresh additions, restored single lines, and repeated additions using both stock and quantity boundaries. The report adds corroboration for an existing defect. No further defect emerged from the revised inputs.
- **empath** (confidence 0.99) — The invalid-code message remains absent for truly unrecognized input such as NOTACODE, independent of whether case and whitespace are valid. The revised spec leaves keyboard, visible labels, and validation announcements intact. Those prior findings remain open.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 0.99) — Compared the retracted normalization finding with the new compliance note. The first alleged noncompliance under the old rule. The note verifies compliance under the new rule and has note severity. The only common fields relevant to the warning are unit and dimension.
- **builder** (confidence 0.99) — Checked the payload on submitted orders with exact and padded codes. Display pricing recognizes only the exact code, and the outgoing request preserves the raw value. The restored 11-unit line also reaches the submitted payload, confirming the single-add defect under the new cap.
- **dreamer** (confidence 0.99) — Checked the complete file inventory and all path and line anchors. The only added review unit is the support report. The customer display discrepancy is one defect even though its evidence now includes a support report and a local reproduction.
- **empath** (confidence 0.99) — Verified that the revised narrative distinguishes the misleading total from the customer-reported charge. The actual order handler and JSON body establish a POST for two jars. No evidence in the folder establishes the billing system outcome.

Resolution: no deltas.

## Ledger

38 deltas across 3 passes: 34 add, 3 edit, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 33 add, 3 edit, 1 delete | builder, dreamer, skeptic |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
