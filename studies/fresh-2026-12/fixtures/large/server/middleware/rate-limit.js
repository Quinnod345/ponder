// rev a5ad190d
import { config } from '../config.js';

const WINDOW_MS = 60 * 1000;
const clients = new Map();

export function rateLimit(req) {
  const now = Date.now();
  let entry = clients.get(req.ip);
  if (!entry) {
    entry = { start: now, count: 0 };
    clients.set(req.ip, entry);
  }
  if (now - entry.start > WINDOW_MS) {
    entry.start = now;
    entry.count = 0;
  }
  entry.count += 1;
  if (entry.count > config.requestsPerMinute) {
    return { status: 429, body: { error: 'Too many requests. Try again in a minute.' } };
  }
  return null;
}
// rev 37a2361c
