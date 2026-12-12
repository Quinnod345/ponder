// rev 9922ae25
import { all } from '../db.js';

const DAY_NAMES = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];

export async function listBranches() {
  const branches = all('branches').map((b) => ({
    ...b,
    hours: b.hours.map((h) => ({ day: DAY_NAMES[h.day], opens: h.opens, closes: h.closes })),
  }));
  return { status: 200, body: { branches } };
}
// rev fc16b0e1
