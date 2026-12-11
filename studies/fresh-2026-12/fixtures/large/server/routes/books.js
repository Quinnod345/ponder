// rev f9526ec9
import { get } from '../db.js';
import { config } from '../config.js';
import { searchBooks } from '../services/search.js';
import { availableCopies, totalCopies } from '../services/availability.js';
import { clampInt } from '../util/validate.js';

export async function listBooks(req) {
  const page = clampInt(req.query.page, 1, 10_000, 1);
  const size = clampInt(req.query.size, 1, config.pageSizeMax, config.pageSizeDefault);
  const results = searchBooks(req.query.q || '');
  const items = results.slice(page * size, page * size + size);
  return { status: 200, body: { page, size, total: results.length, items } };
}

export async function getBook(req) {
  const book = get('books', req.params.id);
  if (!book) return { status: 404, body: { error: 'No such book.' } };
  return {
    status: 200,
    body: { ...book, available: availableCopies(book.id), copies: totalCopies(book.id) },
  };
}
// rev 61f486f4
