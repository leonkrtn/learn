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

  const stayed = useStayOnBack(full);
  const overlay = useRef<HTMLDivElement>(null);

  // A full-screen extra covers the site: the page behind it must not scroll, and a scroll that runs past an edge
  // must not turn into the browser's swipe back.
  useEffect(() => {
    if (!full) return;
    const html = document.documentElement, body = document.body;
    const prev = [html.style.overflow, html.style.overscrollBehavior, body.style.overscrollBehavior];
    html.style.overflow = 'hidden';
    html.style.overscrollBehavior = 'none';
    body.style.overscrollBehavior = 'none';
    return () => { [html.style.overflow, html.style.overscrollBehavior, body.style.overscrollBehavior] = prev; };
  }, [full]);

  // Safari on the iPad goes back on a swipe from the left edge: a touch that starts there is not handed to it.
  useEffect(() => {
    const el = overlay.current;
    if (!full || !el) return;
    const onTouch = (e: TouchEvent) => { const t = e.touches[0]; if (t && t.clientX < 20) e.preventDefault(); };
    el.addEventListener('touchstart', onTouch, { passive: false });
    return () => el.removeEventListener('touchstart', onTouch);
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
    <div ref={overlay} className="focus extrafull" role="dialog" aria-modal="true" aria-label={extra?.title}>
      <div className="focusbar">
        <span className="ft">{extra?.title}</span>
        <span className="muted">{mod.name}</span>
        <span className="muted" role="status" style={{ marginLeft: 'auto' }}>{stayed ? `Still in the ${extra?.title}: close it with ×.` : ''}</span>
        <Link href={`/s/${mod.slug}`} className="iconbtn" title="Close" aria-label="Close"><Icon name="close" /></Link>
      </div>
      <div className="extrabody">{body}</div>
    </div>
  );
}

/**
 * Going back (a swipe, the back button) must not throw the user out of a full-screen extra and lose the task: an
 * extra history entry takes the step back and is put back each time; the close button leaves. True for a moment
 * after a step back was caught.
 */
export function useStayOnBack(on: boolean): boolean {
  const [stayed, setStayed] = useState(false);
  useEffect(() => {
    if (!on) return;
    const path = location.pathname;
    const guarded = () => !!(history.state && history.state.extraGuard);
    if (!guarded()) history.pushState({ extraGuard: true }, '', location.href);
    let t: ReturnType<typeof setTimeout> | undefined;
    const onPop = () => {
      if (location.pathname !== path || guarded()) return;
      history.pushState({ extraGuard: true }, '', location.href);
      setStayed(true);
      clearTimeout(t);
      t = setTimeout(() => setStayed(false), 4000);
    };
    window.addEventListener('popstate', onPop);
    return () => { window.removeEventListener('popstate', onPop); clearTimeout(t); };
  }, [on]);
  return stayed;
}
