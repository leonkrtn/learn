'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import Icon from './Icons';
import { useSubject } from './SubjectContext';

/**
 * Hosts a subject's extra (lib/extra.ts) in a shadow root: the site's custom properties reach it, its own class
 * names stay apart from the site's. A fresh root per mount, so its listeners go with it.
 */
export default function ExtraView({ extraKey }: { extraKey: string }) {
  const { mod } = useSubject();
  const host = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading');
  const extra = mod.extras?.find(x => x.key === extraKey);
  const full = !!extra?.fullscreen;

  // A full-screen extra covers the site: the page behind it must not scroll.
  useEffect(() => {
    if (!full) return;
    const html = document.documentElement, prev = html.style.overflow;
    html.style.overflow = 'hidden';
    return () => { html.style.overflow = prev; };
  }, [full]);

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

  const body = (
    <div ref={host} className={full ? 'extrahost' : undefined}>
      {state === 'loading' && <div className="skel" style={{ height: 320, maxWidth: 920 }} />}
      {state === 'error' && <p className="err">This page could not be loaded. Check your connection and reload.</p>}
    </div>
  );
  if (!full) return body;
  return (
    <div className="focus extrafull" role="dialog" aria-modal="true" aria-label={extra?.title}>
      <div className="focusbar">
        <span className="ft">{extra?.title}</span>
        <span className="muted">{mod.name}</span>
        <Link href={`/s/${mod.slug}`} className="iconbtn" style={{ marginLeft: 'auto' }} title="Close" aria-label="Close"><Icon name="close" /></Link>
      </div>
      <div className="extrabody">{body}</div>
    </div>
  );
}
