// rev 0849eef9
import { all } from '../db.js';

export function searchBooks(query) {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  return all('books').filter((book) => book.title.includes(q) || book.author.includes(q));
}
// rev e4eaedb4
