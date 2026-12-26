'use client';

import { useMemo, useState } from 'react';
import { GLOSSARY_CATEGORIES, type GlossaryTerm } from '@/lib/glossary';
import { slugify } from '@/lib/guideMarkdown';

const CATEGORIES = ['All', ...GLOSSARY_CATEGORIES] as const;

/**
 * Client-side filtering only, same shape as CheatsheetsIndex — the list is a
 * compile-time array of first-party data, matching happens in memory, and
 * every match renders as a plain text node.
 */
export default function GlossaryIndex({ terms }: { terms: GlossaryTerm[] }) {
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms
      .filter((t) => {
        if (category !== 'All' && t.category !== category) return false;
        if (!q) return true;
        return t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q);
      })
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [terms, category, query]);

  return (
    <div>
      <div className="st-tools">
        <div className="st-tabs" role="tablist" aria-label="Filter by category">
          {CATEGORIES.map((c) => (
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
          placeholder="Find a word"
          aria-label="Search glossary"
          spellCheck={false}
          autoComplete="off"
          className="st-find"
        />
      </div>

      <p className="st-count" role="status">
        {filtered.length} {filtered.length === 1 ? 'word' : 'words'}
        {category !== 'All' ? ` in ${category}` : ''}
        {query ? ` with “${query}”` : ''}
      </p>

      {filtered.length > 0 ? (
        <dl className="st-items">
          {filtered.map((t) => (
            <div key={t.term} id={slugify(t.term)}>
              <dt>
                {t.term}
                <span>{t.category}</span>
              </dt>
              <dd>{t.definition}</dd>
            </div>
          ))}
        </dl>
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
    </div>
  );
}
