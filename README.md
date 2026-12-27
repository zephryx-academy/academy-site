# zephryx-academy

The site behind [academy.zephryx.in](https://academy.zephryx.in) — Zephryx Academy,
a hands-on offensive security training ground.

Free offensive security education in seven stages: lessons on `/guides/`, attacks
step by step, cheatsheets and a glossary. No waitlist, no signup, no paywall —
whether anything paid gets added is a separate decision for later.

## Stack

- **Next.js 15** (App Router), built as a fully static export to `out/`
- **Tailwind CSS 4** via `@tailwindcss/postcss`
- **Cloudflare Workers** serving `out/` as static assets — `worker/index.ts`
  has no API surface right now: it redirects old addresses and forwards the rest
  to the static assets

Same shape as [zephryx.in](https://github.com/zephryxsec/zephryx.in), deployed as
its own Worker so a bad push here can't take the main site down.

## Local development

```bash
npm install
npm run dev          # next dev on :3000
npm run build        # static export to out/
npm run preview      # build + wrangler dev — the full stack
```

`npm run lint` is not usable (no ESLint config; `next lint` drops into an
interactive setup prompt). Use `npx tsc --noEmit` plus `npm run build`.

## Deploying

See [DEPLOY.md](DEPLOY.md) for first-time Cloudflare setup — the custom domain
and verification steps.

```bash
npm run deploy       # build + wrangler deploy
```

## Adding a lesson

Lessons are Markdown files in `content/guides/`. Each `##` heading becomes a
chapter with its own page, and the build stops if something in a file is wrong.
See `CLAUDE.md` for the format, and for what has to be true before `/courses/`
comes back.
