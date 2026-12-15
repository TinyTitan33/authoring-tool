/**
 * Comparing a project with the room it started from.
 *
 * A project opened from a room's template keeps that template as its
 * "original": the sidebar marks the sections a teacher has changed, and a
 * field that differs can be put back. Nothing here is saved into the room —
 * the original is reloaded from the vendored template whenever it is needed.
 */
import { fileById, isParallel, get } from './schema.js';

const sameJson = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);

/** The part of a project one sidebar entry edits. */
function sliceOf(project, item, langs) {
  if (item.panel === 'manifest') return project.manifest;
  if (item.panel) return undefined;
  const file = fileById(item.file);
  if (!file) return undefined;
  const data = project.content?.[file.id];
  if (item.subtree) {
    return Object.fromEntries(langs.map((l) => [l, item.subtree.split('.').reduce((o, k) => (o == null ? undefined : o[k]), data?.[l])]));
  }
  if (file.shape === 'groupedArray') return data?.[item.group];
  if (file.shape === 'tree' || !isParallel(file)) return Object.fromEntries(langs.map((l) => [l, data?.[l]]));
  return data;
}

/** Has this sidebar entry been changed since the original? */
export function isChanged(project, original, item, langs) {
  if (!original || item.panel === 'config' || item.panel === 'start') return false;
  return !sameJson(sliceOf(project, item, langs), sliceOf(original, item, langs));
}

/**
 * The original version of each entry on a page, matched by the file's id
 * field (a username, a post id): entries move about when a teacher adds or
 * deletes some, so position says nothing. An id the original uses twice, or
 * a file with no id field, matches nothing — no reset is better than a reset
 * to the wrong entry.
 */
export function originalRowFinder(original, file, { lang, group } = {}) {
  if (!original || !file.idField) return () => undefined;
  const data = original.content?.[file.id];
  const rows = file.shape === 'groupedArray'
    ? data?.[group] ?? []
    : isParallel(file) ? data ?? [] : data?.[lang] ?? [];
  const byId = new Map();
  const dupes = new Set();
  for (const r of rows) {
    const id = get(r, file.idField);
    if (id == null || id === '') continue;
    if (byId.has(id)) dupes.add(id); else byId.set(id, r);
  }
  return (row) => {
    const id = get(row, file.idField);
    return dupes.has(id) ? undefined : byId.get(id);
  };
}

/** The original text of one interface-text key in one language. */
export const originalText = (original, fileId, lang, key) =>
  original ? get(original.content?.[fileId]?.[lang] ?? {}, key) : undefined;

export { sameJson };
