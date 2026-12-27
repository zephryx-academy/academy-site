'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import Finder from '@/components/Finder';
import { CHEATSHEET_CATEGORIES, type Cheatsheet, type CheatsheetCategory } from '@/lib/cheatsheetTypes';

/**
 * Client-side filtering only. The list is a compile-time array of first-party
 * metadata; matching happens in memory and every match renders as a plain text
 * node, so there is no injection surface here. Each card links straight to the
 * static PDF in /cheatsheets/ — there is no per-item route to keep in sync.
 */
export default function CheatsheetsIndex({
  cheatsheets,
  guideSlugs = {},
}: {
  cheatsheets: Cheatsheet[];
  /** cheatsheet slug -> slug of the written guide that covers it */
  guideSlugs?: Record<string, string>;
}) {
  const [category, setCategory] = useState<'All' | CheatsheetCategory>('All');
  const [query, setQuery] = useState('');

  // Only offer categories that have a sheet; an empty one is a dead end. A new
  // category's button appears by itself once its first sheet is published.
  const categories = useMemo(
    () => CHEATSHEET_CATEGORIES.filter((k) => cheatsheets.some((c) => c.category === k)),
    [cheatsheets],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cheatsheets.filter(
      (c) =>
        (category === 'All' || c.category === category) &&
        (!q || [c.title, c.line, c.excerpt, ...c.tags].some((t) => t.toLowerCase().includes(q))),
    );
  }, [cheatsheets, category, query]);

  return (
    <Finder
      categories={categories}
      category={category}
      setCategory={setCategory}
      query={query}
      setQuery={setQuery}
      find="a cheatsheet"
      count={`${filtered.length} ${filtered.length === 1 ? 'cheatsheet' : 'cheatsheets'}`}
    >
      {filtered.length ? (
        <ul className="ln-grid">
          {filtered.map((c) => (
            <li key={c.slug} className="ln-card">
              <img src={`/cheatsheets/${c.cover}`} width={800} height={400} alt="" loading="lazy" />
              <div className="ln-card-text">
                <h2>
                  <a href={`/cheatsheets/${c.file}`} target="_blank" rel="noopener noreferrer">
                    {c.title}
                  </a>
                </h2>
                <p>{c.line}</p>
                <div className="ln-card-foot">
                  <span>PDF, {c.pages} pages</span>
                  {guideSlugs[c.slug] ? <Link href={`/guides/${guideSlugs[c.slug]}/`}>Read the lesson</Link> : null}
                </div>
              </div>
            </li>
          ))}
        </ul>
      ) : null}
    </Finder>
  );
}
