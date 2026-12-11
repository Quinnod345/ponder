// rev 6ebf3c8c
const formatter = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

// Amounts are integer cents everywhere. Dividing by 100 here only affects the display string.
export function formatCents(cents) {
  return formatter.format(cents / 100);
}
// rev 730ca713
