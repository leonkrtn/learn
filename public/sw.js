// Service worker for learning without a connection (lib/offline/bundle.ts fills the caches when a subject is downloaded).
// Build files are immutable and served from the cache first. Page loads go to the network; when that fails, the
// offline app (/offline, cached with its files) opens instead, with the requested path so it can open that subject.
const SHELL = 'learn-shell-v1';
const STATIC = 'learn-static-v1';

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const keep = [SHELL, STATIC];
    for (const k of await caches.keys()) if (k.startsWith('learn-') && !keep.includes(k)) await caches.delete(k);
    await self.clients.claim();
  })());
});

async function fromCacheFirst(req) {
  const cache = await caches.open(STATIC);
  const hit = await cache.match(req, { ignoreSearch: true });
  if (hit) return hit;
  const res = await fetch(req);
  // Only while a subject is downloaded (the shell is cached); otherwise nothing is kept.
  if (res.ok && res.type === 'basic' && await caches.has(SHELL)) cache.put(req, res.clone());
  return res;
}

async function page(req, url) {
  try {
    return await fetch(req);
  } catch (err) {
    const shell = await (await caches.open(SHELL)).match('/offline', { ignoreSearch: true });
    if (!shell) throw err;
    if (url.pathname === '/offline') return shell;
    return Response.redirect('/offline?from=' + encodeURIComponent(url.pathname), 302);
  }
}

async function fixedFile(req) {
  try {
    return await fetch(req);
  } catch (err) {
    const hit = await caches.match(req, { ignoreSearch: true });
    if (hit) return hit;
    throw err;
  }
}

self.addEventListener('fetch', event => {
  const req = event.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/_next/static/')) event.respondWith(fromCacheFirst(req));
  else if (req.mode === 'navigate') event.respondWith(page(req, url));
  else if (['/manifest.webmanifest', '/icon.svg', '/apple-icon.png'].includes(url.pathname)) event.respondWith(fixedFile(req));
});
