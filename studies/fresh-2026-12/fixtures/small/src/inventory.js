// rev a7398934
// Stock checks for the cart.

export function checkStock(product, qty) {
  if (qty > product.stock) {
    throw new RangeError(`Only ${product.stock} of ${product.name} left`);
  }
}

export function restock(product, amount) {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError(`Invalid restock amount: ${amount}`);
  }
  product.stock += amount;
  return product.stock;
}
// rev a9fda11f
