'use client';

import { NARROW, useMedia } from './hooks';
import LiteApp from './LiteApp';

/** The /offline page on a wide screen; narrow screens get the phone app from the root layout instead. */
export default function OfflineView() {
  return useMedia(NARROW) === false ? <LiteApp variant="full" /> : null;
}
