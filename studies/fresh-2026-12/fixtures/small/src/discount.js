// rev 3e572df1
const CODES = {
  SAVE10: { kind: 'percent', pct: 10 },
  FREESHIP: { kind: 'shipping' },
};

export function lookupCode(input) {
  if (!input) return null;
  return CODES[input] ?? null;
}

export function applyDiscount(subtotalCents, code) {
  const rule = lookupCode(code);
  if (!rule || rule.kind !== 'percent') return subtotalCents;
  // Work in cents and round once, so the discount is always a whole number of cents.
  const off = Math.round((subtotalCents * rule.pct) / 100);
  return subtotalCents - off;
}

export function waivesShipping(code) {
  return lookupCode(code)?.kind === 'shipping';
}
// rev 9d8f53ec
