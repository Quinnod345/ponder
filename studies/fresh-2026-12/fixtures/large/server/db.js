// rev a0202819
// In-memory store. Each collection is a Map keyed by id.
import { newId } from './util/ids.js';

const collections = new Map();

export function table(name) {
  if (!collections.has(name)) collections.set(name, new Map());
  return collections.get(name);
}

export function insert(name, record) {
  const row = { id: newId(name.slice(0, 2)), ...record };
  table(name).set(row.id, row);
  return row;
}

export function get(name, id) {
  return table(name).get(id) ?? null;
}

export function update(name, id, changes) {
  const row = get(name, id);
  if (!row) return null;
  Object.assign(row, changes);
  return row;
}

export function all(name) {
  return [...table(name).values()];
}

export function where(name, predicate) {
  return all(name).filter(predicate);
}
// rev 2edc3d7f
