// rev 69f4a98a
const KEY = 'pantry.cart.v1';

export function saveCart(cart) {
  try {
    const lines = cart.lines.map(({ sku, qty }) => ({ sku, qty }));
    localStorage.setItem(KEY, JSON.stringify(lines));
  } catch {
    // Storage can be unavailable (private browsing, full quota). The cart still works in memory.
  }
}

export function loadLines() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
// rev 98797ec2
