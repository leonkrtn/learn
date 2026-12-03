// The signed-in user's id for offline data. Without a connection the session cannot be refreshed (and trying would
// stall for up to half a minute), so the id seen last while online is used instead.
import { supabaseBrowser } from '@/lib/supabase/client';

const KEY = 'learn-uid';

export const isOffline = () => typeof navigator !== 'undefined' && navigator.onLine === false;

export async function currentUid(): Promise<string | null> {
  if (isOffline()) return localStorage.getItem(KEY);
  try {
    const { data } = await supabaseBrowser().auth.getSession();
    const id = data.session?.user.id || null;
    if (id) localStorage.setItem(KEY, id); else localStorage.removeItem(KEY);
    return id;
  } catch {
    return localStorage.getItem(KEY);
  }
}
