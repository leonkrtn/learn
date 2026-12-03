'use client';

import { createContext, useCallback, useContext, useMemo, useRef, useState, type ReactNode } from 'react';
import { nextEma } from '@/lib/engine/select';
import type { ConceptBank } from '@/lib/engine/types';
import type { ExplainOverride } from '@/lib/explain';
import { recordAttempt } from '@/lib/offline/outbox';
import type { Role } from '@/lib/queries';
import { supabaseBrowser } from '@/lib/supabase/client';
import { getSubject } from '@/subjects';
import type { SubjectModule } from '@/lib/subject';

export type Settings = {
  /** Enabled type keys; null means all. */
  enabled: string[] | null;
  /** Enabled problem-set type keys; null means all. */
  ps: string[] | null;
  newPerDay: number;
};
export const DEFAULT_SETTINGS: Settings = { enabled: null, ps: null, newPerDay: 20 };

export type TypeStat = { answers: number; correct: number; ema: number };

type Ctx = {
  mod: SubjectModule;
  bank: ConceptBank;
  settings: Settings;
  saveSettings: (s: Settings) => Promise<void>;
  stats: Record<string, TypeStat>;
  record: (typeKey: string, topic: string, mode: string, total: number, correct: number, detail?: unknown) => void;
  syncError: string | null;
  /** Lecture of the question on screen, so the cheatsheet drawer can file a new entry under it. */
  focusTopic: string | null;
  setFocusTopic: (t: string | null) => void;
  /** Active corrections of explanations, applied over the explanations from code. */
  overrides: ExplainOverride[];
  role: Role;
  /** The phone and offline app: no links to other pages, no marks, no cheatsheet editing, no moderation. */
  lite: boolean;
};

const SubjectCtx = createContext<Ctx | null>(null);

export function useSubject(): Ctx {
  const c = useContext(SubjectCtx);
  if (!c) throw new Error('useSubject outside SubjectProvider');
  return c;
}

export function SubjectProvider({ slug, bank, initialSettings, initialStats, overrides, role, lite = false, onRecord, children }: {
  slug: string;
  lite?: boolean;
  /** Called with the updated statistic after each answer (the offline app keeps its stored copy current). */
  onRecord?: (typeKey: string, s: TypeStat) => void;
  overrides: ExplainOverride[];
  role: Role;
  bank: ConceptBank;
  initialSettings: Partial<Settings> | null;
  initialStats: Record<string, TypeStat>;
  children: ReactNode;
}) {
  const mod = getSubject(slug)!;
  const [settings, setSettings] = useState<Settings>({ ...DEFAULT_SETTINGS, ...(initialSettings || {}) });
  const [stats, setStats] = useState(initialStats);
  const statsRef = useRef(initialStats);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [focusTopic, setFocusTopic] = useState<string | null>(null);

  const saveSettings = useCallback(async (s: Settings) => {
    setSettings(s);
    const { error } = await supabaseBrowser().from('user_settings').upsert({ subject_slug: slug, settings: s, updated_at: new Date().toISOString() }, { onConflict: 'user_id,subject_slug' });
    setSyncError(error ? 'Settings could not be saved: ' + error.message : null);
  }, [slug]);

  const record = useCallback((typeKey: string, topic: string, mode: string, total: number, correct: number, detail?: unknown) => {
    const p = statsRef.current[typeKey] || { answers: 0, correct: 0, ema: 0 };
    const n = { answers: p.answers + total, correct: p.correct + correct, ema: nextEma(p.ema, total, correct) };
    statsRef.current = { ...statsRef.current, [typeKey]: n };
    setStats(statsRef.current);
    onRecord?.(typeKey, n);
    // Without a connection the answer waits on this device and is uploaded later (lib/offline/outbox.ts).
    recordAttempt({ p_subject: slug, p_type: typeKey, p_topic: topic, p_mode: mode, p_total: total, p_correct: correct, p_detail: detail ?? null })
      .then(({ error }) => setSyncError(error ? 'Your last answer was not saved: ' + error : null));
  }, [slug, onRecord]);

  const value = useMemo(() => ({ mod, bank, settings, saveSettings, stats, record, syncError, focusTopic, setFocusTopic, overrides, role, lite }),
    [mod, bank, settings, saveSettings, stats, record, syncError, focusTopic, overrides, role, lite]);
  return <SubjectCtx.Provider value={value}>{children}</SubjectCtx.Provider>;
}
