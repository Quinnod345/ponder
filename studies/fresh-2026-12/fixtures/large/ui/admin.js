// rev c7e1ba49
import { renderHeader } from './components/header.js';
import { openDialog } from './modal.js';

renderHeader(document.getElementById('site-header'));

const headers = () => ({ 'Content-Type': 'application/json', 'x-session': localStorage.getItem('session') || '' });

async function loadOverdue() {
  const res = await fetch('/api/admin/overdue', { headers: headers() });
  const { overdue } = await res.json();
  document.getElementById('overdue-rows').replaceChildren(
    ...overdue.map((loan) => {
      const tr = document.createElement('tr');
      for (const value of [loan.title, loan.memberId, new Date(loan.dueAt).toLocaleDateString()]) {
        const td = document.createElement('td');
        td.textContent = value;
        tr.append(td);
      }
      return tr;
    }),
  );
}

document.getElementById('add-book').addEventListener('submit', async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  const res = await fetch('/api/admin/books', { method: 'POST', headers: headers(), body: JSON.stringify(data) });
  const body = await res.json();
  openDialog(res.ok ? `Added "${body.title}".` : body.error);
});

document.getElementById('send-reminders').addEventListener('click', async () => {
  const res = await fetch('/api/admin/reminders', { method: 'POST', headers: headers() });
  const body = await res.json();
  openDialog(res.ok ? `Sent ${body.sent} reminders.` : body.error);
});

loadOverdue();
// rev 6b7a1db2
