'use client';

import { useEffect } from 'react';

/**
 * A guide used to be one long page, so an old link can point at a heading in it
 * (/guides/<slug>/#<heading>). This sends such a link to the chapter that has the
 * heading now.
 */
export default function OldAnchors({ to }: { to: Record<string, string> }) {
  useEffect(() => {
    const go = () => {
      const id = window.location.hash.slice(1);
      if (Object.hasOwn(to, id)) window.location.replace(to[id]);
    };
    go();
    window.addEventListener('hashchange', go);
    return () => window.removeEventListener('hashchange', go);
  }, [to]);
  return null;
}
