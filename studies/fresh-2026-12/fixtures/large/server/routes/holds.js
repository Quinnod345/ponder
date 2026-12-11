// rev e5c31029
import { get, insert, where } from '../db.js';

export async function placeHold(req) {
  const book = get('books', req.body.bookId);
  if (!book) return { status: 404, body: { error: 'No such book.' } };
  const existing = where('holds', (h) => h.bookId === book.id && h.memberId === req.user.id && !h.filledAt);
  if (existing.length) return { status: 409, body: { error: 'You already have a hold on this book.' } };
  const hold = insert('holds', { bookId: book.id, memberId: req.user.id, createdAt: new Date().toISOString() });
  return { status: 201, body: { ...hold, position: queueFor(book.id).indexOf(hold.id) + 1 } };
}

// The order in which waiting holds are filled.
export function queueFor(bookId) {
  return where('holds', (h) => h.bookId === bookId && !h.filledAt)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
    .map((h) => h.id);
}

export async function nextHolder(req) {
  const [first] = queueFor(req.params.bookId);
  return { status: 200, body: { holdId: first ?? null } };
}
// rev a85a81d8
