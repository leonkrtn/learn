// A subject for use without a connection: everything the practice, flashcards and notes need, read once from
// Supabase and kept in IndexedDB, plus the app shell (the /offline page and its scripts, styles and fonts) in the
// service worker's cache (public/sw.js).
import type { TypeStat } from '@/components/SubjectContext';
import type { ConceptBank } from '@/lib/engine/types';
import type { ExplainOverride } from '@/lib/explain';
import { supabaseBrowser } from '@/lib/supabase/client';
import { idbAll, idbAvailable, idbDel, idbGet, idbPut } from './idb';

export type BundleCard = { id: string; deck: string; front: string; back: string };
/** `created` is when the card was first studied (counts toward the new cards of that day). */
export type BundleState = { due: string; fsrs: Record<string, unknown>; created: string };
export type BundleDeck = { id: string; name: string; own: boolean };
export type BundleNote = { topic: string | null; body: string; done: boolean };
export type BundleEntry = { topic: string | null; title: string; body: string };

export type Bundle = {
  slug: string;
  uid: string;
  name: string;
  short: string;
  fetchedAt: string;
  bank: ConceptBank;
  settings: Record<string, unknown> | null;
  stats: Record<string, TypeStat>;
  overrides: ExplainOverride[];
  decks: BundleDeck[];
  cards: BundleCard[];
  states: Record<string, BundleState>;
  notes: BundleNote[];
  sheet: BundleEntry[];
};

/** Cache names shared with public/sw.js. */
export const SHELL_CACHE = 'learn-shell-v1';
export const STATIC_CACHE = 'learn-static-v1';
export const SHELL_URL = '/offline';
/** Fired on window when a subject is downloaded, updated or removed. */
export const BUNDLE_EVENT = 'learn-bundles';

const PAGE = 1000;

/** All rows of a query, 1000 at a time (the API returns at most that many per request). */
async function paged<T>(q: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const out: T[] = [];
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await q(from, from + PAGE - 1);
    if (error) throw new Error(error.message);
    out.push(...(data || []));
    if (!data || data.length < PAGE) return out;
  }
}

type ConceptRow = { topic: string; kind: 'T' | 'F' | 'MC'; text: string; correct: string[] | null; distractors: string[] | null };

function toBank(rows: ConceptRow[]): ConceptBank {
  const bank: ConceptBank = {};
  for (const r of rows) {
    const b = bank[r.topic] ||= { T: [], F: [], MC: [] };
    if (r.kind === 'MC') b.MC.push({ q: r.text, correct: r.correct || [], distractors: r.distractors || [] });
    else b[r.kind].push(r.text);
  }
  return bank;
}

/** Reads everything a subject needs offline for the signed-in user. Throws when offline or not signed in. */
export async function fetchBundle(slug: string): Promise<Bundle> {
  const sb = supabaseBrowser();
  const { data: u } = await sb.auth.getUser();
  const uid = u.user?.id;
  if (!uid) throw new Error('Sign in first.');
  const [subj, concepts, settings, stats, overrides, decks, notes, sheet] = await Promise.all([
    sb.from('subjects').select('slug, name, short_name').eq('slug', slug).maybeSingle(),
    paged<ConceptRow>((a, b) => sb.from('concept_items').select('topic, kind, text, correct, distractors').eq('subject_slug', slug).order('id').range(a, b)),
    sb.from('user_settings').select('settings').eq('subject_slug', slug).maybeSingle(),
    sb.from('type_stats').select('type_key, answers, correct, ema').eq('subject_slug', slug),
    sb.from('explain_overrides').select('subject_slug, type_key, section, body, active, updated_at, updated_by').eq('subject_slug', slug).eq('active', true),
    sb.from('decks').select('id, name, owner_id, created_at').eq('subject_slug', slug).order('created_at'),
    sb.from('study_notes').select('topic, body, done').eq('subject_slug', slug).eq('user_id', uid).order('created_at'),
    sb.from('cheat_entries').select('topic, title, body, sort').eq('subject_slug', slug).eq('user_id', uid).order('sort'),
  ]);
  const err = subj.error || settings.error || stats.error || decks.error || notes.error || sheet.error;
  if (err) throw new Error(err.message);
  if (!subj.data) throw new Error('Subject not found.');
  const deckRows = (decks.data || []) as { id: string; name: string; owner_id: string | null }[];
  const ids = deckRows.map(d => d.id);
  const [cards, states] = ids.length ? await Promise.all([
    paged<{ id: string; deck_id: string; front: string; back: string }>((a, b) => sb.from('cards').select('id, deck_id, front, back').in('deck_id', ids).order('deck_id').order('sort').order('id').range(a, b)),
    paged<{ card_id: string; due: string; fsrs: Record<string, unknown>; created_at: string }>((a, b) => sb.from('card_states')
      .select('card_id, due, fsrs, created_at, cards!inner(deck_id)').eq('user_id', uid).in('cards.deck_id', ids).order('card_id').range(a, b)),
  ]) : [[], []];
  const statMap: Record<string, TypeStat> = {};
  for (const r of (stats.data || []) as (TypeStat & { type_key: string })[]) statMap[r.type_key] = { answers: r.answers, correct: r.correct, ema: r.ema };
  return {
    slug, uid,
    name: subj.data.name, short: subj.data.short_name,
    fetchedAt: new Date().toISOString(),
    bank: toBank(concepts),
    settings: (settings.data?.settings || null) as Record<string, unknown> | null,
    stats: statMap,
    overrides: (overrides.data || []) as ExplainOverride[],
    decks: deckRows.map(d => ({ id: d.id, name: d.name, own: !!d.owner_id })),
    cards: cards.map(c => ({ id: c.id, deck: c.deck_id, front: c.front, back: c.back })),
    states: Object.fromEntries(states.map(s => [s.card_id, { due: s.due, fsrs: s.fsrs, created: s.created_at }])),
    notes: (notes.data || []) as BundleNote[],
    sheet: ((sheet.data || []) as (BundleEntry & { sort: number })[]).map(({ topic, title, body }) => ({ topic, title, body })),
  };
}

const changed = () => window.dispatchEvent(new Event(BUNDLE_EVENT));

export const getBundle = (slug: string) => idbAvailable() ? idbGet<Bundle>('bundles', slug) : Promise.resolve(undefined);
export const listBundles = () => idbAvailable() ? idbAll<Bundle>('bundles') : Promise.resolve([] as Bundle[]);

export async function storeBundle(b: Bundle) {
  await idbPut('bundles', b, b.slug);
  changed();
}

export async function removeBundle(slug: string) {
  await idbDel('bundles', slug);
  if (!(await listBundles()).length && 'caches' in window) await Promise.all([caches.delete(SHELL_CACHE), caches.delete(STATIC_CACHE)]);
  changed();
}

let writes: Promise<void> = Promise.resolve();

/** Changes the stored copy of a downloaded subject (answers and flashcard reviews made in the offline app), one change
 *  at a time, so its statistics and card schedule stay right until the next update. No-op if it is not downloaded. */
export function patchBundle(slug: string, fn: (b: Bundle) => void): Promise<void> {
  writes = writes.then(async () => {
    const b = await getBundle(slug);
    if (!b) return;
    fn(b);
    await idbPut('bundles', b, slug);
  }).catch(() => {});
  return writes;
}

/** Puts the /offline page and every file it loads (scripts, styles, fonts in the styles) into the cache. */
export async function cacheShell(): Promise<void> {
  if (!('caches' in window)) return;
  const res = await fetch(SHELL_URL, { cache: 'no-store', credentials: 'same-origin' });
  if (!res.ok || res.redirected) throw new Error('The offline page could not be loaded (' + res.status + ').');
  const html = await res.clone().text();
  const assets = new Set<string>();
  const STATIC = /\/_next\/static\/[^"'\s)\\<>]+/g;
  for (const m of html.match(STATIC) || []) assets.add(m);
  for (const extra of ['/manifest.webmanifest', '/icon.svg', '/apple-icon.png']) assets.add(extra);
  const fixed = await caches.open(STATIC_CACHE);
  // Styles reference fonts (KaTeX, the self-hosted text fonts) by url().
  for (const css of [...assets].filter(a => a.endsWith('.css'))) {
    const r = await fetch(css);
    if (!r.ok) continue;
    const text = await r.clone().text();
    await fixed.put(css, r);
    for (const m of text.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)/g)) {
      const u = new URL(m[1], location.origin + css);
      if (u.origin === location.origin && u.pathname.startsWith('/_next/static/')) assets.add(u.pathname);
    }
  }
  await Promise.all([...assets].filter(a => !a.endsWith('.css')).map(async a => {
    if (await fixed.match(a)) return;
    const r = await fetch(a);
    if (r.ok) await fixed.put(a, r);
  }));
  await (await caches.open(SHELL_CACHE)).put(SHELL_URL, res);
  // Files of earlier builds are no longer referenced by the page; drop them so the cache does not grow.
  for (const req of await fixed.keys()) {
    const p = new URL(req.url).pathname;
    if (p.startsWith('/_next/static/') && !assets.has(p)) await fixed.delete(req);
  }
}

/** Downloads a subject: the app shell and the subject's content. Asks the browser to keep the storage. */
export async function downloadSubject(slug: string): Promise<Bundle> {
  const b = await fetchBundle(slug);
  await cacheShell();
  await storeBundle(b);
  try { await navigator.storage?.persist?.(); } catch { /* not supported */ }
  return b;
}
