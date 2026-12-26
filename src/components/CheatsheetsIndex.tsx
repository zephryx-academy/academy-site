'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';
import { formatDate, formatBytes } from '@/lib/format';
import { CHEATSHEET_CATEGORIES, type Cheatsheet, type CheatsheetCategory } from '@/lib/cheatsheetTypes';
import { MAILBOX } from '@/lib/site';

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
    () => ['All' as const, ...CHEATSHEET_CATEGORIES.filter((k) => cheatsheets.some((c) => c.category === k))],
    [cheatsheets],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cheatsheets.filter((c) => {
      if (category !== 'All' && c.category !== category) return false;
      if (!q) return true;
      return (
        c.title.toLowerCase().includes(q) ||
        c.excerpt.toLowerCase().includes(q) ||
        c.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [cheatsheets, category, query]);

  return (
    <div>
      <div className="st-tools">
        <div className="st-tabs" role="tablist" aria-label="Filter by category">
          {categories.map((c) => (
            <button key={c} type="button" role="tab" aria-selected={c === category} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 64))}
          maxLength={64}
          placeholder="Find a cheatsheet"
          aria-label="Search cheatsheets"
          spellCheck={false}
          autoComplete="off"
          className="st-find"
        />
      </div>

      <p className="st-count" role="status">
        {filtered.length} {filtered.length === 1 ? 'cheatsheet' : 'cheatsheets'}
        {category !== 'All' ? ` in ${category}` : ''}
        {query ? ` with “${query}”` : ''}
      </p>

      {filtered.length > 0 ? (
        <ul className="st-items">
          {filtered.map((c) => (
            <li key={c.slug}>
              <p className="st-meta">
                <b>{c.category}</b>
                PDF, {formatBytes(c.sizeBytes)}
                <br />
                {formatDate(c.date)}
              </p>
              <div>
                <h2>
                  <a href={`/cheatsheets/${c.file}`} target="_blank" rel="noopener noreferrer">
                    {c.title}
                  </a>
                </h2>
                <p>{c.excerpt}</p>
                {guideSlugs[c.slug] ? (
                  <p>
                    <Link href={`/guides/${guideSlugs[c.slug]}/`} className="pg-in">
                      The full lesson, with a lab and the log trail
                    </Link>
                  </p>
                ) : null}
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="st-none">
          <h2>Nothing matches</h2>
          <p className="mt-3">Try a shorter word, or clear the filter.</p>
          <button
            type="button"
            className="pg-btn"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
          >
            Clear the filter
          </button>
        </div>
      )}

      <section className="pg-end">
        <h2>Missing a topic?</h2>
        <p>
          Email{' '}
          <a href={`mailto:${MAILBOX.address}`} className="pg-in">
            {MAILBOX.address}
          </a>{' '}
          and tell me what you want covered.
        </p>
      </section>
    </div>
  );
}
