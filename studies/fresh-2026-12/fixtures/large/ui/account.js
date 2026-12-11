// rev c3b78bf0
import { renderHeader } from './components/header.js';
import { openDialog } from './modal.js';

renderHeader(document.getElementById('site-header'));

const headers = () => ({ 'Content-Type': 'application/json', 'x-session': localStorage.getItem('session') || '' });

function dueLabel(loan) {
  const due = new Date(loan.dueAt);
  return due.toLocaleDateString(undefined, { day: 'numeric', month: 'long', timeZone: 'UTC' });
}

async function loadLoans() {
  const res = await fetch('/api/loans', { headers: headers() });
  const { loans } = await res.json();
  const now = new Date();
  document.getElementById('loans').replaceChildren(
    ...loans.map((loan) => {
      const li = document.createElement('li');
      const overdue = new Date(loan.dueAt) < now;
      li.className = overdue ? 'loan loan--overdue' : 'loan';
      li.textContent = `${loan.title}, due ${dueLabel(loan)}`;
      const renew = document.createElement('button');
      renew.type = 'button';
      renew.textContent = `Renew ${loan.title}`;
      renew.addEventListener('click', async () => {
        const r = await fetch(`/api/loans/${loan.id}/renew`, { method: 'POST', headers: headers() });
        const body = await r.json();
        openDialog(r.ok ? 'Renewed.' : body.error);
        loadLoans();
      });
      li.append(' ', renew);
      return li;
    }),
  );
}

document.getElementById('profile').addEventListener('submit', async (event) => {
  event.preventDefault();
  const displayName = event.target.elements.displayName.value;
  const res = await fetch('/api/me', { method: 'PATCH', headers: headers(), body: JSON.stringify({ displayName }) });
  openDialog(res.ok ? 'Saved.' : 'Could not save your name.');
});

loadLoans();
// rev ddaccaf6
