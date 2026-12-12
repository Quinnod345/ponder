// rev ab4805eb
export const DAY_MS = 24 * 60 * 60 * 1000;

// All due dates are stored as UTC instants, so day arithmetic uses UTC on purpose.
export function startOfDayUTC(date) {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

export function addDays(date, days) {
  return new Date(date.getTime() + days * DAY_MS);
}

export function isBefore(a, b) {
  return a.getTime() < b.getTime();
}
// rev 535b0ce9
