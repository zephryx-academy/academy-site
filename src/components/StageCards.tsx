'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';
import { useProgress } from '@/lib/progress';

export type StageCard = { n: string; title: string; line: string; has: string; art: ReactNode };

/** The stages as a grid of drawings. Shows what this browser has marked done. */
export default function StageCards({ stages }: { stages: StageCard[] }) {
  const { done } = useProgress();
  const isDone = (s: StageCard) => done.has(`s:${s.n}`);
  const started = stages.some(isDone);
  const next = stages.find((s) => !isDone(s));

  return (
    <ol className="ac-cards">
      {stages.map((s) => {
        const state = isDone(s) ? 'done' : started && s === next ? 'now' : undefined;
        return (
          <li key={s.n} data-state={state}>
            <Link href={`/roadmap/#stage-${s.n}`}>
              {s.art}
              <span>
                <strong>
                  <i>{s.n}</i> {s.title}
                </strong>
                <span>{s.line}</span>
                <small>
                  {state === 'done' ? 'Done' : state === 'now' ? `You are here. ${s.has}` : s.has}
                </small>
              </span>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
