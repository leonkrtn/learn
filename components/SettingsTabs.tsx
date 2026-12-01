'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

const TABS = [{ href: '/settings', label: 'Display' }, { href: '/settings/help', label: 'Help' }];
const MODERATION = { href: '/settings/moderation', label: 'Moderation' };

/** Moderators and the admin also get the Moderation tab. */
export default function SettingsTabs({ moderator = false }: { moderator?: boolean }) {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Settings">
      {(moderator ? [...TABS, MODERATION] : TABS).map(t => <Link key={t.href} href={t.href} className={path === t.href ? 'on' : ''} aria-current={path === t.href ? 'page' : undefined}>{t.label}</Link>)}
    </nav>
  );
}
