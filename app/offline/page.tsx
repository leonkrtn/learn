import OfflineView from '@/components/lite/OfflineView';

export const metadata = { title: 'Offline' };

/** The offline app: cached by the service worker (public/sw.js) and opened whenever a page cannot load without a connection. */
export default function OfflinePage() {
  return <OfflineView />;
}
