'use client';

import { useProgress } from '@/lib/progress';

export default function ProgressToggle({ id, doneLabel, todoLabel }: { id: string; doneLabel: string; todoLabel: string }) {
  const { done, toggle } = useProgress();
  const isDone = done.has(id);
  return (
    <button
      type="button"
      onClick={() => toggle(id)}
      aria-pressed={isDone}
      className={`pg-btn gap-3 ${isDone ? 'pg-btn--line' : ''}`}
    >
      <span
        aria-hidden
        className={`flex h-5 w-5 items-center justify-center border text-[14px] leading-none ${
          isDone ? 'border-signal bg-signal text-void' : 'border-white'
        }`}
      >
        {isDone ? '✓' : ''}
      </span>
      {isDone ? doneLabel : todoLabel}
    </button>
  );
}
