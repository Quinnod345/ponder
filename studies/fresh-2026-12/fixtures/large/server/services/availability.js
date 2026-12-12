// rev 4dd78309
import { where } from '../db.js';

// Copy states: 'shelf', 'loaned', 'hold-shelf', 'repair'.
export function availableCopies(bookId) {
  return where('copies', (c) => c.bookId === bookId && (c.state === 'shelf' || c.state === 'hold-shelf')).length;
}

export function totalCopies(bookId) {
  return where('copies', (c) => c.bookId === bookId && c.state !== 'repair').length;
}
// rev a6147b17
