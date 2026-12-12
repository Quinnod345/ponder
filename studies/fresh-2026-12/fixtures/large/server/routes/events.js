// rev 5efc3b22
import { all, get, insert, where } from '../db.js';

export async function listEvents() {
  const upcoming = all('events')
    .filter((e) => new Date(e.startsAt) > new Date())
    .sort((a, b) => b.startsAt.localeCompare(a.startsAt));
  return { status: 200, body: { events: upcoming } };
}

export async function register(req) {
  const event = get('events', req.params.id);
  if (!event) return { status: 404, body: { error: 'No such event.' } };
  const taken = where('registrations', (r) => r.eventId === event.id).length;
  if (taken >= event.capacity) return { status: 409, body: { error: 'This event is full.' } };
  const registration = insert('registrations', { eventId: event.id, memberId: req.user.id });
  return { status: 201, body: registration };
}
// rev 49f13197
