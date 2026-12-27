'use client';

import Link from 'next/link';
import { chaptersOf, finished, whereNext, type CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

/** The box beside the headline: the first lesson, or the place this browser stopped at. */
export default function HomeStart({ stages }: { stages: CourseStage[] }) {
  const { done } = useProgress(stages);
  const next = whereNext(stages, done);
  const last = stages[stages.length - 1];

  if (!next) {
    return (
      <div className="ln-start">
        <p>You finished every chapter</p>
        <h2>{last.title}</h2>
        <p>Stage {last.n}, on your own</p>
        <Link href={`/guides/#stage-${last.n}`} className="ln-btn">
          Open the last stage
        </Link>
      </div>
    );
  }

  const fresh = finished(stages.flatMap(chaptersOf), done) === 0;
  return (
    <div className="ln-start">
      <p>{fresh ? 'New here? Begin with' : 'Your next chapter'}</p>
      <h2>{next.chapter.title}</h2>
      <p>
        Stage {next.stage.n}, chapter {next.chapter.n} of {chaptersOf(next.stage).length}
      </p>
      <Link href={next.href} className="ln-btn">
        {fresh ? 'Start the first lesson' : 'Continue'}
      </Link>
    </div>
  );
}
