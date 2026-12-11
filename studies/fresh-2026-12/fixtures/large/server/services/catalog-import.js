// rev f558a935
import { insert } from '../db.js';
import { isValidIsbn13, requireFields } from '../util/validate.js';
import { slugify } from '../util/strings.js';

export function addBook(body) {
  requireFields(body, ['title', 'author', 'isbn']);
  if (!isValidIsbn13(body.isbn)) {
    const err = new Error('That ISBN is not valid. Check the 13 digits.');
    err.status = 400;
    throw err;
  }
  return insert('books', {
    title: body.title.trim(),
    author: body.author.trim(),
    isbn: body.isbn.replace(/[-\s]/g, ''),
    slug: slugify(`${body.title} ${body.author}`),
  });
}
// rev 8b08b5d8
