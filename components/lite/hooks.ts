'use client';

import { useEffect, useState } from 'react';
import { OUTBOX_EVENT, pendingCount } from '@/lib/offline/outbox';

/** Below this width the phone app replaces the full site (iPads in portrait included). */
export const NARROW = '(max-width: 1023px)';

/** Whether a media query matches; null until mounted, so server and first client render agree. */
export function useMedia(query: string): boolean | null {
  const [m, setM] = useState<boolean | null>(null);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const on = () => setM(mq.matches);
    on();
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, [query]);
  return m;
}

export function useOnline(): boolean {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const f = () => setOn(navigator.onLine);
    f();
    window.addEventListener('online', f);
    window.addEventListener('offline', f);
    return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f); };
  }, []);
  return on;
}

/** Answers and reviews waiting on this device for upload. */
export function usePending(): number {
  const [n, setN] = useState(0);
  useEffect(() => {
    const f = () => { pendingCount().then(setN).catch(() => {}); };
    f();
    window.addEventListener(OUTBOX_EVENT, f);
    window.addEventListener('online', f);
    return () => { window.removeEventListener(OUTBOX_EVENT, f); window.removeEventListener('online', f); };
  }, []);
  return n;
}

/** iPhone or iPad in Safari, not yet opened from the home screen: offline use needs the home-screen app there. */
export function useIosBrowser(): boolean {
  const [v, setV] = useState(false);
  useEffect(() => {
    const ios = /iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const standalone = window.matchMedia('(display-mode: standalone)').matches || (navigator as { standalone?: boolean }).standalone === true;
    setV(ios && !standalone);
  }, []);
  return v;
}
