// rev ef026e9e
import http from 'node:http';
import { config } from './config.js';
import { log } from './util/log.js';
import { rateLimit } from './middleware/rate-limit.js';
import { loadUser, requireMember, requireStaff } from './middleware/auth.js';
import { toResponse } from './middleware/errors.js';
import * as books from './routes/books.js';
import * as loans from './routes/loans.js';
import * as holds from './routes/holds.js';
import * as members from './routes/members.js';
import * as events from './routes/events.js';
import * as branches from './routes/branches.js';
import * as admin from './routes/admin.js';
import { health } from './routes/health.js';

// [method, pattern, guards, handler]
const routes = [
  ['GET', '/api/health', [], health],
  ['GET', '/api/books', [], books.listBooks],
  ['GET', '/api/books/:id', [], books.getBook],
  ['GET', '/api/branches', [], branches.listBranches],
  ['GET', '/api/events', [], events.listEvents],
  ['POST', '/api/events/:id/register', [requireMember], events.register],
  ['GET', '/api/me', [requireMember], members.me],
  ['PATCH', '/api/me', [requireMember], members.updateMe],
  ['GET', '/api/loans', [requireMember], loans.myLoans],
  ['POST', '/api/loans', [requireMember], loans.checkout],
  ['POST', '/api/loans/:id/renew', [requireMember], loans.renew],
  ['POST', '/api/loans/:id/return', [requireStaff], loans.giveBack],
  ['POST', '/api/holds', [requireMember], holds.placeHold],
  ['GET', '/api/holds/next/:bookId', [requireStaff], holds.nextHolder],
  ['POST', '/api/admin/books', [requireStaff], admin.createBook],
  ['GET', '/api/admin/overdue', [requireStaff], admin.overdueReport],
  ['POST', '/api/admin/reminders', [requireStaff], admin.runReminders],
];

function match(pattern, path) {
  const want = pattern.split('/');
  const got = path.split('/');
  if (want.length !== got.length) return null;
  const params = {};
  for (let i = 0; i < want.length; i++) {
    if (want[i].startsWith(':')) params[want[i].slice(1)] = decodeURIComponent(got[i]);
    else if (want[i] !== got[i]) return null;
  }
  return params;
}

async function readBody(req) {
  let text = '';
  for await (const chunk of req) text += chunk;
  return text ? JSON.parse(text) : {};
}

async function handle(raw) {
  const url = new URL(raw.url, 'http://localhost');
  const req = {
    method: raw.method,
    path: url.pathname,
    query: Object.fromEntries(url.searchParams),
    headers: raw.headers,
    ip: raw.socket.remoteAddress,
  };
  try {
    const limited = rateLimit(req);
    if (limited) return limited;
    for (const [method, pattern, guards, handler] of routes) {
      if (method !== req.method) continue;
      const params = match(pattern, req.path);
      if (!params) continue;
      req.params = params;
      req.body = method === 'GET' ? {} : await readBody(raw);
      loadUser(req);
      for (const guard of guards) {
        const stop = guard(req);
        if (stop) return stop;
      }
      return await handler(req);
    }
    return { status: 404, body: { error: 'Not found.' } };
  } catch (err) {
    return toResponse(err, req);
  }
}

http
  .createServer(async (raw, res) => {
    const { status, body } = await handle(raw);
    res.writeHead(status, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(body));
  })
  .listen(config.port, () => log.info('listening', { port: config.port }));
// rev 1fdeb47c
