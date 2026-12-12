// rev bda143df
import { get } from '../db.js';

export function loadUser(req) {
  const token = req.headers['x-session'];
  const session = token ? get('sessions', token) : null;
  req.user = session ? get('members', session.memberId) : null;
  return null;
}

export function requireMember(req) {
  if (!req.user) return { status: 401, body: { error: 'Sign in first.' } };
  return null;
}

export function requireStaff(req) {
  if (!req.user) return { status: 401, body: { error: 'Sign in first.' } };
  if (req.user.role === 'staff') return null;
  return { status: 403, body: { error: 'Staff only.' } };
}
// rev 80524fb8
