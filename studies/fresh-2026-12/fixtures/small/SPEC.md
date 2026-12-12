<!-- rev 31d331da -->
# Pantry checkout: requirements

1. **Quantities.** Each cart line has a whole-number quantity from 1 to 99.
2. **Money.** Prices and totals are integer cents. Never store or add dollar floats.
3. **Discount codes.** `SAVE10` takes 10% off the subtotal. `FREESHIP` waives shipping. Codes are matched case-insensitively, ignoring spaces before and after. One code per order.
4. **Shipping.** Free when the discounted subtotal is $50.00 or more; otherwise $5.99.
5. **Tax.** 8% of the discounted subtotal, rounded half-up to the cent. Shipping is not taxed.
6. **Stock.** A cart line never holds more than the quantity in stock, however the items were added.
7. **Removing items.** "Remove one" lowers a line's quantity by one, and the prices and totals follow.
8. **Checkout form.** Every field has a visible label. Errors are explained in text next to the field and announced to screen reader users. Everything works with the keyboard alone, and keyboard focus is always visible.
<!-- rev 52b11990 -->
