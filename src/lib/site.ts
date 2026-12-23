/**
 * Single source of truth for identity, links and metadata.
 * Nothing else in the app should hardcode a link or an email address.
 */

export const SITE = {
  name: 'Zephryx Academy',
  short: 'Academy',
  parentName: 'Zephryx',
  parentUrl: 'https://zephryx.in',
  domain: 'academy.zephryx.in',
  url: 'https://academy.zephryx.in',
  tagline: 'Free, hands-on offensive security education, from a SOC analyst whose passion is breaking in.',
  description:
    'Zephryx Academy is free offensive security and pentesting education from a SOC analyst with a passion for penetration testing: lab-first guides that show each technique and the log trail it leaves, plus cheatsheets, a glossary and a learning roadmap. No paywall, no login.',
  locale: 'en_IN',
} as const;

export const MAILBOX = {
  address: 'academy@zephryx.in',
} as const;

/**
 * The rest of the network.
 *
 * Hostnames belong here rather than inline in a page, same rule as everything
 * else in this file. The research corpus moved to its own domain, which is the
 * sort of change that quietly falsifies any hostname written out by hand
 * somewhere else in the tree.
 */
export const NETWORK = [
  {
    href: 'https://zephryx.in/',
    host: 'zephryx.in',
    blurb: 'instructor & portfolio',
  },
  {
    href: 'https://writeups.zephryx.in/',
    host: 'writeups.zephryx.in',
    blurb: 'research & writeups',
  },
  {
    href: 'https://security.zephryx.in/',
    host: 'security.zephryx.in',
    blurb: 'pentest services',
  },
] as const;

/**
 * The academy's own accounts. Personal profiles (X, LinkedIn, GitHub,
 * Mastodon, CTF accounts) live on zephryx.in, which the NETWORK list above
 * links to, so they are deliberately not repeated here.
 */
export type SocialLink = { id: string; label: string; handle: string; href: string };

export const SOCIALS: readonly SocialLink[] = [
  { id: 'youtube', label: 'YouTube', handle: '@zephryxacademy', href: 'https://www.youtube.com/@zephryxacademy' },
  { id: 'instagram', label: 'Instagram', handle: '@zephryx.academy', href: 'https://www.instagram.com/zephryx.academy' },
  { id: 'threads', label: 'Threads', handle: '@zephryx.academy', href: 'https://www.threads.com/@zephryx.academy' },
];

export const NAV = [
  { href: '/', label: 'Home', cmd: '~' },
  { href: '/roadmap/', label: 'Roadmap', cmd: 'map' },
  { href: '/guides/', label: 'Guides', cmd: 'read' },
  { href: '/attacks/', label: 'Attacks', cmd: 'run' },
  { href: '/cheatsheets/', label: 'Cheatsheets', cmd: 'find' },
  { href: '/glossary/', label: 'Glossary', cmd: 'grep' },
  { href: '/about/', label: 'About', cmd: 'whoami' },
] as const;
