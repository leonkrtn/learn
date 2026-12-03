// Answers and flashcard reviews go to Supabase right away; without a connection they wait in IndexedDB and are sent,
// in order and with their original time, as soon as the device is online again (components/OfflineSetup.tsx).
import { supabaseBrowser } from '@/lib/supabase/client';
import { idbAdd, idbAll, idbAvailable, idbDel } from './idb';
import { currentUid as uid, isOffline } from './user';

export type AttemptArgs = { p_subject: string; p_type: string; p_topic: string; p_mode: string; p_total: number; p_correct: number; p_detail: unknown };
export type ReviewArgs = { card_id: string; due: string; fsrs: unknown; rating: number; isNew: boolean };

type Op = { id?: number; uid: string; at: string } & ({ kind: 'attempt'; args: AttemptArgs } | { kind: 'review'; args: ReviewArgs });

/** Fired on window whenever the number of waiting items may have changed. */
export const OUTBOX_EVENT = 'learn-outbox';
const changed = () => window.dispatchEvent(new Event(OUTBOX_EVENT));

type Result = { error: string | null; queued: boolean };
type DbResult = { error: { message: string; code?: string } | null; status?: number };
/** supabase-js reports a failed request (no network) with status 0. */
const offlineErr = (r: DbResult) => !!r.error && !r.status;

async function enqueue(op: Omit<Op, 'uid' | 'id'>): Promise<Result> {
  const u = await uid();
  if (!u || !idbAvailable()) return { error: 'You are offline and not signed in on this device, so the answer could not be kept.', queued: false };
  await idbAdd('outbox', { ...op, uid: u });
  changed();
  return { error: null, queued: true };
}

let noRecordAt = false;
async function sendAttempt(a: AttemptArgs, at: string | null): Promise<DbResult> {
  const sb = supabaseBrowser();
  if (at && !noRecordAt) {
    const r = await sb.rpc('record_attempt_at', { ...a, p_at: at });
    // Before the migration with record_attempt_at has run, fall back to the time of upload.
    if (r.error?.code !== 'PGRST202') return r;
    noRecordAt = true;
  }
  return sb.rpc('record_attempt', a);
}

async function sendReview(r: ReviewArgs, at: string | null): Promise<DbResult> {
  const sb = supabaseBrowser();
  // The state's created_at counts new cards per day; only set it when the card was new at the time of the review.
  const state: Record<string, unknown> = { card_id: r.card_id, due: r.due, fsrs: r.fsrs };
  if (at && r.isNew) state.created_at = at;
  const a = await sb.from('card_states').upsert(state, { onConflict: 'user_id,card_id' });
  if (a.error) return a;
  return sb.from('card_reviews').insert(at ? { card_id: r.card_id, rating: r.rating, reviewed_at: at } : { card_id: r.card_id, rating: r.rating });
}

/** Records an answer (record_attempt); queues it when offline. */
export async function recordAttempt(a: AttemptArgs): Promise<Result> {
  const at = new Date().toISOString();
  if (isOffline()) return enqueue({ kind: 'attempt', at, args: a });
  const r = await sendAttempt(a, null);
  if (offlineErr(r)) return enqueue({ kind: 'attempt', at, args: a });
  return { error: r.error?.message || null, queued: false };
}

/** Saves a flashcard review (state and log entry); queues it when offline. */
export async function saveReview(r: ReviewArgs): Promise<Result> {
  const at = new Date().toISOString();
  if (isOffline()) return enqueue({ kind: 'review', at, args: r });
  const res = await sendReview(r, null);
  if (offlineErr(res)) return enqueue({ kind: 'review', at, args: r });
  return { error: res.error?.message || null, queued: false };
}

/** Items of the signed-in user still waiting for upload. */
export async function pendingCount(): Promise<number> {
  if (!idbAvailable()) return 0;
  const u = await uid();
  return u ? (await idbAll<Op>('outbox')).filter(o => o.uid === u).length : 0;
}

let flushing: Promise<void> | null = null;

/** Sends waiting items of the signed-in user in order; stops at the first network failure, drops items the database rejects. */
export function flushOutbox(): Promise<void> {
  if (!flushing) {
    flushing = (async () => {
      if (!idbAvailable() || isOffline()) return;
      const u = await uid();
      if (!u) return;
      const ops = (await idbAll<Op>('outbox')).filter(o => o.uid === u).sort((a, b) => (a.id || 0) - (b.id || 0));
      for (const op of ops) {
        const r = op.kind === 'attempt' ? await sendAttempt(op.args, op.at) : await sendReview(op.args, op.at);
        // No network, an expired session or a server problem: keep the item for the next attempt.
        if (offlineErr(r) || (r.error && (r.status === 401 || r.status === 429 || (r.status || 0) >= 500))) break;
        if (r.error) console.warn('Dropped an offline item the database rejected:', r.error.message);
        await idbDel('outbox', op.id!);
      }
      if (ops.length) changed();
    })().catch(() => { /* retried on the next online event */ }).finally(() => { flushing = null; });
  }
  return flushing;
}
