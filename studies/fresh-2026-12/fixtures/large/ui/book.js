// rev 2d38180c
import { renderHeader } from './components/header.js';
import { openDialog } from './modal.js';

renderHeader(document.getElementById('site-header'));

const id = new URLSearchParams(location.search).get('id');

async function load() {
  const res = await fetch(`/api/books/${encodeURIComponent(id)}`);
  if (!res.ok) {
    document.getElementById('title').textContent = 'Book not found';
    return;
  }
  const book = await res.json();
  document.title = `${book.title} · Greenfield Library`;
  document.getElementById('title').textContent = book.title;
  document.getElementById('author').textContent = `by ${book.author}`;
  document.getElementById('availability').textContent = `${book.available} of ${book.copies} copies available`;
}

async function placeHold() {
  const res = await fetch('/api/holds', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-session': localStorage.getItem('session') || '' },
    body: JSON.stringify({ bookId: id }),
  });
  const body = await res.json();
  openDialog(res.ok ? `Hold placed. You are number ${body.position} in the queue.` : body.error);
}

document.getElementById('place-hold').addEventListener('click', placeHold);
load();
// rev fcff0139
