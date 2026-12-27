'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { chaptersOf, finished, whereNext, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

/** One card for each stage in `show`, with what this browser has finished in it. */
export default function StageCards({ stages, show, art }: { stages: CourseStage[]; show: string[]; art: Record<string, ReactNode> }) {
  const { done } = useProgress(stages);
  const now = whereNext(stages, done)?.stage;

  return (
    <ol className="ln-grid">
      {stages
        .filter((s) => show.includes(s.n))
        .map((s) => {
          const chapters = chaptersOf(s);
          const n = finished(chapters, done);
          const word = n === chapters.length ? 'Finished' : n ? 'Continue' : s === now ? 'Start here' : 'Open';
          return (
            <li key={s.n}>
              <Link href={`/guides/#stage-${s.n}`} className="ln-card">
                {art[s.n]}
                <span className="ln-card-text">
                  <strong>
                    <i>{s.n}</i> {s.title}
                  </strong>
                  <span>{s.line}</span>
                  <span className="ln-card-foot">
                    <span>
                      {chapters.length} chapters, {s.minutes} min read
                    </span>
                    <b>{word}</b>
                  </span>
                  <span className="ln-bar" aria-hidden>
                    <span style={{ width: `${(n / chapters.length) * 100}%` }} />
                  </span>
                </span>
              </Link>
            </li>
          );
        })}
    </ol>
  );
}
