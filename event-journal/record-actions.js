import { saveRecords } from './storage.js';

export const activeRecords = records => records.filter(record => !record.deletedAt);

// Persist first, then let the caller update its displayed state. A failed write
// leaves the original records and visible event untouched.
export function moveToTrash(storage, records, id, deletedAt = new Date().toISOString()) {
  const record = records.find(item => item.id === id && !item.deletedAt);
  if (!record) throw new Error('Event is no longer available');
  const next = records.map(item => item.id === id ? { ...item, deletedAt } : item);
  saveRecords(storage, next);
  return next;
}

export function restoreFromTrash(storage, records, id) {
  const record = records.find(item => item.id === id && item.deletedAt);
  if (!record) throw new Error('Deleted event is no longer available');
  const next = records.map(item => {
    if (item.id !== id) return item;
    const { deletedAt, ...restored } = item;
    return restored;
  });
  saveRecords(storage, next);
  return next;
}
