'use client';

import { useEffect, useRef, useState } from 'react';
import { useSubject } from './SubjectContext';

/**
 * Hosts a subject's extra (lib/extra.ts) in a shadow root: the site's custom properties reach it, its own class
 * names stay apart from the site's. A fresh root per mount, so its listeners go with it.
 */
export default function ExtraView({ extraKey }: { extraKey: string }) {
  const { mod } = useSubject();
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    const extra = mod.extras?.find(x => x.key === extraKey);
    if (!extra || !host.current) return;
    let off: (() => void) | null = null, gone = false;
    const el = document.createElement('div');
    extra.load().then(app => {
      if (gone || !host.current) return;
      host.current.appendChild(el);
      off = app.mount(el.attachShadow({ mode: 'open' }));
      setState('ready');
    }).catch(() => { if (!gone) setState('error'); });
    return () => { gone = true; off?.(); el.remove(); };
  }, [mod, extraKey]);

  return (
    <div ref={host}>
      {state === 'loading' && <div className="skel" style={{ height: 320, maxWidth: 920 }} />}
      {state === 'error' && <p className="err">This page could not be loaded. Check your connection and reload.</p>}
    </div>
  );
}
