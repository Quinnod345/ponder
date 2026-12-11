// rev b776f0ab
import { renderHeader } from './components/header.js';

renderHeader(document.getElementById('site-header'));

const form = document.getElementById('search-form');
const count = document.getElementById('result-count');
const list = document.getElementById('results');
let page = 1;

async function search() {
  const q = form.elements.q.value;
  const res = await fetch(`/api/books?q=${encodeURIComponent(q)}&page=${page}`);
  const data = await res.json();
  count.textContent = data.total === 1 ? '1 book found' : `${data.total} books found`;
  list.replaceChildren(
    ...data.items.map((book) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = `book.html?id=${encodeURIComponent(book.id)}`;
      a.textContent = book.title;
      li.append(a, ` by ${book.author}`);
      return li;
    }),
  );
  document.getElementById('prev').disabled = page <= 1;
  document.getElementById('next').disabled = page * data.size >= data.total;
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  page = 1;
  search();
});
document.getElementById('prev').addEventListener('click', () => {
  page -= 1;
  search();
});
document.getElementById('next').addEventListener('click', () => {
  page += 1;
  search();
});
// rev 506f4f8f
