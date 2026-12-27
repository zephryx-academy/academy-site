'use client';

import type { ReactNode } from 'react';

/** The filter buttons, the search box and the count above a list, or a way back when nothing matches. */
export default function Finder<C extends string>({
  categories,
  category,
  setCategory,
  query,
  setQuery,
  find,
  count,
  children,
}: {
  categories: readonly C[];
  category: C | 'All';
  setCategory: (c: C | 'All') => void;
  query: string;
  setQuery: (q: string) => void;
  /** What the search box finds, such as "a word". */
  find: string;
  count: string;
  /** The list, or null when nothing matches. */
  children: ReactNode;
}) {
  return (
    <>
      <div className="ln-tools">
        <div role="group" aria-label="Filter by topic">
          {(['All', ...categories] as const).map((c) => (
            <button key={c} type="button" aria-pressed={c === category} onClick={() => setCategory(c)}>
              {c}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value.slice(0, 64))}
          maxLength={64}
          placeholder={`Find ${find}`}
          aria-label={`Find ${find}`}
          spellCheck={false}
          autoComplete="off"
        />
      </div>
      <p className="ln-found" role="status">
        {count}
        {category !== 'All' ? ` in ${category}` : ''}
        {query ? ` with “${query}”` : ''}
      </p>
      {children ?? (
        <div className="ln-own">
          <h2>Nothing matches</h2>
          <p>Try a shorter word, or clear the filter.</p>
          <button
            type="button"
            className="ln-btn"
            onClick={() => {
              setCategory('All');
              setQuery('');
            }}
          >
            Clear the filter
          </button>
        </div>
      )}
    </>
  );
}
