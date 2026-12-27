'use client';

import Link from 'next/link';
import type { CourseStage, Place } from '@/lib/courseTypes';

type Rows = {
  stage: CourseStage;
  done: ReadonlySet<string>;
  /** The next chapter to do, if it is in this stage. */
  next?: Place | null;
};

/** A stage's chapters as big rows. The next one to do has the page's one red button. */
export function ChapterRows({ stage, done, next, only }: Rows & { only?: string }) {
  const fresh = !stage.guides.some((g) => g.chapters.some((c) => done.has(c.id)));
  return stage.guides
    .filter((g) => !only || g.slug === only)
    .map((g) => (
      <div key={g.slug} className="ln-rows">
        {!only && stage.guides.length > 1 ? <h3>{g.title}</h3> : null}
        <ol>
          {!only ? (
            <li data-now={(next?.opensGuide && next.href === g.href) || undefined}>
              <Link href={g.href}>
                <span className="ln-title">Before you start</span>
                {next?.opensGuide && next.href === g.href ? <span className="ln-btn">{fresh ? 'Start' : 'Continue'}</span> : null}
              </Link>
            </li>
          ) : null}
          {g.chapters.map((c) => {
            const isDone = done.has(c.id);
            const now = next?.chapter.id === c.id && (only || !next.opensGuide);
            return (
              <li key={c.id} data-now={now || undefined} data-done={isDone || undefined}>
                <Link href={c.href}>
                  <span className="ln-mark" aria-hidden />
                  <span className="ln-n">{c.n}</span>
                  <span className="ln-title">{c.title}</span>
                  {isDone ? <small>Finished</small> : now ? <span className="ln-btn">{fresh ? 'Start' : 'Continue'}</span> : null}
                </Link>
              </li>
            );
          })}
        </ol>
      </div>
    ));
}
