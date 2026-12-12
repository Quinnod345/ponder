// rev bdb1698e
// Display helpers. Everything arrives as integer cents.

export function formatCents(cents) {
  const sign = cents < 0 ? '-' : '';
  const abs = Math.abs(cents);
  return `${sign}$${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, '0')}`;
}

export function pluralize(count, one, many) {
  return `${count} ${count === 1 ? one : many}`;
}
// rev 32f799a4
