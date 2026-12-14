'use client';

import { useSyncExternalStore } from 'react';

/**
 * Learner progress, kept in this browser's localStorage and nowhere else.
 * No server, no account, no network: the site still accepts no input.
 *
 * Ids look like "s:01" (roadmap stage) or "g:<guide-slug>". Whatever is read
 * back is treated as untrusted: only ids matching the pattern survive, and
 * the set is capped, so a hand-edited or corrupt value cannot do anything
 * beyond lose its own entries.
 */
const KEY = 'academy:progress:v1';
const ID_RE = /^[sg]:[a-z0-9-]{1,64}$/;
const MAX_IDS = 200;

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

function emit() {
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

export function useProgress() {
  const done = useSyncExternalStore(subscribe, read, () => EMPTY);

  const toggle = (id: string) => {
    if (!ID_RE.test(id)) return;
    const next = new Set(read());
    if (next.has(id)) next.delete(id);
    else next.add(id);
    try {
      window.localStorage.setItem(KEY, JSON.stringify([...next]));
    } catch {
      return; // storage unavailable: leave state unchanged rather than lie
    }
    emit();
  };

  return { done, toggle };
}
