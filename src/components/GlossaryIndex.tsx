'use client';

import { useMemo, useState } from 'react';
import Finder from '@/components/Finder';
import { GLOSSARY_CATEGORIES, type GlossaryCategory, type GlossaryTerm } from '@/lib/glossary';
import { slugify } from '@/lib/guideMarkdown';

/** Every word from A to Z. It filters in memory, like CheatsheetsIndex. */
export default function GlossaryIndex({ terms }: { terms: GlossaryTerm[] }) {
  const [category, setCategory] = useState<'All' | GlossaryCategory>('All');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return terms
      .filter(
        (t) =>
          (category === 'All' || t.category === category) &&
          (!q || t.term.toLowerCase().includes(q) || t.definition.toLowerCase().includes(q)),
      )
      .sort((a, b) => a.term.localeCompare(b.term));
  }, [terms, category, query]);

  return (
    <Finder
      categories={GLOSSARY_CATEGORIES}
      category={category}
      setCategory={setCategory}
      query={query}
      setQuery={setQuery}
      find="a word"
      count={`${filtered.length} ${filtered.length === 1 ? 'word' : 'words'}`}
    >
      {filtered.length ? (
        <dl className="ln-facts ln-words">
          {filtered.map((t) => (
            <div key={t.term} id={slugify(t.term)}>
              <dt>
                {t.term}
                <small>{t.category}</small>
              </dt>
              <dd>{t.definition}</dd>
            </div>
          ))}
        </dl>
      ) : null}
    </Finder>
  );
}
