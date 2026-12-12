// rev 13059e2a
import { config } from '../config.js';
import { DAY_MS } from '../util/dates.js';

export function fineFor(loan, returnedAt) {
  const lateMs = returnedAt.getTime() - new Date(loan.dueAt).getTime();
  if (lateMs <= 0) return 0;
  const daysLate = Math.ceil(lateMs / DAY_MS);
  return Math.min(daysLate * config.finePerDayCents, config.fineCapCents);
}
// rev fb1b77aa
