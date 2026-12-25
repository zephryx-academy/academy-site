import Link from 'next/link';
import { MAILBOX, NAV, NETWORK, SITE, SOCIALS } from '@/lib/site';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative mt-24 border-t border-line/70 bg-abyss">
      <div className="px-[clamp(20px,3.5vw,50px)] py-12">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.3fr_0.8fr_0.9fr_0.9fr]">
          <div>
            <p className="font-mono text-[17px] font-bold tracking-tight text-ink">{SITE.domain}</p>
            <p className="mt-4 max-w-sm text-[16px] leading-relaxed text-ink-dim">{SITE.tagline}</p>
            <p className="mt-4 font-mono text-[14px] leading-relaxed text-ink-dim">
              A training ground from{' '}
              <a href={SITE.parentUrl} className="text-red-blood hover:text-red-blood">
                {SITE.parentName}
              </a>
              .
            </p>
            <p className="mt-3 font-mono text-[14px] leading-relaxed text-ink-dim">
              <a
                href={`mailto:${MAILBOX.address}`}
                className="text-red-blood hover:text-red-blood"
              >
                {MAILBOX.address}
              </a>
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="mb-4 font-mono text-[16px] font-bold text-ink">Pages</h2>
            <ul className="space-y-2.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-baseline gap-1.5 font-mono text-[15px] text-ink-dim transition-colors hover:text-red-blood"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="The Zephryx network">
            <h2 className="mb-4 font-mono text-[16px] font-bold text-ink">Other sites</h2>
            <ul className="space-y-3.5">
              {NETWORK.map((site) => (
                <li key={site.href}>
                  <a href={site.href} target="_blank" rel="noopener noreferrer" className="group block">
                    <span className="flex items-center gap-1.5 font-mono text-[15px] text-ink-dim transition-colors group-hover:text-red-blood">
                      {site.host}
                      <span className="text-[12px] text-ink-dim" aria-hidden>
                        ↗
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[14px] text-ink-dim">{site.blurb}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Follow the academy">
            <h2 className="mb-4 font-mono text-[16px] font-bold text-ink">Follow the academy</h2>
            <ul className="space-y-3.5">
              {SOCIALS.map((s) => (
                <li key={s.id}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer external" className="group block">
                    <span className="flex items-center gap-1.5 font-mono text-[15px] text-ink-dim transition-colors group-hover:text-red-blood">
                      {s.label}
                      <span className="text-[12px] text-ink-dim" aria-hidden>
                        ↗
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[14px] text-ink-dim">{s.handle}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line/60 pt-6 font-mono text-[14px] text-ink-dim sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.parentName}. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
