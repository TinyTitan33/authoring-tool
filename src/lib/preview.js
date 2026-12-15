/**
 * Play the room as it is now, without exporting it.
 *
 * The engine fetches everything relative to its own page — its build files,
 * ./content/… and ./config.json — so the editor serves it one: the vendored
 * engine and the current content go into Cache Storage under ./preview/, and
 * a small service worker (public/preview-sw.js) answers the preview tab's
 * requests from there. Nothing is uploaded.
 *
 * Always the self-hosted engine: the Escapp build needs Escapp's server. The
 * content is the same either way. The preview never sends learning analytics,
 * so trying a room does not put test plays into a real LRS.
 */
import { activeRoomId } from './schema.js';
import { engineUrl } from './rooms.js';
import { loadEngineZip, contentFiles, configFor } from './exportRoom.js';

const CACHE = 'endgame-preview';
const base = () => new URL('preview/', document.baseURI);
const ENGINE_MARK = '__engine';

const TYPES = {
  html: 'text/html; charset=utf-8', js: 'text/javascript; charset=utf-8', mjs: 'text/javascript; charset=utf-8',
  css: 'text/css; charset=utf-8', json: 'application/json; charset=utf-8', txt: 'text/plain; charset=utf-8',
  svg: 'image/svg+xml', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', gif: 'image/gif',
  webp: 'image/webp', avif: 'image/avif', ico: 'image/x-icon', mp4: 'video/mp4', webm: 'video/webm',
  mp3: 'audio/mpeg', wav: 'audio/wav', ogg: 'audio/ogg', woff: 'font/woff', woff2: 'font/woff2',
  ttf: 'font/ttf', otf: 'font/otf', wasm: 'application/wasm',
};
const typeOf = (path) => TYPES[path.split('.').pop().toLowerCase()] ?? 'application/octet-stream';

const put = (cache, path, data) => cache.put(
  new URL(path, base()).href,
  new Response(data, { headers: { 'Content-Type': typeOf(path), 'Cache-Control': 'no-store' } }),
);

/** Why a preview can't run here, in words for the teacher, or null if it can. */
export function previewProblem() {
  if (!window.isSecureContext || !('serviceWorker' in navigator) || !('caches' in window)) {
    return 'The preview needs the editor to be opened from a web address starting with https:// (or from your own computer while developing). This copy of the editor can\'t run it.';
  }
  if (!engineUrl(activeRoomId, 'standalone')) {
    return 'The preview needs the game files, and they aren\'t part of this copy of the editor.';
  }
  return null;
}

async function ready() {
  const reg = await navigator.serviceWorker.register(new URL('preview-sw.js', document.baseURI).href, {
    scope: base().pathname,
  });
  const worker = reg.active ?? reg.installing ?? reg.waiting;
  if (worker && worker.state !== 'activated') {
    await new Promise((resolve) => {
      worker.addEventListener('statechange', () => { if (worker.state === 'activated') resolve(); });
    });
  }
}

/** Put the room's current content and a preview config.json in place. */
export async function updatePreviewContent(project) {
  const cache = await caches.open(CACHE);
  await Promise.all(contentFiles(project).map(([path, data]) => put(cache, path, data)));
  const config = { ...configFor(project, 'standalone'), router: 'hash' };
  delete config.xapi;
  await put(cache, 'config.json', JSON.stringify(config, null, 2));
}

/**
 * Fill the preview and show it in `win`, a tab the caller opened during the
 * click (opened any later, browsers block it as a pop-up).
 */
export async function openPreview(project, win, onProgress = () => {}) {
  await ready();
  const cache = await caches.open(CACHE);

  // The engine is several MB, so it is unpacked again only when the room
  // (or its vendored build) changed since the last preview.
  const want = `${activeRoomId}|${engineUrl(activeRoomId, 'standalone')}`;
  const mark = await cache.match(new URL(ENGINE_MARK, base()).href);
  if (!mark || (await mark.text()) !== want) {
    onProgress('Unpacking the game…');
    for (const req of await cache.keys()) await cache.delete(req);
    const engine = await loadEngineZip('standalone');
    await Promise.all(Object.values(engine.files).filter((e) => !e.dir)
      .map(async (e) => put(cache, e.name, await e.async('blob'))));
    await cache.put(new URL(ENGINE_MARK, base()).href, new Response(want));
  }

  onProgress('Adding your content…');
  await updatePreviewContent(project);
  win.location.href = new URL('index.html#/', base()).href;
}
