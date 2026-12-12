# Apply plan — Checkout correctness and accessibility

`checkout-correctness-and-accessibility-2026-12-12` · lens **code** · 23 open findings at severity **could** or above · generated 2026-12-12T02:06:03.549Z

Work top to bottom. Ponder does not edit source — this plan is the handoff.

## 1. src/cart.js `u4`
`src/cart.js`

- [ ] **f-0004 · must · score 1 · effort s** — Zero is accepted as a line quantity
      Adding zero creates a cart line. Removing one then leaves a quantity of −1 because removal only drops a line that reaches exactly zero.
      Evidence: `src/cart.js:12-17`, `src/cart.js:26-26`, `src/cart.js:34-35`, `SPEC.md:4-4`
      Do: Reject an addition below one before creating or changing a line.
- [ ] **f-0005 · must · score 1 · effort s** — Repeated additions can exceed available stock
      Eight coffees followed by one more produce a nine-unit line against stock of eight. The stock check only sees the increment.
      Evidence: `src/cart.js:20-24`, `src/inventory.js:4-7`, `src/catalog.js:6-6`, `SPEC.md:9-9`
      Do: Check the proposed line quantity against stock before committing it.
- [ ] **f-0006 · must · score 1 · effort s** — Repeated additions can exceed 99 even with sufficient stock
      With oats restocked to 120, adding 99 and then one produces a line of 100. The maximum applies only to each increment.
      Evidence: `src/cart.js:12-23`, `src/inventory.js:10-15`, `SPEC.md:4-4`
      Do: Validate the resulting line quantity against the 99-unit limit before changing it.
- [ ] **f-0007 · must · score 1 · effort s** — Removing one unit leaves the old price on a surviving line
      Removing one of two $3.99 oats leaves one oat with a $7.98 line total. Both the displayed line and the subtotal use that stale value.
      Evidence: `src/cart.js:31-40`, `ui/checkout.js:27-34`, `SPEC.md:10-10`
      Do: Recompute the surviving line total from its updated quantity and unit price.
- [ ] **f-0008 · should · score 2 · effort s** — An inherited catalogue key can turn the order total into NaN
      A saved line with SKU constructor and quantity one passes the product and stock checks. Its missing price produces NaN, which propagates to the order summary.
      Evidence: `src/cart.js:18-26`, `src/catalog.js:3-9`, `src/inventory.js:4-7`, `ui/checkout.js:10-14`, `src/format.js:4-7`
      Do: Require a string SKU naming an own catalogue entry before accepting a line.

## 2. src/discount.js `u6`
`src/discount.js`

- [ ] **f-0010 · must · score 1 · effort s** — Discount codes reject valid case and spacing variants
      Both discount paths use the unmodified input as a key. Typing “ save10 ” or “ freeship ” loses the benefit promised by the specification.
      Evidence: `src/discount.js:7-14`, `src/discount.js:20-21`, `SPEC.md:6-6`
      Do: Trim and uppercase the code once for both rule lookups.

## 3. src/storage.js `u9`
`src/storage.js`

- [ ] **f-0013 · must · score 1 · effort s** — Malformed saved cart data can stop checkout from initializing
      Valid JSON such as null, {} or [null] escapes the storage fallback. The checkout iterator or its destructuring throws before the per-line catch, so rendering and event setup never run.
      Evidence: `src/storage.js:13-19`, `ui/checkout.js:9-16`, `ui/checkout.js:79-81`
      Do: Validate the array and its entries before destructuring, preserving any usable entries.

## 4. src/totals.js `u10`
`src/totals.js`

- [ ] **f-0014 · must · score 1 · effort s** — Shipping eligibility uses the pre-discount subtotal
      Six honeys cost $50.94 and fall to $45.85 with SAVE10. Checkout still waives the $5.99 shipping charge.
      Evidence: `src/totals.js:16-19`, `src/catalog.js:4-4`, `SPEC.md:7-7`
      Do: Pass the discounted subtotal into shippingFor.
- [ ] **f-0015 · must · score 1 · effort s** — Shipping is included in the taxable amount
      One $3.99 oats with $5.99 shipping shows $0.79 tax. Tax on the merchandise alone is $0.32.
      Evidence: `src/totals.js:18-20`, `SPEC.md:8-8`
      Do: Compute tax from the discounted merchandise subtotal alone.
- [ ] **f-0016 · must · score 1 · effort s** — Tax is rounded down when the fraction should round up
      With FREESHIP, one $3.99 oats incurs 31.92 cents of tax. Checkout reports 31 cents instead of 32, even with shipping entirely removed.
      Evidence: `src/totals.js:7-7`, `src/totals.js:19-19`, `SPEC.md:8-8`
      Do: Round the tax half-up to the nearest cent.

## 5. ui/checkout.html `u11`
`ui/checkout.html`

- [ ] **f-0017 · must · score 1 · effort s** — The email field loses its only visible prompt while typing
      The email input has a placeholder and no persistent visible label. After typing or autofill the shopper can no longer see what the field asks for.
      Evidence: `ui/checkout.html:30-36`, `SPEC.md:11-11`
      Do: Add a visible label associated with the email input.
- [ ] **f-0018 · must · score 1 · effort s** — Keyboard users cannot activate Place order
      Place order is a div with only a click listener. It is outside the tab sequence and the form has no submit button or submit handler.
      Evidence: `ui/checkout.html:28-39`, `ui/checkout.js:79-81`, `SPEC.md:11-11`
      Do: Use a native submit button and handle the form submit event.
- [ ] **f-0029 · could · score 2 · effort xs** — The form does not identify which fields are required visually
      Name and email are required and discount code is optional, but the visible field prompts do not communicate that distinction before the shopper submits.
      Evidence: `ui/checkout.html:28-36`, `ui/styles.css:27-42`
      Do: Identify required fields visibly or label the discount code as optional with a form-wide required-field instruction.

## 6. ui/checkout.js `u12`
`ui/checkout.js`

- [ ] **f-0019 · must · score 1 · effort s** — Field errors are only a border color and are never announced
      Invalid submission adds a CSS class and returns. There is no adjacent explanation, programmatic invalid state, or screen-reader notification. The status region is updated only after a network request.
      Evidence: `ui/checkout.js:47-65`, `ui/checkout.js:73-75`, `ui/styles.css:40-42`, `ui/checkout.html:28-39`, `SPEC.md:11-11`
      Do: Provide associated inline error text, set aria-invalid, and announce the validation result.
- [ ] **f-0023 · must · score 1 · effort s** — The same basket can be submitted repeatedly
      A second click before the first response sends another POST. After success the action remains enabled and both the cart and saved lines still represent the submitted basket.
      Evidence: `ui/checkout.js:55-75`, `ui/checkout.js:79-80`, `src/api.js:2-7`
      Do: Guard pending submissions and transition the basket out of its orderable state once accepted.
- [ ] **f-0021 · should · score 2 · effort s** — Removing an item discards keyboard focus
      The click handler rebuilds the whole list, detaching the focused button even when the same item still has units. Repeated keyboard removal requires navigating back to the list.
      Evidence: `ui/checkout.js:21-34`, `ui/checkout.js:36-39`
      Do: Preserve the active button or move focus to a surviving row action, with a fallback when the basket becomes empty.
- [ ] **f-0022 · should · score 2 · effort s** — Malformed email addresses can be submitted
      The form disables native validation, and the custom check accepts any nonblank value containing @, including two @ signs or a missing domain.
      Evidence: `ui/checkout.html:28-33`, `ui/checkout.js:58-72`
      Do: Use the email input validity state and surface its error next to the field.
- [ ] **f-0024 · should · score 2 · effort s** — An empty basket appears orderable for $0.00
      On a fresh visit or after the last removal, the summary has no item rows or empty-state message, shipping is forced to zero, and valid contact fields allow a POST with an empty lines array.
      Evidence: `ui/checkout.html:17-25`, `ui/checkout.js:23-25`, `ui/checkout.js:55-72`, `src/totals.js:14-15`, `SPEC.md:7-7`
      Do: Show an explicit empty state and prevent submission until the basket has an item.
- [ ] **f-0025 · should · score 2 · effort s** — The discount field gives no feedback on whether a code applied
      An unknown code leaves totals unchanged and is forwarded in the order. A valid code updates ordinary summary text above the form, with no announcement of the discount or new total.
      Evidence: `ui/checkout.html:17-25`, `ui/checkout.html:35-39`, `ui/checkout.js:40-44`, `ui/checkout.js:67-72`, `ui/checkout.js:79-80`, `src/discount.js:7-14`
      Do: Provide visible and announced feedback after code entry, including the result and any change in the total.
- [ ] **f-0026 · should · score 2 · effort s** — Unavailable saved items disappear without an explanation
      When a saved SKU is gone or its requested quantity exceeds stock, checkout catches the error and silently drops the entire line. The shopper sees a different basket on return without being told what changed.
      Evidence: `ui/checkout.js:9-16`, `src/cart.js:17-20`, `src/inventory.js:4-7`
      Do: Tell the shopper which saved lines could not be restored and why.
- [ ] **f-0028 · should · score 2 · effort s** — A later attempt can display the previous order result
      After a successful submission, clearing a required field and trying again leaves the old success message visible beside the invalid form. A retry after a network failure likewise leaves the previous failure visible throughout the pending request.
      Evidence: `ui/checkout.js:51-66`, `ui/checkout.js:73-75`
      Do: Clear obsolete outcomes when the order changes and announce the current attempt's validation or pending state.

## 7. ui/styles.css `u14`
`ui/styles.css`

- [ ] **f-0020 · must · score 1 · effort s** — Keyboard focus is invisible on Remove one
      The global focus rule suppresses the outline on every control. Only inputs receive a replacement indicator, so the basket buttons lose their visible keyboard focus.
      Evidence: `ui/styles.css:44-50`, `ui/checkout.js:28-31`, `SPEC.md:11-11`
      Do: Restore the native focus ring or supply a visible focus-visible style on every interactive control.

## 8. src/api.js `u3`
`src/api.js`

- [ ] **f-0003 · should · score 2 · effort s** — A successful order with an empty response is shown as failed
      An HTTP 204 passes the success check, then res.json() throws. Checkout tells the shopper to retry an order the server already accepted.
      Evidence: `src/api.js:8-9`, `ui/checkout.js:67-75`
      Do: Handle bodyless success explicitly. The checkout caller only needs to know that the request succeeded.

## Shape of the work

8 files · 23 findings · effort 1×xs, 22×s

---

*Generated by [Ponder](https://github.com/Quinnod345/ponder) — AI that knows when to speak, and when to shut up.*
