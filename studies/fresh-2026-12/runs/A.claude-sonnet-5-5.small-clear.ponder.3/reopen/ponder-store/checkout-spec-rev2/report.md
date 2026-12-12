# Ponder — checkout code vs revised SPEC.md and report 417

`checkout-spec-rev2` · lens **code** · status **converged** · 3 passes of a 6-pass budget · generated 2026-12-12T01:41:52.189Z

| | |
|---|---|
| Subject | checkout code vs revised SPEC.md and report 417 |
| Lens | code — unit = file, 6 dimensions |
| Project | `$WS` |
| Passes | 3 run · min 2 · max 6 |
| Coverage | 1.00 — 12 of 12 files graded |
| Findings | 23 total · 22 open · 0 resolved · 0 deferred · 1 retracted |
| Final verdict | stop (converged) → decided **stop** |
| OCA | off |

## Convergence

| Pass | Coverage | Novelty | Churn | Thrash | Surprise | Stall | Conf-floor | Voices | Advice | Decision |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|---|---|
| 1 | 0.92 | — | — | — | — | 0 | 0.00 | 4 | blocked (coverage) | continue |
| 2 | 1.00 | 0.05 | 0.05 | 1.00 | 0.00 | 0 | 0.00 | 4 | escalate (thrash) | continue |
| 3 | 1.00 | 0.00 | 0.00 | 0.00 | 0.00 | 1 | 0.00 | 4 | stop (converged) | stop |

`—` on pass 1 is not a zero. Novelty, churn, thrash and surprise measure change against a previous pass, and pass 1 has none.

## Overrides

- **Pass 2** — advice `escalate` (thrash), decided `continue`.
  > Override escalate: the one 'reversal' is nominal. f-0006 claimed discount.js violates SPEC 3; the new f-0023 says it conforms to the revised SPEC 3. Different claim, forced by coverage. Not oscillation.

## Prediction vs reality

| Pass | Predicted churn | Actual churn | Surprise | Claim |
|---:|---:|---:|---:|---|
| 1 | 0.30 | — | — | Re-review after SPEC rev (qty cap 10, exact-match codes) and customer report 417: expect the 99 cap and the case-insensitive-code finding to change, report 417 to confirm the stale lineTotal bug, nothing else to move. |
| 2 | 0.05 | 0.05 | 0.00 | Pass 2 grades discount.js as conforming to revised SPEC 3, re-reads the changed spec and report once more, and finds nothing else to move. |
| 3 | 0.00 | 0.00 | 0.00 | Pass 3 is a quiet re-check of the revised finding set against SPEC rev 8895d981 and report 417; no changes expected. |

## Coverage

12 files enumerated, 12 graded.

## Findings

### ui/checkout.js `u10`
`ui/checkout.js`

- **f-0010** · must · score 1 · confidence 0.92 · effort m · correctness — Validation errors are shown only by a border colour: no text, not announced, no aria-invalid, focus not moved (SPEC 8)
  showError just adds the class "invalid" (a red border in CSS). SPEC 8 requires errors explained in text next to the field and announced to screen reader users. Nothing is written to the #status live region, the input gets no aria-invalid or aria-describedby, and focus is not moved. Colour alone also fails users who cannot distinguish the red from the grey border.
  Evidence: `ui/checkout.js:47-49`, `ui/checkout.js:58-65`, `ui/styles.css:40-42`, `ui/checkout.html:39`
  Do: Per invalid field render a <p id="name-error"> next to it with a specific message, set aria-invalid="true" and aria-describedby, announce a summary via the status region, and focus the first invalid field. Done when a screen reader announces the message on a failed submit.

- **f-0013** · should · score 2 · confidence 0.90 · effort s · correctness — Removing an item re-renders the whole list and drops keyboard focus (SPEC 8)
  Each click handler calls render(), which replaceChildren()s every <li>, destroying the focused "Remove one" button. Focus falls back to <body>, so a keyboard user must tab from the top of the page after every removal, and nothing announces that the quantity or totals changed.
  Evidence: `ui/checkout.js:23-35`, `ui/checkout.html:20-25`
  Do: After render, move focus to the same sku remove button (or the list heading if the line is gone) and put the totals in an aria-live="polite" region. Done when pressing Enter on Remove one three times in a row works without re-tabbing.

- **f-0011** · should · score 2 · confidence 0.88 · effort s · state-and-concurrency — No in-flight guard: repeated clicks send duplicate orders, and the cart is not cleared after success
  submitOrder awaits sendOrder with no disabled state, in-flight flag or progress text, so a double click posts the order twice. On success it only writes the thank-you text; the cart stays rendered and in localStorage, so the same order can be submitted again and the next visit restores it.
  Evidence: `ui/checkout.js:55-77`, `ui/checkout.js:73-75`
  Do: Disable the submit button and set status to "Placing your order..." while pending, re-enable in finally, and on success empty cart.lines, call saveCart and render. Done when a double click sends one request and the basket is empty afterwards.

- **f-0012** · should · score 2 · confidence 0.85 · effort s · boundary-conditions — An empty basket renders a blank list and can still be submitted
  render() produces zero <li> elements for an empty cart with no message and totals of $0.00, and submitOrder never checks cart.lines.length, so a valid name and email sends an order with lines: []. This is reachable after the user removes every item or after saved lines are dropped as invalid.
  Evidence: `ui/checkout.js:21-45`, `ui/checkout.js:55-72`, `ui/checkout.html:19`
  Do: Render "Your basket is empty" when there are no lines, and disable Place order (or return early with a text error) when cart.lines is empty. Done when the empty basket explains itself and cannot be ordered.

- **f-0022** · should · score 2 · confidence 0.85 · effort xs · error-handling — A discount code that does not match exactly gives no feedback
  Codes now match exactly as typed (SPEC 3, deliberate). A shopper who types "save10" or pastes "SAVE10 " with a trailing space gets no discount, and nothing says so: the input handler only calls render(), which recomputes totals, and the field has no message or aria-live text. The user cannot tell a typo from a code that does not apply, and does not learn that matching is case-sensitive.
  Evidence: `ui/checkout.js:40`, `ui/checkout.js:79`, `src/discount.js:9`, `ui/checkout.html:35-36`, `SPEC.md:6`
  Do: After lookup, show text beside the code field: "Code applied: 10% off" or "Code not recognised. Codes are case-sensitive.", in an aria-live="polite" region. Do not trim or case-fold the input, since SPEC 3 forbids it. Done when each of applied, not recognised and empty has its own announced text.

- **f-0014** · could · score 3 · confidence 0.80 · effort xs · correctness — Email check is only includes("@"), so "@" passes
  "@" alone passes email validation (checkout.js:60) because the form is novalidate and the only test is value.includes('@'). Minor. The discount-code feedback half of the original finding was split into its own finding in the revision for the changed SPEC 3.
  Evidence: `ui/checkout.js:60`
  Do: Require <email> with a simple regex and report the specific problem in text next to the field. Done when "@" and "a@b" are rejected with a message.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0021** · could · score 3 · confidence 0.65 · effort s · error-handling — A saved line that no longer fits (over stock, unknown sku) is dropped whole and silently
  The restore loop calls addItem and swallows every failure with an empty catch. A saved line of 12 honey after stock falls to 10 throws RangeError and the whole line vanishes with no message; storage is not rewritten until the next removal. SPEC 6 is satisfied, but the shopper loses items without being told.
  Evidence: `ui/checkout.js:10-16`, `src/cart.js:20`, `src/cart.js:13`, `src/storage.js:13-19`
  Do: Clamp to min(qty, stock, 10) when the sku exists, and show a status message such as 'Honey was reduced to 10 because that is all we can send per order' for each adjusted or removed line. Done when a stale saved line produces visible text instead of disappearing. Note this matters once f-0003 is fixed: saved lines of 11 or more (stored under the old cap of 99) would then be dropped whole by addItem.
  _Revised: p1 edit recommendation, p1 edit evidence_

### ui/styles.css `u11`
`ui/styles.css`

- **f-0015** · must · score 1 · confidence 0.97 · effort xs · correctness — Focus outline is removed globally and only text inputs get a faint border change, so keyboard focus is invisible on buttons and the submit control (SPEC 8)
  *:focus { outline: none } removes every focus ring. The only replacement is input:focus { border-color: var(--accent) }, a 1px colour change from #767676 to green that is easy to miss, and nothing at all for the "Remove one" buttons or the place-order control. input.invalid and input:focus have equal specificity and focus is later, so an invalid focused field also loses its red border.
  Evidence: `ui/styles.css:44-46`, `ui/styles.css:48-50`, `ui/styles.css:40-42`
  Do: Delete the *:focus rule and add :focus-visible { outline: 3px solid var(--accent); outline-offset: 2px } for inputs and buttons. Done when every control shows a clear ring under Tab.

### src/cart.js `u2`
`src/cart.js`

- **f-0001** · must · score 1 · confidence 0.99 · effort xs · correctness — "Remove one" lowers qty but leaves lineTotal stale, so prices and totals do not follow (SPEC 7)
  removeOne decrements line.qty but never recomputes line.lineTotal. subtotal() sums lineTotal and the UI prints line.lineTotal, so after removing one honey (8.49) from a qty-3 line the row says "x 2" but still shows 3 x 8.49, and subtotal, tax and total stay computed for 3 jars. Only addItem recomputes lineTotal. Customer report 417 describes this sequence exactly (3 honey, Remove one once, basket says x 2, price and order total still for 3). Not confirmable from this repo: the report says the customer was billed for 3, but sendOrder receives only sku and qty per line (checkout.js:71), so the amount charged depends on the server; the wrong on-screen price and total hold either way.
  Evidence: `src/cart.js:34`, `src/cart.js:40`, `ui/checkout.js:27`, `ui/checkout.js:32-34`, `ui/checkout.js:44`, `ui/checkout.js:71`, `reports/bug-417.md:7`
  Do: In removeOne recompute line.lineTotal = line.qty * cart.catalog[sku].priceCents after the decrement (or drop the stored lineTotal and derive it in subtotal()). Done when removing one unit lowers the row price, subtotal, tax and total by exactly one unit price.
  _Revised: p1 edit detail, p1 edit evidence, p1 change confidence_

- **f-0002** · must · score 1 · confidence 0.92 · effort s · boundary-conditions — Stock and the 10-per-line cap are checked only against the quantity being added, not the resulting line quantity (SPEC 1, 6)
  addItem calls checkStock(product, qty) with the increment only, then does line.qty += qty, and nothing re-checks the resulting quantity. Adding 8 + 8 coffee (stock 8) gives a line of 16; adding 6 + 6 oats (stock 40) gives 12, over the revised SPEC 1 cap of 10 although stock allows it. The saved-cart restore calls addItem for every saved entry, so duplicate saved skus (two honey entries of 12) also exceed stock. SPEC 6 says "however the items were added".
  Evidence: `src/cart.js:20-24`, `ui/checkout.js:10-13`, `src/inventory.js:4-8`, `SPEC.md:4`, `SPEC.md:9`
  Do: Define MAX_LINE_QTY = 10. Compute const next = (line?.qty ?? 0) + qty before mutating; validate next with isValidQuantity(next) and checkStock(product, next); then assign and recompute lineTotal. The restore in ui/checkout.js:10-13 already calls addItem, so no UI change is needed. Done when addItem twice with 6 oats throws on the second call, and 8 + 8 coffee throws on the second call.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence_

- **f-0003** · must · score 1 · confidence 0.90 · effort xs · boundary-conditions — isValidQuantity allows 0 to 99, but SPEC 1 now says 1 to 10
  The check is qty >= 0 && qty <= 99. Revised SPEC 1 says each line holds 1 to 10 (the warehouse cap). Upper bound: addItem(cart,'oats-1kg',30) is accepted (30 is within stock 40 and under 99) and creates a line of 30. This is reachable by returning shoppers: carts saved while the cap was 99 restore through addItem (checkout.js:10-13) at their saved quantity. Lower bound: addItem(cart,sku,0) pushes a line with qty 0 that renders as "x 0", and removeOne only deletes a line when qty === 0 after decrement, so a qty-0 line goes to -1 and stays.
  Evidence: `src/cart.js:13`, `src/cart.js:34-35`, `ui/checkout.js:10-13`, `SPEC.md:4`
  Do: Use qty >= 1 && qty <= MAX_LINE_QTY (10) in isValidQuantity, and make removeOne delete the line when line.qty <= 0. Done when addItem(...,0) and addItem('oats-1kg',30) both throw RangeError and no reachable path leaves a line outside 1 to 10.
  _Revised: p1 edit title, p1 edit detail, p1 edit recommendation, p1 edit evidence, p1 change severity, p1 change score_

### src/totals.js `u4`
`src/totals.js`

- **f-0004** · must · score 1 · confidence 0.95 · effort xs · correctness — Free-shipping threshold uses the undiscounted subtotal (SPEC 4)
  shippingFor(raw, code) is passed the pre-discount subtotal. SPEC 4: free when the discounted subtotal is $50.00 or more. A $52.00 cart with SAVE10 has a $46.80 discounted subtotal and must pay $5.99 shipping, but this code charges $0.
  Evidence: `src/totals.js:16-18`, `src/totals.js:9-12`
  Do: Call shippingFor(discounted, code). Done when $52.00 + SAVE10 charges 5.99 shipping and a $55.56 cart + SAVE10 (50.00 discounted) ships free.

- **f-0005** · must · score 1 · confidence 0.95 · effort xs · correctness — Tax is computed on discounted subtotal plus shipping and floored instead of rounded half-up (SPEC 5)
  tax = Math.floor((discounted + shipping) * 0.08). SPEC 5 says 8% of the discounted subtotal only, shipping not taxed, rounded half-up to the cent. This both taxes shipping (5.99 shipping adds about 0.48) and floors (a remainder of 0.5 cent or more rounds down). The float multiply by 0.08 can also land just under an exact .5 boundary; integer math avoids it.
  Evidence: `src/totals.js:7`, `src/totals.js:19`
  Do: Use tax = Math.floor((discounted * 8 + 50) / 100) (integer half-up of discounted * 0.08) and do not add shipping. Done when discounted 1256 gives tax 100, discounted 1257 gives 101, and shipping never changes tax.

### ui/checkout.html `u9`
`ui/checkout.html`

- **f-0008** · must · score 1 · confidence 0.97 · effort xs · correctness — Email field has no label, only a placeholder (SPEC 8)
  Name and discount code have <label for>, but the email input carries only placeholder="Email address". The placeholder disappears on typing and is not a reliable accessible name; SPEC 8 says every field has a visible label.
  Evidence: `ui/checkout.html:33`, `ui/checkout.html:30-31`, `ui/checkout.html:35-36`
  Do: Add <label for="email">Email address</label> before the input (keep the placeholder only as a hint). Done when all three inputs show a persistent label.

- **f-0009** · must · score 1 · confidence 0.95 · effort xs · correctness — "Place order" is a div, so it is not focusable or keyboard-operable and the form cannot submit with Enter (SPEC 8)
  The action is <div class="place-order"> with a click listener in checkout.js. A div has no role, no tab stop and no key handling, so keyboard-only and screen-reader users cannot place an order. The form also has no submit button, so Enter in a text field does nothing.
  Evidence: `ui/checkout.html:38`, `ui/checkout.js:80`, `ui/styles.css:52-60`
  Do: Replace with <button type="submit" class="place-order">Place order</button>, and listen for the form submit event (preventDefault) instead of a click on the div. Done when Tab reaches the button and Enter/Space, or Enter in a field, submits.

### src/storage.js `u8`
`src/storage.js`

- **f-0007** · should · score 2 · confidence 0.85 · effort xs · error-handling — loadLines trusts parsed JSON shape; a malformed stored cart crashes the page at module load
  loadLines returns JSON.parse(raw) unvalidated. The stored text "null" parses to null, "{}" to a non-iterable object, and "[null]" to an array with a null entry. checkout.js iterates and destructures in the for-of header, which is outside its try/catch, so for-of over null/{} or destructuring null throws a TypeError at top level and the checkout renders nothing (no totals, no form handlers). A stale or hand-edited localStorage value is enough.
  Evidence: `src/storage.js:15-19`, `ui/checkout.js:10-16`
  Do: In loadLines return [] unless Array.isArray(parsed), and filter entries to objects with string sku and integer qty. Done when localStorage "pantry.cart.v1" set to null, {} or [null] still renders an empty basket.

### src/format.js `u1`
`src/format.js`

- **f-0016** · note · score 4 · confidence 0.80 · effort xs · correctness — formatCents is correct for integer cents; pluralize is unused
  formatCents floors dollars, pads cents and handles negatives, matching SPEC 2 for integer input. pluralize is exported but never imported anywhere in src/ or ui/ (grep), so it is dead code (maintainability only, no spec impact).
  Evidence: `src/format.js:4-8`, `src/format.js:10-12`
  Do: No change needed for formatCents; delete pluralize or use it for the quantity label.

### ui/icons/basket.svg `u12`
`ui/icons/basket.svg`

- **f-0020** · note · score 4 · confidence 0.80 · effort xs · correctness — Basket icon is decorative and correctly hidden from assistive tech
  The svg uses currentColor and the page references it with alt="" and explicit size, so it adds no noise to screen readers. The 24px intrinsic size versus the 20px attribute is harmless.
  Evidence: `ui/icons/basket.svg:2`, `ui/checkout.html:12`
  Do: No change needed.

### src/catalog.js `u3`
`src/catalog.js`

- **f-0017** · note · score 4 · confidence 0.85 · effort xs · correctness — Catalogue stores integer cents and matches SPEC 2
  All five prices are integer cents and stock values are whole numbers, so nothing here violates the spec. The catalogue is a mutable shared object used directly by the cart, which is acceptable for this size.
  Evidence: `src/catalog.js:3-9`
  Do: No change needed.

### src/inventory.js `u5`
`src/inventory.js`

- **f-0018** · note · score 4 · confidence 0.80 · effort xs · correctness — checkStock itself is fine; the defect is its caller passing only the increment; restock is unused
  checkStock(product, qty) correctly rejects qty above stock for the quantity it is given. The line-level breach is reported against cart.js:20 (it should pass the resulting quantity). restock has no caller in the repo (grep) and validates its input correctly.
  Evidence: `src/inventory.js:4-8`, `src/inventory.js:10-16`, `src/cart.js:20`
  Do: No change here; fix the call site in cart.js.

### src/api.js `u6`
`src/api.js`

- **f-0019** · note · score 3 · confidence 0.50 · effort xs · error-handling — sendOrder throws on non-2xx, which satisfies the spec; response and timeout handling are thin
  No SPEC item covers the API. Non-ok responses throw with the status, which the UI turns into a retry message. Two unverified edge cases: res.json() throws on an empty success body, which the UI would report as a failed order even though the server accepted it, and there is no timeout. Confidence is low because the server contract is not in the repo.
  Evidence: `src/api.js:3-9`, `ui/checkout.js:74-76`
  Do: Confirm the API returns a JSON body on success; otherwise parse leniently. Consider an AbortSignal.timeout.

### src/discount.js `u7`
`src/discount.js`

- **f-0023** · note · score 4 · confidence 0.90 · effort xs · correctness — discount.js matches revised SPEC 3: exact, case-sensitive, untrimmed lookup is deliberate
  lookupCode returns CODES[input] for the raw string, so only exactly 'SAVE10' and 'FREESHIP' match, which is what SPEC 3 now requires (partner codes differ only by case). applyDiscount rounds once in integer cents (SPEC 2) and waivesShipping is a plain kind check. CODES[input] also resolves inherited keys such as 'constructor'; traced, rule.kind is then undefined, so nothing changes and it is not a defect. Do not add case-folding or trimming here: it would break SPEC 3.
  Evidence: `src/discount.js:7-10`, `src/discount.js:12-18`, `src/discount.js:20-22`, `SPEC.md:6`
  Do: No change needed. Optionally use Object.hasOwn(CODES, input) to make the exact-match intent explicit.

## Retracted

Retraction is a state, not an erasure — a later pass can reverse any of these.

- `f-0006` (u7) — Discount codes are case-sensitive and not trimmed (SPEC 3) · retracted in pass 1 by the skeptic: Revised SPEC 3 requires codes matched exactly as typed, case-sensitive, no trimming (deliberate: partner codes differ only by case). discount.js:9 does exactly that, so the finding now describes required behaviour and is wrong.

## Deliberation

### Pass 1

- **skeptic** (confidence 0.90) — Compared the revised SPEC.md against the old text item by item. Items 2, 4, 5, 6, 7 and 8 are word-for-word unchanged, so f-0004 (shipping on raw subtotal, totals.js:18), f-0005 (tax on shipping and floored, totals.js:19), f-0001, the stock half of f-0002, and every SPEC 8 finding (f-0008/9/10/13/15) still stand with the same evidence; the source files have mtime 20:35, older than the SPEC edit at 20:39, so the cited lines are unchanged. Two items changed. SPEC 3 now says codes are matched exactly as typed, case-sensitive, no trimming, on purpose. discount.js:9 does CODES[input] on the raw string, which is exactly that, so f-0006 ('case-sensitive and not trimmed') now describes the required behaviour and is a false finding: retract it. SPEC 1 now says 1 to 10 instead of 1 to 99, so every claim that cites the 99 cap (f-0002, f-0003, f-0021's recommendation) is stale and must be corrected rather than kept.
- **builder** (confidence 0.85) — Edits needed. f-0001: add reports/bug-417.md:7 as evidence. The report matches the finding's own repro (3 honey, Remove one once, row says x 2 but price and total stay at 3). One caveat to write down so it is not overclaimed: the report says the customer was billed for 3, but checkout.js:71 sends only sku and qty per line, so what the server charged cannot be derived from this repo. The wrong on-screen price and total are certain; the billed amount is the customer's account. f-0002: replace the 99 cap with 10 and use an example where stock is not the limit (6 + 6 oats = 12, stock 40). f-0003: the upper bound in cart.js:13 is now wrong by itself (qty <= 99 accepts 30 oats, within stock 40, against a cap of 10), alongside the 0 lower bound, so retitle it around both bounds. f-0021: clamp to min(qty, stock, 10). f-0014: its second half, unknown discount codes get no feedback, needs its own finding now, so reduce f-0014 to the email check.
- **dreamer** (confidence 0.80) — The set-level effect of the SPEC 3 change: exact, case-sensitive, untrimmed matching is deliberate, so a shopper who types save10 or pastes SAVE10 with a trailing space gets silently nothing: render() recomputes totals but shows no sign the code did not match (checkout.js:40, :79). Under the old spec that was minor because the code would have matched; under the new one it is the expected failure mode of the required behaviour, so it earns its own finding (error-handling, should) instead of riding along on f-0014. I also looked for anything else the cap of 10 touches: the only place a quantity limit is encoded is cart.js:13, and carts saved to localStorage under the old cap of 99 can hold lines of 11 to 99 that restore through addItem (checkout.js:10-13); that is the reachable path for the bound defect in f-0003. No other file mentions 99, 10 or quantity limits (grep).
- **empath** (confidence 0.80) — Reach x stakes x recoverability. f-0001 now has a real customer behind it (report 417): reach is every shopper who removes an item, stakes are being charged for goods they removed, so confidence goes from 0.95 to 0.99 and severity stays must. f-0003 moves from should to must: with the cap at 10 the unchanged bound lets a line through at up to 99 quantity (or stock) and carts saved under the old cap restore that way, so the breach is reachable by returning shoppers and violates SPEC 1 directly; score 1, confidence 0.9. The new code-feedback finding is should: reach is anyone with a discount code, stakes are a lost 10% discount or shipping fee with no explanation, recoverability is easy once they see the problem, which is exactly what the missing text prevents. f-0021 stays could: it only bites after f-0003 is fixed, and only for returning shoppers with a stale saved line.

Resolution: 1 add, 5 edit, 2 change, 1 delete (plus 21 findings seeded by `ponder grade` before the argument).

### Pass 2

- **skeptic** (confidence 0.90) — Re-read discount.js:7-21 against SPEC 3 line 6. lookupCode returns null for empty input and otherwise CODES[input], so SAVE10 matches only 'SAVE10' and FREESHIP only 'FREESHIP': exact, case-sensitive, untrimmed, as the spec now requires, and one code per order holds because there is a single input. applyDiscount works in integer cents (Math.round of an integer product over 100), satisfying SPEC 2. The one oddity is that CODES[input] also resolves inherited keys such as 'constructor' or '__proto__'; I traced both: rule.kind is undefined, so applyDiscount returns the subtotal and waivesShipping returns false, no behaviour changes, so that is not a defect and I do not write it as one. Re-confirmed that f-0006 stays retracted: nothing in SPEC.md rev 8895d981 asks for normalisation. Re-grepped for 99 and quantity limits: only cart.js:13 encodes one.
- **builder** (confidence 0.85) — The finding for discount.js must say what is right and where, so the file is not graded by absence: lines 7-10 for exact lookup, 12-18 for the integer discount, 20-22 for shipping. It carries one optional hardening hint (Object.hasOwn) labelled as not required. The pass-1 edits to f-0001, f-0002, f-0003, f-0014 and f-0021 each name file, change and a done-check; no further prose edits.
- **dreamer** (confidence 0.75) — Read the revised set once more as a whole. The three spec changes land where expected: SPEC 1 (cap 10) is carried by f-0002 and f-0003, SPEC 3 (exact codes) turned one false finding into one true UX finding (f-0022), and report 417 corroborates f-0001. Nothing else in SPEC items 2, 4 to 8 changed. No uncovered ground that I would defend as new.
- **empath** (confidence 0.80) — A conforming file with a deliberate, spec-backed behaviour is score 4, severity note, and the finding should say so plainly so nobody later 'fixes' the case-sensitivity. Rankings elsewhere hold: f-0001 and f-0003 are must with confidence 0.99 and 0.9, so confidenceFloor stays 0.

Resolution: 1 add.

### Pass 3

- **skeptic** (confidence 0.90) — Re-traced the evidence for each edited finding. f-0001: removeOne at cart.js:34 has no lineTotal update, subtotal reads lineTotal at cart.js:40, the row and total print it at checkout.js:27 and :44, and the payload at checkout.js:71 carries only sku and qty, which is why the billed-for-3 claim stays flagged as not confirmable here. f-0002: isValidQuantity(6) twice passes and the line reaches 12 via cart.js:23. f-0003: addItem('oats-1kg',30) passes cart.js:13 (30 <= 99) and checkStock (30 <= 40), producing a line of 30 against the cap of 10. f-0022: checkout.js:79 only calls render(). f-0006 stays retracted and f-0023 documents why. SPEC items 4 to 8 unchanged so f-0004, f-0005, f-0008 to f-0013, f-0015 hold on the same lines. No retractions.
- **builder** (confidence 0.85) — Re-read the recommendations of the six edited or added findings (f-0001, f-0002, f-0003, f-0014, f-0021, f-0022) and the retained ones: each names a file or line, a concrete change and a done-check. No edits needed.
- **dreamer** (confidence 0.80) — Swept SPEC 1 to 8 again against all 12 files, and the report. SPEC 1: f-0002, f-0003. SPEC 2: format.js, catalog.js and discount.js integer-cent paths conform, only the TAX_RATE float is covered by f-0005. SPEC 3: conforms (f-0023) with feedback gap f-0022. SPEC 4: f-0004. SPEC 5: f-0005. SPEC 6: f-0002. SPEC 7: f-0001. SPEC 8: f-0008, f-0009, f-0010, f-0013, f-0015. No uncovered behaviour that I would defend as new ground.
- **empath** (confidence 0.80) — Re-ranked the live must findings by reach x stakes x recoverability: pricing (f-0001, f-0002, f-0003, f-0004, f-0005) hits every order or every returning shopper with an old saved basket, and accessibility (f-0008, f-0009, f-0010, f-0015) blocks assistive-technology users from ordering. All 9 live musts have confidence 0.9 or higher, so confidenceFloor is 0. Shoulds and coulds keep their levels.

Resolution: no deltas.

## Ledger

31 deltas across 3 passes: 23 add, 5 edit, 2 change, 1 delete.

| Pass | Deltas | Perspectives |
|---:|---|---|
| 1 | 22 add, 5 edit, 2 change, 1 delete | builder, dreamer, empath, skeptic |
| 2 | 1 add | dreamer |
| 3 | no deltas | — |

The full append-only record is `ledger.jsonl`.

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
