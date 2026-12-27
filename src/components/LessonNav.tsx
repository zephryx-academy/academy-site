'use client';

import Link from 'next/link';
import { useState } from 'react';
import { chaptersOf, finished, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

/** The stage's chapters beside a lesson. `here` is the address of the open page. On a phone it folds. */
export default function LessonNav({ stages, here }: { stages: [CourseStage]; here: string }) {
  const [stage] = stages;
  const { done } = useProgress(stages);
  const [list, setList] = useState(false);
  const all = chaptersOf(stage);
  const n = finished(all, done);

  return (
    <nav className="ln-side" aria-label="Chapters">
      <p className="ln-meta">
        <Link href={`/guides/#stage-${stage.n}`}>Stage {stage.n}</Link>, {stage.level?.toLowerCase()}
      </p>
      <h2>{stage.title}</h2>
      <p className="ln-meta ln-count">
        {n} of {all.length} finished
      </p>
      <button type="button" className="ln-more" aria-expanded={list} aria-controls="chapter-list" onClick={() => setList((v) => !v)}>
        <span>
          {n} of {all.length} finished
        </span>
        {list ? 'Close' : 'All chapters'}
      </button>
      <div id="chapter-list" className="ln-list" data-shut={list ? undefined : ''}>
        {stage.guides.map((g) => (
          <div key={g.slug}>
            {stage.guides.length > 1 ? <h3>{g.title}</h3> : null}
            <ol>
              <li>
                <Link href={g.href} aria-current={g.href === here ? 'page' : undefined}>
                  <span>Before you start</span>
                </Link>
              </li>
              {g.chapters.map((c) => (
                <li key={c.id} data-done={done.has(c.id) || undefined}>
                  <Link href={c.href} aria-current={c.href === here ? 'page' : undefined}>
                    <span className="ln-mark" aria-hidden />
                    <span>
                      {c.title}
                      {done.has(c.id) ? <span className="sr-only"> (finished)</span> : null}
                    </span>
                  </Link>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </nav>
  );
}
