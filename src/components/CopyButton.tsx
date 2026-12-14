'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * Copies the exact text it is given. The clipboard API is the only thing
 * touched: no network, no storage. If the browser refuses (insecure context,
 * permission), the label says so rather than pretending it worked.
 */
export default function CopyButton({ text, label = 'copy' }: { text: string; label?: string }) {
  const [state, setState] = useState<'idle' | 'ok' | 'fail'>('idle');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const onClick = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setState('ok');
    } catch {
      setState('fail');
    }
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setState('idle'), 1800);
  };

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={state === 'ok' ? 'Copied' : state === 'fail' ? 'Copy failed, select the text manually' : `Copy ${label}`}
      className="border border-line bg-void/70 px-2.5 py-1 font-mono text-[11px] text-ink-faint transition-colors hover:border-red-deep/60 hover:text-red-blood"
    >
      {state === 'ok' ? 'copied' : state === 'fail' ? 'press ctrl+c' : 'copy'}
    </button>
  );
}
