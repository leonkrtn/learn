'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Card } from 'ts-fsrs';
import Icon from '@/components/Icons';
import Logo from '@/components/Logo';
import Rich from '@/components/Rich';
import Runner, { type RunnerMode } from '@/components/Runner';
import Study, { type StudyCard } from '@/components/Study';
import { SubjectProvider, type TypeStat } from '@/components/SubjectContext';
import { BUNDLE_EVENT, downloadSubject, fetchBundle, getBundle, listBundles, patchBundle, removeBundle, storeBundle, type Bundle } from '@/lib/offline/bundle';
import { currentUid } from '@/lib/offline/user';
import type { ConceptBank, TypeDef } from '@/lib/engine/types';
import type { SubjectModule } from '@/lib/subject';
import { supabaseBrowser } from '@/lib/supabase/client';
import { getSubject } from '@/subjects';
import { useIosBrowser, useOnline, usePending } from './hooks';

/** compact: phone and iPad in portrait, concept questions and flashcards. full: the offline app on a wide screen,
 *  every question type of the user's selection, flashcards, notes and cheatsheet to read. */
export type Variant = 'compact' | 'full';

type Row = { slug: string; name: string; short: string };
type Screen = { s: 'home' } | { s: 'subject' } | { s: 'quiz'; types: string[]; title: string } | { s: 'deck'; deck: string } | { s: 'notes' };

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/** Lecture types answered without calculating: every part is a choice and there is no worked calculation. */
function calcFree(mod: SubjectModule, bank: ConceptBank): TypeDef[] {
  return mod.types.filter(t => {
    try { const q = t.gen({ bank }); return !q.calc && q.parts.every(p => p.type !== 'num'); } catch { return false; }
  });
}

const startOfToday = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime(); };

/** Flashcards ready now in one deck: due reviews plus new cards up to the daily limit, as on the Flashcards page. */
function deckCounts(b: Bundle, deck: string, newPerDay: number) {
  const now = Date.now(), today = startOfToday();
  const cards = b.cards.filter(c => c.deck === deck);
  let due = 0, fresh = 0, newToday = 0;
  for (const c of cards) {
    const s = b.states[c.id];
    if (!s) { fresh++; continue; }
    if (Date.parse(s.due) <= now) due++;
    if (Date.parse(s.created) >= today) newToday++;
  }
  const newLimit = Math.max(0, newPerDay - newToday);
  return { total: cards.length, ready: due + Math.min(fresh, newLimit), newLimit };
}

export default function LiteApp({ variant }: { variant: Variant }) {
  const online = useOnline();
  const pending = usePending();
  const iosBrowser = useIosBrowser();
  const [uid, setUid] = useState<string | null | undefined>(undefined);
  const [catalog, setCatalog] = useState<Row[] | null>(null);
  const [bundles, setBundles] = useState<Record<string, Bundle>>({});
  const [busy, setBusy] = useState<Record<string, boolean>>({});
  const [msg, setMsg] = useState<string | null>(null);
  const [slug, setSlug] = useState<string | null>(null);
  const [data, setData] = useState<Bundle | null>(null);
  const [loadErr, setLoadErr] = useState<string | null>(null);
  const [screen, setScreen] = useState<Screen>({ s: 'home' });
  const opening = useRef(0);

  useEffect(() => { currentUid().then(setUid); }, [online]);

  const loadBundles = useCallback(async () => {
    const list = await listBundles().catch(() => [] as Bundle[]);
    setBundles(Object.fromEntries(list.filter(b => !uid || b.uid === uid).map(b => [b.slug, b])));
  }, [uid]);
  useEffect(() => {
    loadBundles();
    window.addEventListener(BUNDLE_EVENT, loadBundles);
    return () => window.removeEventListener(BUNDLE_EVENT, loadBundles);
  }, [loadBundles]);

  useEffect(() => {
    if (!online || !uid) { setCatalog(null); return; }
    let live = true;
    supabaseBrowser().from('subjects').select('slug, name, short_name').eq('active', true).order('sort').then(({ data: rows }) => {
      if (live && rows) setCatalog(rows.filter(r => getSubject(r.slug)).map(r => ({ slug: r.slug, name: r.name, short: r.short_name })));
    });
    return () => { live = false; };
  }, [online, uid]);

  const open = useCallback(async (s: string) => {
    const token = ++opening.current;
    setSlug(s); setData(null); setLoadErr(null); setScreen({ s: 'subject' });
    let b: Bundle | undefined;
    if (navigator.onLine) {
      try {
        b = await fetchBundle(s);
        // A downloaded subject is brought up to date whenever it is opened online.
        if (await getBundle(s)) await storeBundle(b);
      } catch { b = undefined; }
    }
    if (!b) b = await getBundle(s).catch(() => undefined);
    if (token !== opening.current) return;
    if (b) setData(b);
    else setLoadErr(navigator.onLine ? 'This subject could not be loaded. Check your connection and try again.' : 'This subject is not downloaded. Download it while online to use it without a connection.');
  }, []);

  // A page opened without a connection lands here with the requested path; open that subject.
  const started = useRef(false);
  useEffect(() => {
    if (started.current || uid === undefined) return;
    started.current = true;
    const from = new URLSearchParams(location.search).get('from') || location.pathname;
    const m = /^\/s\/([^/]+)/.exec(from);
    if (m && getSubject(m[1])) open(m[1]);
  }, [uid, open]);

  const home = () => { opening.current++; setScreen({ s: 'home' }); setSlug(null); setData(null); setLoadErr(null); };

  const download = async (s: string) => {
    setBusy(b => ({ ...b, [s]: true })); setMsg(null);
    try { await downloadSubject(s); } catch (e) { setMsg('Download failed: ' + (e instanceof Error ? e.message : String(e))); }
    setBusy(b => ({ ...b, [s]: false }));
  };
  const remove = async (s: string) => { await removeBundle(s); };

  const rows: Row[] = online && catalog ? catalog
    : Object.values(bundles).map(b => ({ slug: b.slug, name: b.name, short: b.short })).sort((a, b) => a.name.localeCompare(b.name));
  const mod = slug ? getSubject(slug) : undefined;

  const status = (
    <p className="litestatus" role="status">
      {!online && <span><Icon name="offline" size={16} />Offline</span>}
      {pending > 0 && <span title={online ? 'Uploading now' : 'Uploaded when you are back online'}>{plural(pending, 'answer')} to sync</span>}
    </p>
  );

  return (
    <div className={'lite ' + variant}>
      <header className="litebar">
        <button type="button" className="litehome" onClick={home} aria-label="All subjects"><Logo size={26} /></button>
        {status}
      </header>

      {screen.s === 'home' && (
        <main className="litemain">
          <h1>{variant === 'compact' ? 'Concept questions and flashcards' : 'Offline practice'}</h1>
          <p className="lede">{variant === 'compact'
            ? 'The phone version: concept questions without calculations, flashcards and explanations. Your answers count toward your statistics.'
            : 'Practise downloaded subjects without a connection. Answers are uploaded when you are back online.'}</p>
          {uid === null && online ? (
            <div className="panel litebox"><p>Sign in to practise.</p><a className="btn" href="/login">Sign in</a></div>
          ) : (
            <div className="litelist panel">
              {rows.map(r => {
                const has = !!bundles[r.slug];
                return (
                  <div className="literow" key={r.slug}>
                    <button type="button" className="litego" onClick={() => open(r.slug)}>
                      <span className="code">{r.short}</span>
                      <span className="name">{r.name}<small>{has ? 'Available offline' : 'Online only'}</small></span>
                    </button>
                    {online && (has
                      ? <button type="button" className="iconbtn" onClick={() => remove(r.slug)} title="Remove the offline copy" aria-label={'Remove the offline copy of ' + r.name}><Icon name="trash" size={18} /></button>
                      : <button type="button" className="iconbtn" onClick={() => download(r.slug)} disabled={busy[r.slug]} title="Download for offline use" aria-label={'Download ' + r.name}>
                          {busy[r.slug] ? <span className="spin" aria-hidden /> : <Icon name="download" size={18} />}
                        </button>)}
                  </div>
                );
              })}
              {!rows.length && <p className="note litebox">{online ? (uid === undefined || !catalog ? '' : 'No subjects yet.') : 'No subject is downloaded. Download subjects while online to use them here without a connection.'}</p>}
            </div>
          )}
          {msg && <p className="err">{msg}</p>}
          {iosBrowser && (
            <p className="note">To learn without a connection (on a plane, say): tap Share, then <b>Add to Home Screen</b>, open learn from the home screen and download your subjects there. Safari and the home-screen app keep separate offline copies.</p>
          )}
          {online && uid && (
            <form action="/auth/signout" method="post" className="litefoot">
              <button className="linkbtn" type="submit">Sign out</button>
              {variant === 'compact' && <span className="note">The full site with calculations opens on screens at least 1024 pixels wide.</span>}
            </form>
          )}
        </main>
      )}

      {screen.s !== 'home' && (
        <main className="litemain">
          {!data || !mod ? (
            <>
              <button type="button" className="linkbtn liteback" onClick={home}><Icon name="back" size={16} />Subjects</button>
              {loadErr ? <p className="err">{loadErr}</p> : <div className="litebox"><span className="skel w40" /><span className="skel w80" /></div>}
            </>
          ) : (
            <SubjectScreens key={data.slug} variant={variant} mod={mod} data={data} screen={screen} setScreen={setScreen} home={home} downloaded={!!bundles[data.slug]} />
          )}
        </main>
      )}
    </div>
  );
}

function SubjectScreens({ variant, mod, data, screen, setScreen, home, downloaded }: {
  variant: Variant; mod: SubjectModule; data: Bundle; screen: Screen; setScreen: (s: Screen) => void; home: () => void; downloaded: boolean;
}) {
  const slug = data.slug;
  const newPerDay = Number((data.settings as { newPerDay?: number } | null)?.newPerDay ?? 20);
  const enabled = (data.settings as { enabled?: string[] | null } | null)?.enabled ?? null;
  const conceptTypes = useMemo(() => calcFree(mod, data.bank), [mod, data.bank]);
  const allTypes = useMemo(() => mod.types.filter(t => !enabled || enabled.includes(t.key)), [mod, enabled]);
  const pool = variant === 'compact' ? conceptTypes : allTypes;
  const topics = useMemo(() => mod.topics.filter(t => pool.some(x => x.topic === t.id) || conceptTypes.some(x => x.topic === t.id)), [mod, pool, conceptTypes]);

  const KEY = 'learn-lite-topics:' + slug;
  const [picked, setPicked] = useState<Set<string>>(() => new Set(topics.map(t => t.id)));
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || 'null') as string[] | null;
      if (saved) setPicked(new Set(saved.filter(id => topics.some(t => t.id === id))));
    } catch { /* default: all */ }
  }, [KEY, topics]);
  const toggle = (id: string | null) => {
    const n = id === null ? new Set(picked.size === topics.length ? [] : topics.map(t => t.id)) : new Set(picked);
    if (id !== null) { if (n.has(id)) n.delete(id); else n.add(id); }
    setPicked(n);
    localStorage.setItem(KEY, JSON.stringify([...n]));
  };
  const start = (types: TypeDef[], title: string) => setScreen({ s: 'quiz', types: types.filter(t => picked.has(t.topic)).map(t => t.key), title });

  // Answers and reviews change the stored copy too, so the next offline session starts from them.
  const onRecord = useCallback((k: string, s: TypeStat) => {
    data.stats[k] = s;
    if (downloaded) patchBundle(slug, b => { b.stats[k] = s; });
  }, [data, slug, downloaded]);
  const onReviewed = useCallback((id: string, card: Card, isNew: boolean) => {
    const prev = data.states[id];
    const s = { due: card.due.toISOString(), fsrs: JSON.parse(JSON.stringify(card)) as Record<string, unknown>, created: isNew || !prev ? new Date().toISOString() : prev.created };
    data.states[id] = s;
    if (downloaded) patchBundle(slug, b => { b.states[id] = s; });
  }, [data, slug, downloaded]);

  const mode = useMemo<RunnerMode | null>(() => screen.s === 'quiz' ? { kind: 'lite', types: screen.types } : null, [screen]);
  const back = () => setScreen({ s: 'subject' });

  return (
    <SubjectProvider slug={slug} bank={data.bank} initialSettings={data.settings} initialStats={data.stats} overrides={data.overrides} role="user" lite onRecord={onRecord}>
      {screen.s === 'subject' && (
        <>
          <button type="button" className="linkbtn liteback" onClick={home}><Icon name="back" size={16} />Subjects</button>
          <h1>{mod.name}</h1>
          <section className="litesec">
            <h2>{variant === 'compact' ? 'Concept questions' : 'Practice'}</h2>
            <div className="panel litetopics">
              <label className="litecheck all"><input type="checkbox" checked={picked.size === topics.length && topics.length > 0} onChange={() => toggle(null)} /><span>All lectures</span></label>
              {topics.map(t => (
                <label className="litecheck" key={t.id}>
                  <input type="checkbox" checked={picked.has(t.id)} onChange={() => toggle(t.id)} />
                  <span><small>Lecture {t.id}</small>{t.name}</span>
                </label>
              ))}
            </div>
            <div className="litestart">
              {variant === 'full' && <button type="button" className="btn" disabled={!picked.size || !allTypes.some(t => picked.has(t.topic))} onClick={() => start(allTypes, 'Practice')}>Practise all question types</button>}
              <button type="button" className={variant === 'full' ? 'btn ghost' : 'btn'} disabled={!picked.size || !conceptTypes.some(t => picked.has(t.topic))}
                onClick={() => start(conceptTypes, 'Concept questions')}>{variant === 'full' ? 'Concept questions only' : 'Start'}</button>
            </div>
            {variant === 'full' && enabled && <p className="note">Uses the question types you chose on the Practice page.</p>}
          </section>
          <section className="litesec">
            <h2>Flashcards</h2>
            <div className="panel litelist">
              {data.decks.map(d => {
                const c = deckCounts(data, d.id, newPerDay);
                return (
                  <div className="literow" key={d.id}>
                    <span className="name">{d.name}<small>{c.ready ? `${c.ready} ready` : 'Nothing to study now'} · {plural(c.total, 'card')}</small></span>
                    <button type="button" className="btn small" disabled={!c.ready} onClick={() => setScreen({ s: 'deck', deck: d.id })}>Study</button>
                  </div>
                );
              })}
              {!data.decks.length && <p className="note litebox">No decks yet.</p>}
            </div>
          </section>
          {variant === 'full' && (
            <section className="litesec">
              <h2>Notes and cheatsheet</h2>
              <button type="button" className="btn ghost" onClick={() => setScreen({ s: 'notes' })}>Read your notes and cheatsheet</button>
            </section>
          )}
          <p className="note">{downloaded ? `Offline copy from ${new Date(data.fetchedAt).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}.` : 'Not downloaded: needs a connection.'}</p>
        </>
      )}

      {screen.s === 'quiz' && mode && (
        <>
          <div className="litehead">
            <button type="button" className="linkbtn liteback" onClick={back}><Icon name="back" size={16} />{mod.short}</button>
            <span className="note">{screen.title}</span>
          </div>
          <Runner mode={mode} />
        </>
      )}

      {screen.s === 'deck' && (() => {
        const d = data.decks.find(x => x.id === screen.deck);
        if (!d) return null;
        const cards: StudyCard[] = data.cards.filter(c => c.deck === d.id).map(c => ({ id: c.id, front: c.front, back: c.back, state: data.states[c.id]?.fsrs || null }));
        return <Study deckName={d.name} cards={cards} newLimit={deckCounts(data, d.id, newPerDay).newLimit} onBack={back} onReviewed={onReviewed} />;
      })()}

      {screen.s === 'notes' && (
        <>
          <button type="button" className="linkbtn liteback" onClick={back}><Icon name="back" size={16} />{mod.short}</button>
          <h1>Notes and cheatsheet</h1>
          <p className="note">Read only while offline; edit them on the full site.</p>
          <ReadOnly title="Notes" empty="No notes for this subject." mod={mod}
            items={data.notes.map(n => ({ topic: n.topic, title: '', body: n.body, done: n.done }))} />
          <ReadOnly title="Cheatsheet" empty="Your cheatsheet for this subject is empty." mod={mod}
            items={data.sheet.map(e => ({ topic: e.topic, title: e.title, body: e.body, done: false }))} />
        </>
      )}
    </SubjectProvider>
  );
}

function ReadOnly({ title, empty, mod, items }: { title: string; empty: string; mod: SubjectModule; items: { topic: string | null; title: string; body: string; done: boolean }[] }) {
  const groups = [...new Set(items.map(i => i.topic))].sort((a, b) => (a === null ? -1 : b === null ? 1 : a.localeCompare(b, undefined, { numeric: true })));
  return (
    <section className="litesec">
      <h2>{title}</h2>
      {!items.length && <p className="note">{empty}</p>}
      {groups.map(g => (
        <div className="panel litenotes" key={g ?? 'general'}>
          <h3>{g === null ? 'General' : `Lecture ${g}: ${mod.topics.find(t => t.id === g)?.name || ''}`}</h3>
          {items.filter(i => i.topic === g).map((i, k) => (
            <article key={k} className={i.done ? 'done' : ''}>
              {i.title && <h4>{i.title}</h4>}
              <Rich text={i.body} />
            </article>
          ))}
        </div>
      ))}
    </section>
  );
}
