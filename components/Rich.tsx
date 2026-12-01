'use client';

import { useMemo } from 'react';
import { localizeMd } from '@/lib/numfmt';
import { renderRich } from '@/lib/rich';
import { usePrefs } from './Prefs';

/** User-written text with Markdown and LaTeX, rendered safely. `localize` shows generated numbers in the chosen format.
 *  `source` puts the Markdown on the element (data-src), so a click on a formula can find its TeX (lib/sheetEntry.ts). */
export default function Rich({ text, className, localize, source }: { text: string; className?: string; localize?: boolean; source?: string }) {
  const { prefs } = usePrefs();
  const sep = localize ? prefs.sep : 'point';
  const html = useMemo(() => renderRich(localizeMd(text, sep)), [text, sep]);
  return <div className={'rich' + (className ? ' ' + className : '')} data-src={source} dangerouslySetInnerHTML={{ __html: html }} />;
}
