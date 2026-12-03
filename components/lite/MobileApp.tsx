'use client';

import { usePathname } from 'next/navigation';
import Logo from '@/components/Logo';
import { NARROW, useMedia } from './hooks';
import LiteApp from './LiteApp';

/** Below 1024 px the full site is hidden (app/globals.css) and this phone app takes its place on every page but sign-in. */
export default function MobileApp() {
  const narrow = useMedia(NARROW);
  const auth = /^\/(login|signup|auth)(\/|$)/.test(usePathname() || '');
  return (
    <div className="gate">
      {narrow && !auth ? <LiteApp variant="compact" /> : <div className="gatewait"><Logo size={36} /></div>}
    </div>
  );
}
