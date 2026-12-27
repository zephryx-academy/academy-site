'use client';

import Link from 'next/link';
import { useEffect, useState, type MouseEvent } from 'react';
import { ChapterRows } from '@/components/ChapterRows';
import { chaptersOf, finished, whereNext, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

const WRITEUPS = 'https://writeups.zephryx.in/';

/**
 * The stages on the left, one stage's chapters on the right. Every stage is in the
 * page, so without JavaScript all of them are open and the list is plain links.
 * /guides/#stage-02 opens that stage; with no stage in the address, the one with
 * the next chapter to do is open.
 */
export default function Classroom({ stages, shelf }: { stages: CourseStage[]; shelf: { href: string; name: string; count: number }[] }) {
  const { done, mark } = useProgress(stages);
  const next = whereNext(stages, done);
  const [picked, setPicked] = useState<string | null>(null);
  const [list, setList] = useState(false);
  const at = picked ?? next?.stage.n ?? stages[stages.length - 1].n;
  const current = stages.find((s) => s.n === at)!;

  useEffect(() => {
    const fromHash = () => {
      const n = window.location.hash.replace('#stage-', '');
      if (stages.some((s) => s.n === n)) setPicked(n);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    return () => window.removeEventListener('hashchange', fromHash);
  }, [stages]);

  const pick = (e: MouseEvent, n: string) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    setPicked(n);
    setList(false);
    window.history.replaceState(window.history.state, '', `#stage-${n}`);
    window.scrollTo({ top: 0 });
  };

  return (
    <div className="ln-shell ln-shell--stages">
      <nav className="ln-side" aria-label="Stages">
        <h1>Seven stages, in order</h1>
        <button type="button" className="ln-more" aria-expanded={list} aria-controls="stage-list" onClick={() => setList((v) => !v)}>
          <span>
            <i>{current.n}</i> {current.title}
          </span>
          {list ? 'Close' : 'All stages'}
        </button>
        <div id="stage-list" className="ln-list" data-shut={list ? undefined : ''}>
          <ol>
            {stages.map((s) => {
              const all = chaptersOf(s);
              const isDone = done.has(`s:${s.n}`);
              return (
                <li key={s.n}>
                  <a href={`#stage-${s.n}`} aria-current={s.n === at ? 'true' : undefined} onClick={(e) => pick(e, s.n)}>
                    <i>{s.n}</i>
                    <span>{s.title}</span>
                    <small>{all.length ? `${finished(all, done)} of ${all.length}` : isDone ? 'done' : 'your lab'}</small>
                  </a>
                </li>
              );
            })}
          </ol>
          <h2>Keep beside you</h2>
          <ul>
            {shelf.map((s) => (
              <li key={s.href}>
                <Link href={s.href}>
                  <span>{s.name}</span>
                  <small>{s.count}</small>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </nav>

      <div>
        {stages.map((s) => {
          const lessons = s.guides.length > 0;
          const isDone = done.has(`s:${s.n}`);
          return (
            <section key={s.n} id={`stage-${s.n}`} className="ln-stage" data-shut={s.n === at ? undefined : ''} aria-labelledby={`stage-${s.n}-name`}>
              <p className="ln-meta">
                Stage {s.n}, {lessons ? `${s.level!.toLowerCase()}, ${s.minutes} min read, then lab time` : 'in your own lab'}
              </p>
              <h2 id={`stage-${s.n}-name`}>{s.title}</h2>
              <p className="ln-line">{s.line}</p>
              <div className="ln-body">
                <div>
                  {lessons ? (
                    <ChapterRows stage={s} done={done} next={next?.stage.n === s.n ? next : null} />
                  ) : (
                    <div className="ln-own">
                      <p>{s.practice}</p>
                      <button type="button" className="ln-btn ln-btn--line ln-js" aria-pressed={isDone} onClick={() => mark(`s:${s.n}`, !isDone)}>
                        {isDone ? 'Done. Undo' : 'I did this'}
                      </button>
                    </div>
                  )}
                </div>
                <aside>
                  <h3>After this stage you can</h3>
                  <ul>
                    {s.can.map((c) => (
                      <li key={c}>{c}</li>
                    ))}
                  </ul>
                  {lessons ? (
                    <>
                      <h3>Keep open</h3>
                      <ul>
                        {s.cheatsheets.map((c) => (
                          <li key={c.href}>
                            <a href={c.href} target="_blank" rel="noopener noreferrer">
                              <b>{c.title}</b>
                              <small>Cheatsheet, PDF</small>
                            </a>
                          </li>
                        ))}
                        {s.attacks.map((a) => (
                          <li key={a.href}>
                            <Link href={a.href}>
                              <b>{a.title}</b>
                              <small>Attack, step by step</small>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </>
                  ) : (
                    <>
                      <h3>Read first</h3>
                      <ul>
                        <li>
                          <a href={WRITEUPS} target="_blank" rel="noopener noreferrer">
                            <b>Finished writeups</b>
                            <small>Use them as a model for your report</small>
                          </a>
                        </li>
                      </ul>
                    </>
                  )}
                </aside>
              </div>
            </section>
          );
        })}
        <p className="ln-note">Your progress is saved in this browser only. Nothing is sent anywhere.</p>
      </div>
    </div>
  );
}
