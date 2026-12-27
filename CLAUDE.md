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
- The stages point only at cheatsheets, guides and attacks. Don't add a
  `courseId`/course link onto a `Stage` in `src/lib/stages.ts` until a real
  course exists.
- `/tracks/` stays gone too; if courses come back, they live under
  `/courses/`, not `/tracks/`.

There is currently **no attack surface**: the site accepts no input anywhere.
`worker/index.ts` only sends old addresses to their new page and forwards the
rest to the static assets. If a form or endpoint gets added back, give it the same
layered treatment the old waitlist handler had (same-origin check, size caps, a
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
  written-guides pipeline. Each guide is a Markdown file with frontmatter
  (`title`, `date`, `stage`, `order`, `level`, `cheatsheet`, `summary`) and is
  parsed at build time by a deliberately small Markdown subset parser that emits a
  typed block tree rendered as React elements, never raw HTML. Anything outside
  the subset (nested callouts, bad link targets, duplicate heading ids, unknown
  cheatsheet slug) throws, so the build is the validator. Callouts:
  `:::detection Title`, `:::warning`, `:::lab`. Every fenced code block gets a copy
  button (the copy-controls rule above). A guide's `stage` is what attaches it to a
  stage, `order` is its reading position inside that stage (from 1; a duplicate or
  an unknown stage fails the build, and `date` never affects ordering), and its
  `cheatsheet` is what puts a "written guide" link on that cheatsheet's card. The
  guides of one stage must share one `level`. Claims about what a technique leaves
  in logs must be checked against a real capture before they are written; the Nmap
  guide's were.
- `src/lib/chapters.ts` cuts a guide into **chapters, one page for each `##`**
  (`/guides/<guide>/<chapter>/`), and `/guides/<guide>/` keeps the text before the
  first `##`: the scope and what you need. The address comes from the title.
  `## Port scanning {#old-id}` keeps an old heading id working, so when you rename a
  chapter, keep its id there. `OldAnchors.tsx` sends old `#heading` links on.
  A renamed chapter also gets a new address: add the old one to `REDIRECTS` in
  `worker/index.ts`, and know that a learner's mark on it is lost.
- **A chapter shows only the steps its text really has.** `::do` splits "Understand
  it" from "Do it", a `:::detection` callout is "Find your trail", `:::question` is
  "Check yourself", and `###` starts a step with its own name. Never add an empty or
  made-up step to make chapters look alike. A chapter is read on its own page, so do
  not write "above", "Part 3" or "Step 4": link the chapter by name.
- `src/lib/stages.ts` is the stage list and `src/lib/course.ts` joins it with the
  guides, attacks and cheatsheets. Home, `/guides/` and every lesson read that, so the
  counts cannot drift. A stage's `can` lines must be taught in its lessons. A stage
  with no guide says so in `practice`: no "coming soon" cards.
- `public/labs/vulnlab.py` is a deliberately vulnerable, loopback-only,
  stdlib-only lab app used by the web-testing guide. It is a static download,
  not a service, so it adds no attack surface to this site. Keep it bound to
  127.0.0.1 with no flag to change that, keep the "do not expose" banner, and
  if you add a bug or change a route, re-run every command in the guide against
  it (the guide's exploit commands, fixes and log lines were all captured from
  real runs).
- `src/lib/progress.ts` is learner progress: `localStorage` only
  (`academy:progress:v1`, ids like `c:<guide>/<chapter>`, and `s:06` for a stage
  with no lessons), validated on read. Marks from before chapters (`g:<guide>`,
  `s:01`) turn into chapter marks on the first visit.
  No server, account or network, so the no-attack-surface posture holds.
- `public/_headers` carries the CSP and the rest of the security headers,
  applied at the edge because a static export has no server to set them.

## Home, Learn and the lessons

The owner picked these three designs in December 2026, after finding busier ones
"little complex": one simple shape that repeats, and structure you can see. They
share `src/app/learn.css` (prefix `ln-`). Headings here are Inter, not mono.

- **Home** has to say "you learn cybersecurity here" at a glance; cleverer openings
  were turned down for being puzzles first. One box starts or continues, then one
  card for each stage, grouped by level. One drawing per stage (`StageArt.tsx`),
  and each must stay true.
- **`/guides/` is Learn**: the stages on the left, one stage's chapters on the right.
  `/guides/#stage-02` opens a stage. It replaced `/roadmap/`, which
  `worker/index.ts` sends here. Every stage is in the HTML, so without JavaScript all
  of them are open.
- **A lesson** has its stage's chapters on the left and its steps on the right. The red
  button at the end marks the chapter finished and goes on; it is a plain link, so it
  also works without JavaScript. On a small screen the list on the left folds.
- Red is for the next thing to do: Start, Continue, Finish.
- **The strip under the header is progress**: grey noise, and red for the part that is
  finished (`ProgressStrip.tsx`). Its label says the numbers.
- "Continue" is the first unfinished chapter after the one finished last (`whereNext`
  in `src/lib/courseTypes.ts`). A guide starts on its own page, never in chapter 1,
  so nobody misses the scope.
- Attacks, Cheatsheets, Glossary and About still have the older look (`pages.css`).
  Attacks and Cheatsheets are to get the home page's cards, Glossary and About a plain
  page with no list on the left.
- No points, ranks or leaderboards: they would need accounts.

**The lab on `/attacks/idor/` replays real answers.** `IdorLab.tsx` reads
`src/lib/idorLab.json`, which `scripts/record-idor-lab.py` writes by running
`vulnlab.py`, once as shipped and once with the guide's IDOR fix. Never edit that
JSON by hand. If the lab or the fix changes, run the script again. It sends nothing
anywhere, and the line under it says so. Keep both true: do not turn it into a call to
a real endpoint. Its styles are in `src/app/lab.css`.

`public/teacher.webp` is `public/whoami/portrait.webp` from `zephryx.in`, made
smaller. If that picture changes, make this one again.

## The design: the Academy signal

The same frame as `zephryx.in` (type, gutter, bar, footer, rows, buttons). The pages
other than home and the lessons use `src/app/pages.css`: prefix `pg-` is the shared
part, `st-` is what only this site has. Build a new page from `Hero` and `Row` in `src/components/Page.tsx`.

- **The signal climbs: one step up for each entry in `STAGES`**, then it starts
  again. A guide or an attack climbs only to its own stage. The caption is worked
  out from the same list, so keep it that way. The 404 has only noise.
- Home and the lessons have no signal, only the progress strip. The other pages keep it
  small enough that what is under it is in view.
- It moves for a few seconds and then stops, so it needs no pause button.
- Noise is grey and only signal is red. Red is for buttons and small accents, not
  whole sections, and the text on a red button is white.
- Every surface follows the theme, except the lab's log strip, which flips on purpose,
  and the commands in a lesson, which are dark on both and keep the dark tokens.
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
