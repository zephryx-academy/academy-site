'use client';

import Link from 'next/link';
import { useProgress } from '@/lib/progress';

/**
 * The stages as stairs, first one at the bottom: the Academy signal with names
 * on it. The next stage to do is red, the ones this browser marked done are green.
 */
export default function StageStairs({ stages }: { stages: { n: string; title: string; has: string }[] }) {
  const { done } = useProgress();
  const next = stages.find((s) => !done.has(`s:${s.n}`));

  return (
    <ol className="ac-stairs">
      {stages.map((s, i) => {
        const state = done.has(`s:${s.n}`) ? 'done' : s === next ? 'now' : undefined;
        return (
          <li key={s.n} data-state={state} style={{ '--i': i } as React.CSSProperties}>
            <Link href={`/roadmap/#stage-${s.n}`}>
              <strong>
                <i>{s.n}</i> {s.title}
              </strong>
              <small>{state === 'done' ? 'Done' : state === 'now' ? (i ? 'You are here' : 'Start here') : s.has}</small>
            </Link>
          </li>
        );
      })}
    </ol>
  );
}
