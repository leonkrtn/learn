'use client';

import { useEffect } from 'react';
import { cacheShell, fetchBundle, listBundles, storeBundle } from '@/lib/offline/bundle';
import { flushOutbox } from '@/lib/offline/outbox';

const REFRESHED = 'learn-offline-refreshed';

/** Keeps downloaded subjects current while online: once per browser session, re-reads them and the app shell. */
async function refreshDownloads() {
  if (sessionStorage.getItem(REFRESHED)) return;
  const list = await listBundles();
  if (!list.length) return;
  sessionStorage.setItem(REFRESHED, '1');
  await cacheShell().catch(() => {});
  for (const b of list) {
    try { const fresh = await fetchBundle(b.slug); if (fresh.uid === b.uid) await storeBundle(fresh); } catch { /* keep the stored copy */ }
  }
}

/** Mounted once in the root layout: registers the service worker and uploads answers given offline when the connection is back. */
export default function OfflineSetup() {
  useEffect(() => {
    if (process.env.NODE_ENV === 'production' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => { /* offline use is unavailable, the site works as before */ });
    }
    const sync = () => {
      if (!navigator.onLine) return;
      // Pending answers first, so the refreshed copies already count them.
      flushOutbox().then(() => refreshDownloads()).catch(() => {});
    };
    const onVis = () => { if (document.visibilityState === 'visible') flushOutbox(); };
    sync();
    window.addEventListener('online', sync);
    document.addEventListener('visibilitychange', onVis);
    return () => { window.removeEventListener('online', sync); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return null;
}
