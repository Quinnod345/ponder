// rev 9a6d7914
import { log } from '../util/log.js';

// Known errors carry a status and a message meant for the client. Anything else is a bug:
// log the details here and give the client a generic message, so internals never leak.
export function toResponse(err, req) {
  if (err.status && err.status < 500) {
    return { status: err.status, body: { error: err.message } };
  }
  log.error('unhandled error', { path: req.path, message: err.message, stack: err.stack });
  return { status: 500, body: { error: 'Something went wrong on our side.' } };
}
// rev e4c1c997
