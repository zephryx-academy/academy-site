'use client';

import Link from 'next/link';
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { useProgress } from '@/lib/progress';

export type MapStage = {
  n: string;
  title: string;
  summary: string;
  learn: string[];
  guides: { title: string; slug: string; minutes: number }[];
  attacks: { title: string; slug: string }[];
  cheatsheets: { title: string; file: string }[];
  practice?: string;
};

/** Centre of each stage on the map, in percent of the map box. */
const AT: readonly (readonly [number, number])[] = [
  [18, 86], [50, 86], [50, 51], [82, 51], [82, 15], [50, 15], [18, 15],
];

const has = (s: MapStage) => {
  if (s.guides.length) return s.guides.length === 1 ? '1 guide' : `${s.guides.length} guides`;
  if (s.cheatsheets.length) return s.cheatsheets.length === 1 ? '1 cheatsheet' : `${s.cheatsheets.length} cheatsheets`;
  return 'practice';
};

export default function RoadmapMap({ stages }: { stages: MapStage[] }) {
  if (stages.length !== AT.length) throw new Error('RoadmapMap: every stage needs a place on the map (AT).');

  const { done, toggle } = useProgress();
  const [picked, setPicked] = useState<string | null>(null);
  const keep = useRef<{ el: HTMLElement; top: number } | null>(null);
  const isDone = (s: MapStage) => done.has(`s:${s.n}`);
  const next = stages.find((s) => !isDone(s));
  const doneCount = stages.filter(isDone).length;
  const open = picked ?? next?.n ?? stages[0].n;

  // /roadmap/#stage-02 opens that stage (the home page links here like this).
  useEffect(() => {
    const fromHash = () => {
      const n = window.location.hash.replace('#stage-', '');
      if (!stages.some((s) => s.n === n)) return;
      setPicked(n);
      // On a phone the stage sits in a list, and opening it moves the list.
      if (window.matchMedia('(max-width: 1023px)').matches)
        requestAnimationFrame(() => document.getElementById(`stage-${n}`)?.scrollIntoView());
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [stages]);

  // On a phone the open stage folds shut above the one just tapped. Hold the
  // tapped button where it was, so it does not jump out from under the thumb.
  const pick = useCallback((n: string, el: HTMLElement) => {
    keep.current = { el, top: el.getBoundingClientRect().top };
    setPicked(n);
    window.history.replaceState(window.history.state, '', `#stage-${n}`);
  }, []);
  useLayoutEffect(() => {
    const k = keep.current;
    keep.current = null;
    if (k) window.scrollBy({ top: k.el.getBoundingClientRect().top - k.top, behavior: 'instant' });
  }, [open]);

  return (
    <div className="ac-map">
      <div className="ac-field">
        <div className="ac-head">
          <h1>Seven stages. One path in.</h1>
          <p>
            The order I&rsquo;d learn this in. Skip ahead if you already have a stage, and come back when a later one
            stops making sense.
          </p>
        </div>
        <p className="ac-count">
          <b>
            {doneCount}/{stages.length}
          </b>
          <span>stages done. Saved in this browser only.</span>
        </p>
        <svg className="ac-edges" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden>
          {stages.slice(1).map((s, i) => {
            const [x1, y1] = AT[i];
            const [x2, y2] = AT[i + 1];
            const state = isDone(stages[i]) ? (isDone(s) ? 'done' : s === next ? 'now' : undefined) : undefined;
            return <line key={s.n} x1={x1} y1={y1} x2={x2} y2={y2} data-state={state} />;
          })}
        </svg>
      </div>

      <ol className="ac-stages">
        {stages.map((s, i) => {
          const d = isDone(s);
          const first = s.guides[0];
          return (
            <li key={s.n}>
              <button
                type="button"
                id={`stage-${s.n}`}
                className="ac-node"
                style={{ '--x': AT[i][0] / 100, '--y': AT[i][1] / 100 } as React.CSSProperties}
                data-state={d ? 'done' : s === next ? 'now' : undefined}
                aria-expanded={open === s.n}
                aria-controls={`panel-${s.n}`}
                onClick={(e) => pick(s.n, e.currentTarget)}
              >
                <span>
                  {s.n} {s.title}
                </span>
                <small>{d ? 'done' : s === next ? (doneCount ? 'you are here' : 'start here') : has(s)}</small>
              </button>

              <div id={`panel-${s.n}`} className="ac-panel" data-shut={open === s.n ? undefined : ''}>
                <h2>
                  {s.n} {s.title}
                </h2>
                <p>{s.summary}</p>
                <h3>You learn</h3>
                <ul className="ac-learn">
                  {s.learn.map((l) => (
                    <li key={l}>{l}</li>
                  ))}
                </ul>
                {s.guides.length + s.attacks.length + s.cheatsheets.length > 0 ? (
                  <>
                    <h3>Use these</h3>
                    <ul className="ac-use">
                      {s.guides.map((g) => (
                        <li key={g.slug}>
                          <Link href={`/guides/${g.slug}/`}>
                            <span>{g.title}</span>
                            <b data-done={done.has(`g:${g.slug}`) || undefined}>
                              {done.has(`g:${g.slug}`) ? 'read' : `guide, ${g.minutes} min`}
                            </b>
                          </Link>
                        </li>
                      ))}
                      {s.attacks.map((a) => (
                        <li key={a.slug}>
                          <Link href={`/attacks/${a.slug}/`}>
                            <span>{a.title}</span>
                            <b>step by step</b>
                          </Link>
                        </li>
                      ))}
                      {s.cheatsheets.map((c) => (
                        <li key={c.file}>
                          <a href={`/cheatsheets/${c.file}`} target="_blank" rel="noopener noreferrer">
                            <span>{c.title}</span>
                            <b>PDF</b>
                          </a>
                        </li>
                      ))}
                    </ul>
                  </>
                ) : null}
                {s.practice ? <p>{s.practice}</p> : null}
                <div className="ac-act">
                  {first ? (
                    <Link href={`/guides/${first.slug}/`} className="ac-go">
                      Start the guide
                    </Link>
                  ) : null}
                  <button type="button" className="ac-ghost ac-js" aria-pressed={d} onClick={() => toggle(`s:${s.n}`)}>
                    {d ? '✓ Stage done' : 'Mark stage done'}
                  </button>
                </div>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
