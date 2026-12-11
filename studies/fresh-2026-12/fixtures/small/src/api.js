// rev 920758bd
export async function sendOrder(order) {
  const res = await fetch('/api/orders', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(order),
  });
  if (!res.ok) throw new Error(`Order failed (${res.status})`);
  return res.json();
}
// rev e6a5b2d0
