'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { NAV, SITE } from '@/lib/site';
import ThemeToggle from '@/components/ThemeToggle';

export default function Nav() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the drawer on route change, on Escape, and when the screen grows into
  // the desktop bar (a turned tablet). There the button is hidden, so an open
  // drawer would leave the page locked with no way to unlock it by touch.
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia('(min-width: 64rem)');
    const onGrow = () => desktop.matches && setOpen(false);
    window.addEventListener('keydown', onKey);
    desktop.addEventListener('change', onGrow);
    return () => {
      window.removeEventListener('keydown', onKey);
      desktop.removeEventListener('change', onGrow);
    };
  }, [open]);

  // Lock page scroll behind the drawer while it's open so it reads as a
  // modal, not a dropdown — otherwise the page scrolls underneath it.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  const isActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname.startsWith(href.replace(/\/$/, ''));

  return (
    <>
      {/* backdrop — closes the drawer on outside click, blocks the page behind it */}
      {open ? (
        <div
          className="fixed inset-x-0 bottom-0 top-16 z-40 bg-void/70 lg:hidden"
          onClick={() => setOpen(false)}
          aria-hidden
        />
      ) : null}
      <header
        // Tabbing past the last link would land on the page hidden behind the drawer.
        onBlur={(e) => {
          if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
        }}
        className={`fixed inset-x-0 top-0 z-50 border-b transition-colors duration-300 ${
          scrolled || open ? 'border-line bg-void' : 'border-transparent'
        }`}
      >
        <div className="flex h-16 items-center gap-6 px-[clamp(20px,3.5vw,50px)]">
          <Link
            href="/"
            className="mr-auto py-2 font-mono text-[17px] font-bold tracking-tight text-ink"
            aria-label={`${SITE.domain}, home`}
          >
            {SITE.domain}
          </Link>

          {/* desktop nav — home is the wordmark, so Home is only in the drawer */}
          <nav className="hidden items-center gap-[clamp(14px,1.8vw,26px)] lg:flex" aria-label="Primary">
            {NAV.filter((item) => item.href !== '/').map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                className={`group inline-flex items-center gap-1.5 py-2 font-mono text-[15px] font-medium transition-colors hover:text-ink ${
                  isActive(item.href)
                    ? 'text-ink underline decoration-red-blood decoration-2 underline-offset-8'
                    : 'text-ink-dim'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2.5">
            <ThemeToggle />

            {/* mobile toggle */}
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setOpen((v) => !v)}
              aria-expanded={open}
              aria-controls="mobile-nav"
              aria-label={open ? 'Close menu' : 'Open menu'}
              className="flex h-11 w-11 flex-col items-center justify-center gap-1.5 border border-line lg:hidden"
            >
              <span
                className={`h-px w-4 bg-ink transition-all duration-300 ${open ? 'translate-y-[3.5px] rotate-45' : ''}`}
              />
              <span
                className={`h-px w-4 bg-ink transition-all duration-300 ${open ? '-translate-y-[3.5px] -rotate-45' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* mobile drawer */}
        <div
          id="mobile-nav"
          className={`overflow-hidden bg-void transition-[max-height,opacity] duration-300 lg:hidden ${
            open ? 'max-h-[32rem] opacity-100' : 'max-h-0 opacity-0'
          }`}
        >
          {/* Scrolls on its own: on a phone held sideways the list is taller than the
              screen, and the page behind it is locked. */}
          <nav
            className="flex max-h-[calc(100dvh-4rem)] flex-col overflow-y-auto overscroll-contain border-t border-line px-[clamp(20px,3.5vw,50px)] py-2"
            aria-label="Mobile"
            aria-hidden={!open}
            // The route does not change when the tapped link is the page already open.
            onClick={(e) => {
              if ((e.target as HTMLElement).closest('a')) setOpen(false);
            }}
          >
            {NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? 'page' : undefined}
                tabIndex={open ? undefined : -1}
                className={`flex items-center justify-between border-b border-line py-3.5 font-mono text-[16px] last:border-0 ${
                  isActive(item.href) ? 'text-red-blood' : 'text-ink'
                }`}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
