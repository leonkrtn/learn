'use client';

import { useCallback, useEffect, useState } from 'react';
import { BUNDLE_EVENT, downloadSubject, getBundle, removeBundle } from '@/lib/offline/bundle';
import { currentUid } from '@/lib/offline/user';
import Icon from './Icons';

/** Dashboard: keeps a subject on this device for practice without a connection (the /offline app), or removes it. */
export default function DownloadButton({ slug, name }: { slug: string; name: string }) {
  const [state, setState] = useState<'none' | 'busy' | 'done' | null>(null);
  const check = useCallback(async () => {
    const [b, uid] = await Promise.all([getBundle(slug).catch(() => undefined), currentUid()]);
    setState(b && b.uid === uid ? 'done' : 'none');
  }, [slug]);
  useEffect(() => {
    check();
    window.addEventListener(BUNDLE_EVENT, check);
    return () => window.removeEventListener(BUNDLE_EVENT, check);
  }, [check]);

  const click = async () => {
    if (state === 'done') {
      if (window.confirm(`Remove the offline copy of ${name} from this device?`)) await removeBundle(slug);
      return;
    }
    setState('busy');
    try { await downloadSubject(slug); }
    catch (e) { window.alert('The download failed: ' + (e instanceof Error ? e.message : String(e))); }
    check();
  };

  const label = state === 'done' ? `${name} is available offline. Remove the offline copy` : `Download ${name} for offline use`;
  return (
    <button type="button" className={'dl' + (state === 'done' ? ' on' : '')} onClick={click} disabled={state === null || state === 'busy'} title={label} aria-label={label}>
      {state === 'busy' ? <span className="spin" aria-hidden /> : <Icon name={state === 'done' ? 'check' : 'download'} size={18} />}
    </button>
  );
}
