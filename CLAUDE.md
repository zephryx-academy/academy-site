# Working notes for this repo

Next.js 15 App Router, static export (`out/`) served by Cloudflare Workers.
Sibling of `zephryx.in` and deliberately a separate Worker — the two deploy
independently so a bad push here can't take the main site down.

**No waitlist, no paid tracks, no lead capture.** That was the earlier
posture; it was deliberately removed. This site is free offensive security and
pentesting education, full stop, for now. `/cheatsheets/` is the free
quick-reference PDF library (migrated over from `zephryx.in` so all study
material lives on this domain).

The course section (`/courses/`, a design preview with sample data) has been
**removed again, for the second time**. It was added once as a `/tracks/`
catalog, pulled because the courses were mostly unwritten and a
half-delivered promise did more harm than none, added back as an explicitly
labelled design preview to get the catalog/player UI designed ahead of
content, and is now pulled a second time because a design preview with no
real lessons still reads as "courses, except not really" to a visitor — the
written-guides pipeline is this site's actual content now, and that's the
better thing to point people at. **Do not add `/courses/` back a third time
on a hunch.** Bring it back only once there is a real course with real
lessons to publish, at which point:

- `src/lib/courses.ts`, the `CourseCard`/`CoursePlayer`/`CourseCover`/
  `CoursesIndex`/`EnrollButton`/`CurriculumList` components, and the
  `/courses/`, `/courses/[slug]/` and `/courses/[slug]/learn/` routes were
  deleted outright rather than commented out — check git history (the commit
  that removed them) for a design to restart from, same as the `/tracks/`
  removal before it.
- `/roadmap/` points only at cheatsheets and guides. Don't add a
  `courseId`/course link onto a `Stage` in `src/lib/stages.ts` until a real
  course exists.
- `/tracks/` stays gone too; if courses come back, they live under
  `/courses/`, not `/tracks/`.

There is currently **no attack surface**: the site accepts no input anywhere.
`worker/index.ts` does nothing but forward every request to the static
assets. If a form or endpoint gets added back, give it the same layered
treatment the old waitlist handler had (same-origin check, size caps, a
honeypot, DNS check on any email domain) — that discipline was correct, it's
just unused right now.

## Where things live

- `src/lib/site.ts` is the single source of truth for identity and nav.
  Nothing else should hardcode a link or an email address.
- `content/cheatsheets/` + `src/lib/cheatsheets.ts` are the cheatsheets
  pipeline, ported from `zephryx.in`'s: frontmatter-only `.md` files, each
  naming a PDF under `public/cheatsheets/`. The build throws if a cheatsheet's
  `file` field is malformed or the PDF is missing — the build is the
  validator, same rule as the sibling repo. `CheatsheetsIndex.tsx` is a
  standalone client filter (category + local text match); it does not pull in
  `zephryx.in`'s cross-content search machinery, because this site has no
  writeups or detections to cross-link against.
- `content/guides/` + `src/lib/guides.ts` + `src/lib/guideMarkdown.ts` are the
  written-guides pipeline (`/guides/`, `/guides/[slug]/`). Each guide is a
  Markdown file with frontmatter (`title`, `date`, `stage`, `order`,
  `level`, `cheatsheet`, `summary`) and is parsed at build time by a deliberately small
  Markdown subset parser that emits a typed block tree rendered as React
  elements, never raw HTML. Anything outside the subset (nested callouts, bad
  link targets, duplicate heading ids, unknown cheatsheet slug) throws, so the
  build is the validator. Callouts: `:::detection Title`, `:::warning`,
  `:::lab`. Every fenced code block gets a copy button (the copy-controls rule
  above). A guide's `stage` is what attaches it to a roadmap stage, `order`
  is its reading position inside that stage (from 1; a duplicate or an unknown
  stage fails the build, and `date` never affects ordering), and its
  `cheatsheet` is what puts a "written guide" link on that cheatsheet's card.
  Claims about what a technique leaves in logs must be checked against a real
  capture before they are written; the Nmap guide's were.
- `src/lib/stages.ts` is the stage list. `/roadmap/` and `/guides/` both render
  from it. `/guides/` skips a stage with nothing in it: no "coming soon" cards.
- `public/labs/vulnlab.py` is a deliberately vulnerable, loopback-only,
  stdlib-only lab app used by the web-testing guide. It is a static download,
  not a service, so it adds no attack surface to this site. Keep it bound to
  127.0.0.1 with no flag to change that, keep the "do not expose" banner, and
  if you add a bug or change a route, re-run every command in the guide against
  it (the guide's exploit commands, fixes and log lines were all captured from
  real runs).
- `src/lib/progress.ts` is learner progress: `localStorage` only
  (`academy:progress:v1`, ids like `s:01`, `g:<slug>`), validated on read.
  No server, account or network, so the no-attack-surface posture holds.
- `public/_headers` carries the CSP and the rest of the security headers,
  applied at the edge because a static export has no server to set them.

## The home page and the roadmap map

Home has to say "you learn cybersecurity here" at a glance: the owner turned
down cleverer openings (December 2026) for being puzzles first. The order is what
this is, the stages, a lab to try, then the shelves. Both pages use `src/app/academy.css` (prefix `ac-`).

- **The lab replays real answers.** `HomeLab.tsx` reads
  `src/lib/homeLab.json`, which `scripts/record-home-lab.py` writes by running
  `vulnlab.py`, once as shipped and once with the guide's IDOR fix. Never edit
  that JSON by hand. If the lab or the fix changes, run the script again.
- It sends nothing anywhere, and the line under it says so. Keep both true: do
  not turn it into a call to a real endpoint.
- **The map has one place per stage** (`AT` in `RoadmapMap.tsx`), so adding a
  stage to `stages.ts` needs a new point there or the build throws. An attack
  shows up under the stage of the guide it links to.
- `/roadmap/#stage-02` opens a stage. The home page cards link that way.
- What a stage contains comes from `src/lib/stageContent.ts` for both pages, so the
  counts cannot drift. `StageArt.tsx` holds one drawing per stage; a stage without
  one shows as text.
- Without JavaScript every stage is open and the lab hides its buttons.
- No points, ranks or leaderboards: they would need accounts.

## The design: the Academy signal

The same frame as `zephryx.in` (type, gutter, bar, footer, rows, buttons). Inner
pages use `src/app/pages.css`: prefix `pg-` is the shared part, `st-` is what only
this site has. Build a new page from `Hero` and `Row` in `src/components/Page.tsx`.

- **The signal climbs: one step up for each entry in `STAGES`**, then it starts
  again. A guide or an attack climbs only to its own stage. The caption is worked
  out from the same list, so keep it that way. The 404 has only noise.
- **The home page opens with the site's own job, not the signal** (the owner's call,
  December 2026: with one big signal on each, the sites looked alike). Here it is
  the stages as stairs (`StageStairs.tsx`), first one at the bottom, with this
  browser's progress. Inner pages keep the signal, small enough that the lessons
  under it are in view.
- It moves for a few seconds and then stops, so it needs no pause button.
- Noise is grey and only signal is red. Red is for buttons and small accents, not
  whole sections, and the text on a red button is white.
- Every surface follows the theme, except the lab's log strip, which flips on purpose.
- No `$` prompts, window dots, blinking cursors, glow, clipped corners or spaced-out
  capital labels. Keep the technical identity in type and structure.
- `ServerAnswer` on the 404 prints the status and headers it really got.

## Other things worth knowing

- `npm run lint` is not usable — there's no ESLint config, so `next lint` drops
  into an interactive setup prompt. Use `npx tsc --noEmit` plus `npm run build`.
- The CSP is `default-src 'self'`. Any external script, font or analytics origin
  needs `public/_headers` widened first, and that should be a deliberate
  decision rather than a fix for a broken embed.
- When the paid course content arrives, follow the same shape the cheatsheets
  pipeline already established: Markdown under `content/`, rendered at build
  time, with the build acting as the validator. `zephryx.in`'s CLAUDE.md also
  carries a standing rule about copy controls on anything a reader might take
  (fenced code blocks, single values); it applies here the moment this site
  publishes commands or rules, not just PDFs.
