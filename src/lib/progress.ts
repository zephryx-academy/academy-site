'use client';

import { useEffect, useSyncExternalStore } from 'react';
import { chaptersOf, type CourseStage } from './courseTypes';

/**
 * Learner progress, kept in this browser's localStorage and nowhere else.
 * No server, no account, no network: the site still accepts no input.
 *
 * Ids look like "c:<guide>/<chapter>", or "s:06" for a stage with no lessons.
 * The list keeps the order the marks were made in. Whatever is read back is
 * treated as untrusted: only ids matching the pattern survive, and the set is
 * capped, so a hand-edited or corrupt value cannot do anything beyond lose its
 * own entries.
 */
const KEY = 'academy:progress:v1';
const ID_RE = /^(?:[sg]:[a-z0-9-]{1,64}|c:[a-z0-9-]{1,64}\/[a-z0-9-]{1,64})$/;
const MAX_IDS = 500;

const EMPTY: ReadonlySet<string> = new Set();
let cache: { raw: string | null; set: ReadonlySet<string> } = { raw: null, set: EMPTY };
const listeners = new Set<() => void>();

function read(): ReadonlySet<string> {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw === cache.raw) return cache.set;
    let set: ReadonlySet<string> = EMPTY;
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        set = new Set(
          parsed.filter((x): x is string => typeof x === 'string' && ID_RE.test(x)).slice(0, MAX_IDS),
        );
      }
    }
    cache = { raw, set };
    return set;
  } catch {
    // storage blocked or JSON corrupt: behave as "nothing done yet"
    return cache.set;
  }
}

function write(ids: Iterable<string>) {
  try {
    window.localStorage.setItem(KEY, JSON.stringify([...ids]));
  } catch {
    return; // storage unavailable: leave state unchanged rather than lie
  }
  listeners.forEach((l) => l());
}

function subscribe(cb: () => void) {
  listeners.add(cb);
  window.addEventListener('storage', cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener('storage', cb);
  };
}

/**
 * What this browser has finished. Before guides had chapters, a whole guide
 * ("g:<slug>") or stage ("s:01") was marked. Those marks turn into chapter marks
 * for the `stages` the page has, so nobody loses what they did.
 */
export function useProgress(stages: CourseStage[]) {
  const done = useSyncExternalStore(subscribe, read, () => EMPTY);

  useEffect(() => {
    const old = new Map<string, string[]>();
    for (const s of stages) {
      const all = chaptersOf(s).map((c) => c.id);
      if (all.length) old.set(`s:${s.n}`, all);
      for (const g of s.guides) old.set(`g:${g.slug}`, g.chapters.map((c) => c.id));
    }
    const now = [...read()];
    if (now.some((id) => old.has(id))) write(new Set(now.flatMap((id) => old.get(id) ?? id)));
  }, [stages]);

  const mark = (id: string, on: boolean) => {
    if (!ID_RE.test(id)) return;
    const next = new Set(read());
    if (on) next.add(id);
    else next.delete(id);
    write(next);
  };

  return { done, mark };
}
