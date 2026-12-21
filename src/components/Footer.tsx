import Link from 'next/link';
import { MAILBOX, NAV, NETWORK, SITE, SOCIALS } from '@/lib/site';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="relative z-10 mt-32 border-t border-line/70 bg-abyss/60 backdrop-blur-sm">
      <div className="mx-auto max-w-6xl px-5 py-14 sm:px-8">
        <div className="grid gap-10 sm:grid-cols-2 md:grid-cols-[1.3fr_0.8fr_0.9fr_0.9fr]">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center border border-red-deep/60 bg-red-ash/20 font-mono text-[13px] font-bold text-red-blood">
                Z
              </span>
              <span className="font-mono text-[15px] font-semibold text-ink">
                zephryx<span className="text-red-blood">/academy</span>
              </span>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-dim">{SITE.tagline}</p>
            <p className="mt-4 font-mono text-[11px] leading-relaxed text-ink-faint">
              A training ground from{' '}
              <a href={SITE.parentUrl} className="text-red-blood hover:text-red-blood">
                {SITE.parentName}
              </a>
              .
            </p>
            <p className="mt-3 font-mono text-[11px] leading-relaxed text-ink-faint">
              <a
                href={`mailto:${MAILBOX.address}`}
                className="text-red-blood hover:text-red-blood"
              >
                {MAILBOX.address}
              </a>
            </p>
          </div>

          <nav aria-label="Footer">
            <h2 className="mb-4 font-mono text-[11px] tracking-[0.3em] text-ink-faint">ROUTES</h2>
            <ul className="space-y-2.5">
              {NAV.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className="group flex items-baseline gap-1.5 font-mono text-sm text-ink-dim transition-colors hover:text-red-blood"
                  >
                    {item.label}
                    <span className="text-[10px] text-ink-faint transition-colors group-hover:text-red-blood" aria-hidden>
                      {item.cmd}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="The Zephryx network">
            <h2 className="mb-4 font-mono text-[11px] tracking-[0.3em] text-ink-faint">NETWORK</h2>
            <ul className="space-y-3.5">
              {NETWORK.map((site) => (
                <li key={site.href}>
                  <a href={site.href} target="_blank" rel="noopener noreferrer" className="group block">
                    <span className="flex items-center gap-1.5 font-mono text-sm text-ink-dim transition-colors group-hover:text-red-blood">
                      {site.host}
                      <span className="text-[10px] text-ink-faint" aria-hidden>
                        ↗
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-faint">{site.blurb}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <nav aria-label="Follow the academy">
            <h2 className="mb-4 font-mono text-[11px] tracking-[0.3em] text-ink-faint">FOLLOW THE ACADEMY</h2>
            <ul className="space-y-3.5">
              {SOCIALS.map((s) => (
                <li key={s.id}>
                  <a href={s.href} target="_blank" rel="noopener noreferrer external" className="group block">
                    <span className="flex items-center gap-1.5 font-mono text-sm text-ink-dim transition-colors group-hover:text-red-blood">
                      {s.label}
                      <span className="text-[10px] text-ink-faint" aria-hidden>
                        ↗
                      </span>
                    </span>
                    <span className="mt-0.5 block text-[11px] text-ink-faint">{s.handle}</span>
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        <div className="mt-10 flex flex-col gap-3 border-t border-line/60 pt-6 font-mono text-[11px] text-ink-faint sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} {SITE.parentName}. All rights reserved.</p>
          <p className="flex items-center gap-2">
            <span className="inline-block h-1.5 w-1.5 rounded-full bg-signal" />
            status: free education, live now
          </p>
        </div>
      </div>
    </footer>
  );
}
