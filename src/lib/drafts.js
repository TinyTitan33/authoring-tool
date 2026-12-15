/**
 * Autosave: the open project, kept in this browser so a closed tab or a crash
 * loses nothing.
 *
 * IndexedDB rather than localStorage, because a project holds the teacher's
 * uploaded images as Blobs and can outgrow localStorage's few megabytes. One
 * draft per room. It stays on this computer and in this browser only — a
 * saved project file is still the way to move or back up a room.
 *
 * Every call fails quietly to "no draft": private windows and locked-down
 * school browsers can refuse storage, and the editor must work without it.
 */
const DB = 'endgame-editor';
const STORE = 'drafts';

function openDb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function run(mode, fn) {
  const db = await openDb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = fn(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(req?.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

/** Throws when the browser refuses, so the editor can say autosave is off. */
export const saveDraft = (roomId, project) =>
  run('readwrite', (store) => store.put({ project, savedAt: Date.now() }, roomId));

export async function loadDraft(roomId) {
  try { return (await run('readonly', (store) => store.get(roomId))) ?? null; } catch { return null; }
}

export async function discardDraft(roomId) {
  try { await run('readwrite', (store) => store.delete(roomId)); } catch { /* nothing to discard */ }
}

/** "just now", "5 minutes ago", "yesterday at 14:05" */
export function whenSaved(ts) {
  const mins = Math.round((Date.now() - ts) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} minute${mins === 1 ? '' : 's'} ago`;
  const d = new Date(ts);
  const time = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const today = new Date();
  const yesterday = new Date(); yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString()) return `today at ${time}`;
  if (d.toDateString() === yesterday.toDateString()) return `yesterday at ${time}`;
  return `${d.toLocaleDateString()} at ${time}`;
}
