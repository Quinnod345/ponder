// rev 6bf19297
import { randomUUID } from 'node:crypto';

export function newId(prefix) {
  return `${prefix}_${randomUUID().replaceAll('-', '').slice(0, 12)}`;
}
// rev 2db37401
