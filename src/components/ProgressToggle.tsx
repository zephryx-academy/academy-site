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
      className={`inline-flex items-center gap-2.5 border px-5 py-3 font-mono text-sm transition-colors ${
        isDone
          ? 'border-signal/60 bg-signal/10 text-signal'
          : 'border-line text-ink-dim hover:border-red-deep/60 hover:text-red-blood'
      }`}
    >
      <span
        aria-hidden
        className={`flex h-4 w-4 items-center justify-center border text-[11px] leading-none ${
          isDone ? 'border-signal bg-signal text-void' : 'border-ink-faint'
        }`}
      >
        {isDone ? '✓' : ''}
      </span>
      {isDone ? doneLabel : todoLabel}
    </button>
  );
}
