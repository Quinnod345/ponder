// rev b63da03c
import { subtotal } from './cart.js';
import { applyDiscount, waivesShipping } from './discount.js';

export const SHIPPING_CENTS = 599;
export const FREE_SHIPPING_FROM_CENTS = 5000;
export const TAX_RATE = 0.08;

export function shippingFor(discountedCents, code) {
  if (waivesShipping(code)) return 0;
  return discountedCents > FREE_SHIPPING_FROM_CENTS ? 0 : SHIPPING_CENTS;
}

export function orderTotals(cart, code) {
  if (cart.lines.length === 0) return { subtotal: 0, discounted: 0, shipping: 0, tax: 0, total: 0 };
  const raw = subtotal(cart);
  const discounted = applyDiscount(raw, code);
  const shipping = shippingFor(discounted, code);
  const tax = Math.floor(discounted * TAX_RATE);
  return { subtotal: raw, discounted, shipping, tax, total: discounted + shipping + tax };
}
// rev 7dd79405
