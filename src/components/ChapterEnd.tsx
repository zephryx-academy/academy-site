'use client';

import Link from 'next/link';
import type { CourseStage } from '@/lib/courseTypes';
import { useProgress } from '@/lib/progress';

type To = { href: string; label: string };

/**
 * The foot of a chapter. The red button marks the chapter finished and goes on.
 * It is a plain link, so without JavaScript it still goes on.
 */
export default function ChapterEnd({ id, stages, back, next }: { id: string; stages: [CourseStage]; back: To; next: To }) {
  const { done, mark } = useProgress(stages);
  const isDone = done.has(id);
  return (
    <div className="ln-end">
      <div>
        <Link href={back.href} className="ln-btn ln-btn--line">
          {back.label}
        </Link>
        <Link href={next.href} className="ln-btn" onClick={() => mark(id, true)}>
          {isDone ? next.label : `Finish, ${next.label[0].toLowerCase()}${next.label.slice(1)}`}
        </Link>
      </div>
      <p role="status">
        {isDone ? (
          <>
            You finished this chapter.{' '}
            <button type="button" onClick={() => mark(id, false)}>
              Undo
            </button>
          </>
        ) : null}
      </p>
    </div>
  );
}
