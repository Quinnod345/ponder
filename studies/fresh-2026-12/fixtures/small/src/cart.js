// rev e7f146ae
import { checkStock } from './inventory.js';

export function createCart(catalog) {
  return { catalog, lines: [] };
}

function findLine(cart, sku) {
  return cart.lines.find((line) => line.sku === sku);
}

export function isValidQuantity(qty) {
  return Number.isInteger(qty) && qty >= 0 && qty <= 99;
}

export function addItem(cart, sku, qty) {
  if (!isValidQuantity(qty)) throw new RangeError(`Invalid quantity: ${qty}`);
  const product = cart.catalog[sku];
  if (product == null) throw new Error(`Unknown product: ${sku}`);
  checkStock(product, qty);
  const line = findLine(cart, sku);
  if (line) {
    line.qty += qty;
    line.lineTotal = line.qty * product.priceCents;
  } else {
    cart.lines.push({ sku, qty, lineTotal: qty * product.priceCents });
  }
  return cart;
}

export function removeOne(cart, sku) {
  const line = findLine(cart, sku);
  if (!line) return cart;
  line.qty -= 1;
  if (line.qty === 0) cart.lines = cart.lines.filter((l) => l !== line);
  return cart;
}

export function subtotal(cart) {
  return cart.lines.reduce((sum, line) => sum + line.lineTotal, 0);
}
// rev efec6c58
