// rev a8798e03
import { where, get } from '../db.js';
import { config } from '../config.js';
import { addDays, startOfDayUTC } from '../util/dates.js';
import { log } from '../util/log.js';

export async function sendEmail(to, subject, text) {
  // Delivery goes through the mail relay in production; here we only log it.
  log.info('email', { to, subject, length: text.length });
}

export async function sendDueReminders(now = new Date()) {
  const target = startOfDayUTC(addDays(now, config.reminderDaysBefore)).getTime();
  const due = where('loans', (l) => !l.returnedAt && startOfDayUTC(new Date(l.dueAt)).getTime() === target);
  let sent = 0;
  due.forEach(async (loan) => {
    const member = get('members', loan.memberId);
    await sendEmail(member.email, 'Your library book is due soon', `"${loan.title}" is due in two days.`);
    sent += 1;
  });
  return { sent };
}
// rev 751b5a98
