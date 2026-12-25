'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress';

/** The seven stages in one row, coloured by what this browser has marked done. */
export default function StageStrip({ stages }: { stages: { n: string; title: string; has: string }[] }) {
  const { done } = useProgress();
  const next = stages.find((s) => !done.has(`s:${s.n}`));
  const started = done.size > 0;

  return (
    <ol className="ac-strip">
      {stages.map((s) => {
        const isDone = done.has(`s:${s.n}`);
        const isNext = s === next;
        return (
          <li key={s.n} data-state={isDone ? 'done' : isNext ? 'now' : undefined}>
            <Link href={`/roadmap/#stage-${s.n}`}>
              <b>{s.n}</b>
              <span>{s.title}</span>
              <small>{isDone ? 'Done' : isNext ? (started ? 'You are here' : 'Start here') : s.has}</small>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
