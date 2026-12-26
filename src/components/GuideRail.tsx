'use client';

import { useEffect, useState } from 'react';

/**
 * Desktop "On this page" rail with scroll-spy. The links render server-side as
 * plain anchors (this just adds an active highlight), so a reader without
 * JavaScript still gets a working table of contents — the highlight is the
 * only thing that needs the client.
 *
 * One IntersectionObserver watches every section heading; the last heading to
 * cross the top band wins. The rootMargin pulls the active line up as you read
 * past a heading rather than only when it reaches the very top.
 */
export default function GuideRail({ toc }: { toc: { id: string; text: string }[] }) {
  const [active, setActive] = useState<string>('');

  useEffect(() => {
    if (toc.length === 0) return;
    const headings = toc
      .map((h) => document.getElementById(h.id))
      .filter((el): el is HTMLElement => el !== null);
    if (headings.length === 0) return;

    const seen = new Map<string, boolean>();
    const pick = () => {
      // The topmost heading still intersecting the band is the current section.
      const current = headings.find((h) => seen.get(h.id));
      if (current) setActive(current.id);
    };

    const obs = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen.set(e.target.id, e.isIntersecting);
        pick();
      },
      // Top ~28% is the "you are here" band; bottom margin keeps only the
      // upper region active so short trailing sections don't steal focus.
      { rootMargin: '-96px 0px -68% 0px', threshold: 0 },
    );
    headings.forEach((h) => obs.observe(h));

    // Seed from scroll position on mount (e.g. a deep link or a refresh partway down).
    const seed = () => {
      let best = headings[0]?.id ?? '';
      for (const h of headings) {
        if (h.getBoundingClientRect().top <= 120) best = h.id;
      }
      setActive(best);
    };
    seed();

    return () => obs.disconnect();
  }, [toc]);

  return (
    <nav aria-label="On this page" className="sticky top-24 max-h-[calc(100vh-7.5rem)] overflow-y-auto pl-0.5">
      <h2 style={{ fontSize: 17, letterSpacing: '-0.02em' }}>On this page</h2>
      <ol className="mt-4 space-y-3 border-l-2 border-line pl-4 font-mono text-[15px] leading-snug">
        {toc.map((h) => {
          const on = h.id === active;
          return (
            <li key={h.id} className="relative">
              {on ? (
                <span
                  aria-hidden
                  className="absolute -left-[18px] top-0 h-full w-0.5 bg-red-blood"
                />
              ) : null}
              <a
                href={`#${h.id}`}
                aria-current={on ? 'location' : undefined}
                className={`transition-colors ${on ? 'font-semibold text-ink' : 'text-ink-dim hover:text-ink'}`}
              >
                {h.text}
              </a>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
