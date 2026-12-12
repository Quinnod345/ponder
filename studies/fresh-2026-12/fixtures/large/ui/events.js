// rev 41e08b2d
import { renderHeader } from './components/header.js';
import { openDialog } from './modal.js';

renderHeader(document.getElementById('site-header'));

const when = new Intl.DateTimeFormat(undefined, { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });

async function load() {
  const res = await fetch('/api/events');
  const { events } = await res.json();
  document.getElementById('events').replaceChildren(
    ...events.map((event) => {
      const li = document.createElement('li');
      const heading = document.createElement('h2');
      heading.textContent = event.title;
      const time = document.createElement('p');
      time.textContent = when.format(new Date(event.startsAt));
      const join = document.createElement('button');
      join.type = 'button';
      join.textContent = `Register for ${event.title}`;
      join.addEventListener('click', async () => {
        const r = await fetch(`/api/events/${event.id}/register`, {
          method: 'POST',
          headers: { 'x-session': localStorage.getItem('session') || '' },
        });
        const body = await r.json();
        openDialog(r.ok ? "You're registered." : body.error);
      });
      li.append(heading, time, join);
      return li;
    }),
  );
}

load();
// rev b1584a29
