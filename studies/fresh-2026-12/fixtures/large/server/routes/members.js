// rev f2e91abf
import { update } from '../db.js';
import { requireFields } from '../util/validate.js';

// Members never see staff notes about their account.
function publicView(member) {
  const { staffNotes, ...rest } = member;
  return rest;
}

export async function me(req) {
  return { status: 200, body: publicView(req.user) };
}

export async function updateMe(req) {
  requireFields(req.body, ['displayName']);
  const member = update('members', req.user.id, { displayName: String(req.body.displayName).trim() });
  return { status: 200, body: publicView(member) };
}
// rev 29aa6451
