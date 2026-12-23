'use client';

/**
 * "On this page" for screens too narrow for the side rail. A native
 * <details>, so it opens without JavaScript too; the click handler only
 * closes it once a section is picked. It sticks under the header because
 * guides run to dozens of phone screens, and the list overlays the text
 * instead of pushing it down, so opening it never loses the reader's place.
 */
export default function GuideToc({ toc }: { toc: { id: string; text: string }[] }) {
  if (toc.length < 2) return null;

  return (
    <nav aria-label="On this page" className="sticky top-16 z-40 mt-8 lg:hidden">
      <details className="group relative border border-line bg-surface">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-4 px-4 font-mono text-[13px] text-ink [&::-webkit-details-marker]:hidden">
          <span>
            On this page <span className="text-ink-dim">· {toc.length} sections</span>
          </span>
          <span aria-hidden className="text-red-blood transition-transform group-open:rotate-45">
            +
          </span>
        </summary>
        <ol className="absolute inset-x-[-1px] top-full max-h-[60vh] overflow-y-auto border border-line bg-surface py-2 shadow-lg">
          {toc.map((h) => (
            <li key={h.id}>
              <a
                href={`#${h.id}`}
                onClick={(e) => e.currentTarget.closest('details')?.removeAttribute('open')}
                className="flex min-h-11 items-center px-4 py-2 text-[14px] leading-snug text-ink-dim hover:text-red-blood"
              >
                {h.text}
              </a>
            </li>
          ))}
        </ol>
      </details>
    </nav>
  );
}
