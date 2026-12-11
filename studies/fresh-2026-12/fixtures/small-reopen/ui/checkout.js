// rev 9f3a3dfb
import { createCart, addItem, removeOne } from '../src/cart.js';
import { orderTotals } from '../src/totals.js';
import { formatCents } from '../src/format.js';
import { saveCart, loadLines } from '../src/storage.js';
import { sendOrder } from '../src/api.js';
import { CATALOG } from '../src/catalog.js';

const cart = createCart(CATALOG);
for (const { sku, qty } of loadLines()) {
  try {
    addItem(cart, sku, qty);
  } catch {
    // Skip saved lines that are no longer valid (product gone or out of stock).
  }
}

const form = document.getElementById('checkout');
const status = document.getElementById('status');

function render() {
  const list = document.getElementById('lines');
  list.replaceChildren(
    ...cart.lines.map((line) => {
      const product = CATALOG[line.sku];
      const li = document.createElement('li');
      li.textContent = `${product.name} × ${line.qty} — ${formatCents(line.lineTotal)}`;
      const less = document.createElement('button');
      less.type = 'button';
      less.className = 'icon-button';
      less.innerHTML = '<svg viewBox="0 0 16 16" width="16" height="16"><path d="M3 8h10" stroke="currentColor" stroke-width="2"/></svg>';
      less.addEventListener('click', () => {
        removeOne(cart, line.sku);
        saveCart(cart);
        render();
      });
      li.append(' ', less);
      return li;
    }),
  );
  const t = orderTotals(cart, form.elements.code.value);
  document.getElementById('subtotal').textContent = formatCents(t.discounted);
  document.getElementById('shipping').textContent = formatCents(t.shipping);
  document.getElementById('tax').textContent = formatCents(t.tax);
  document.getElementById('total').textContent = formatCents(t.total);
}

function showError(field) {
  field.classList.add('invalid');
}

function clearErrors() {
  for (const el of form.querySelectorAll('.invalid')) el.classList.remove('invalid');
}

async function submitOrder() {
  clearErrors();
  let ok = true;
  for (const field of [form.elements.name, form.elements.email]) {
    const value = field.value.trim();
    if (!value || (field.type === 'email' && !value.includes('@'))) {
      showError(field);
      ok = false;
    }
  }
  if (!ok) return;
  try {
    await sendOrder({
      name: form.elements.name.value.trim(),
      email: form.elements.email.value.trim(),
      code: form.elements.code.value,
      lines: cart.lines.map(({ sku, qty }) => ({ sku, qty })),
    });
    status.textContent = 'Thanks! Your order is on its way.';
  } catch {
    status.textContent = "We couldn't place your order. Please try again.";
  }
}

form.elements.code.addEventListener('input', render);
document.querySelector('.place-order').addEventListener('click', submitOrder);
render();
// rev 68d33cea
