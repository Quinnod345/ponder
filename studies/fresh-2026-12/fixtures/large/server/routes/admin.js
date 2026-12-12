// rev 1fe67fd4
import { all } from '../db.js';
import { addBook } from '../services/catalog-import.js';
import { sendDueReminders } from '../services/notify.js';

export async function createBook(req) {
  return { status: 201, body: addBook(req.body) };
}

export async function overdueReport() {
  const now = new Date();
  const overdue = all('loans').filter((l) => !l.returnedAt && new Date(l.dueAt) < now);
  return { status: 200, body: { overdue } };
}

export async function runReminders() {
  return { status: 200, body: await sendDueReminders() };
}
// rev 4dac5dbe
