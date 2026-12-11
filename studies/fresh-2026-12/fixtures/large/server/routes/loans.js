// rev 63ae9e7d
import { get, insert, update, where } from '../db.js';
import { config } from '../config.js';
import { addDays } from '../util/dates.js';
import { fineFor } from '../services/fines.js';

export async function checkout(req) {
  const copy = get('copies', req.body.copyId);
  if (!copy || copy.state !== 'shelf') return { status: 409, body: { error: 'That copy is not on the shelf.' } };
  const now = new Date();
  const loan = insert('loans', {
    copyId: copy.id,
    memberId: req.user.id,
    title: get('books', copy.bookId).title,
    loanedAt: now.toISOString(),
    dueAt: addDays(now, config.loanDays).toISOString(),
    renewals: 0,
  });
  update('copies', copy.id, { state: 'loaned' });
  return { status: 201, body: loan };
}

export async function renew(req) {
  const loan = get('loans', req.params.id);
  if (!loan || loan.memberId !== req.user.id) return { status: 404, body: { error: 'No such loan.' } };
  const now = new Date();
  const due = new Date(loan.dueAt);
  if (loan.renewals >= config.maxRenewals) {
    return { status: 409, body: { error: 'This loan has already been renewed.' } };
  }
  if (due > now) {
    return { status: 409, body: { error: 'Overdue loans cannot be renewed.' } };
  }
  const updated = update('loans', loan.id, {
    dueAt: addDays(due, config.loanDays).toISOString(),
    renewals: loan.renewals + 1,
  });
  return { status: 200, body: updated };
}

export async function giveBack(req) {
  const loan = get('loans', req.params.id);
  if (!loan || loan.returnedAt) return { status: 404, body: { error: 'No open loan with that id.' } };
  const returnedAt = new Date();
  const fineCents = fineFor(loan, returnedAt);
  update('loans', loan.id, { returnedAt: returnedAt.toISOString(), fineCents });
  update('copies', loan.copyId, { state: 'shelf' });
  return { status: 200, body: { ...loan, returnedAt, fineCents } };
}

export async function myLoans(req) {
  const loans = where('loans', (l) => l.memberId === req.user.id && !l.returnedAt);
  return { status: 200, body: { loans } };
}
// rev 0fb0ef7d
