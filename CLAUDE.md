# CLAUDE.md — Day One Germany

Technical handover for Claude Code. Read this first, then `docs/HANDOVER.md` (current state, what is next, how to verify).
Business context (positioning, market, funding, application documents) is **not** in this public repository. The owner keeps it privately and shares it in the chat when needed.

## The product
A freemium mobile web app (PWA): turns a newcomer's situation into a week-by-week plan for the first months in Germany. Menu: Plan (actions by week, guides in a closed "Good to know" group) · Topics (the same cards by subject, benefits inside; `/entitled` is the full benefits list) · Discover (local ideas, city guides, People card; People is still a local-only fake door) · Words (glossary) · Me. A magnifier in the header opens the search.
Live: https://kriscanin1-cloud.github.io/germany-dayone/ (GitHub Pages, base path `/germany-dayone/`). No accounts; data stays on the device. Supabase (EU) is optional and gets only anonymous data.

## Working with the owner
- Talk to the owner in **Russian**. Code, comments, commit messages, UI text and docs are **English**.
- Style: short, plain wording; no AI-sounding phrases; no repetition; "freemium", not "free"; "first months", not "first 30 days".
- For large or expensive changes, ask first. Small ones: do them and report.
- The owner says "do everything in priority order" or "do stage N". Stage specs come as a document the owner pastes in; follow it literally.

## Hard rules (conditions of the owner for repository access)
- Work **only in this repository** (`kriscanin1-cloud/germany-dayone`). Do not add, list or open other repositories or the owner's account. That includes `actions/*` repositories (SHA lookups).
- Never ask for or accept the Supabase **service_role / secret key** or the **database password**. Only the publishable (anon) key is used; it is public by design. The owner runs SQL migrations in the Supabase SQL editor; you write and test them locally.
- Facts in content (texts, numbers, dates, links) are not changed by code work. Content problems are reported with file, id and rule, never fixed silently.

## Merging (rule set by the owner on 20 Dec 2026)
- Claude opens pull requests and **merges them**, but the owner authorises.
- **Small changes** (docs, copy, styles, dependency-free fixes): merge yourself after green CI, then report.
- **Large changes** (new screens or logic, anything touching data, storage, analytics, migrations, hosting, dependencies, workflows): run a **security check first**, report the result, ask "merge?", and merge only after the owner says yes.
- A PR is not merged just because CI is green. Never push to `main` directly. Commit or push only when asked or when it is part of the task given.
- Commit messages: clear English subject; add the attribution lines the session gives.

## Commands
```bash
npm ci
npm run dev            # http://localhost:5173/germany-dayone/
npm run lint           # oxlint --deny-warnings — warnings fail CI
npm test               # vitest, 264 tests in 27 files
npm run build          # tsc -b && vite build → dist/
npm run content:stale  # content due for review (reviewBy or window by volatility); -- --ahead=14, -- --strict exits 1
```
Run **lint + test + build** before every push. CI (`ci.yml` on PRs, `deploy.yml` on `main`) runs audit, lint, test, build.

## Code map
- `src/lib/engine.ts` filters tasks by profile, computes dates and order. `types.ts` is the schema.
- `src/lib/content.ts` assembles `scenario`: `first30days.de.json` + every `src/content/tasks/*.json` (`{ "tasks": [...] }`, read in file-name order).
- `src/lib/contentChecks.ts` + `content.test.ts`: 15 integrity checks over all content; every problem names file and id. `contentChecks.test.ts` proves each check catches a seeded error.
- `src/content/topics.json` (10 topics) + `src/content/taxonomy.json` (topic and kind per card id, topic per benefit id) + `src/lib/taxonomy.ts`. `scripts/suggest-taxonomy.mjs` proposes them (rules inside; `--write` rewrites taxonomy.json). A new card or benefit needs an entry or check 12 fails. Kind `guide` = rules and tips, `action` = something to do.
- `src/lib/search.ts` (pure: index, AND search, weights, umlauts) + `searchIndex.ts` (what the app-wide search covers) + `text.ts` (`fold`). Screen `/search`; filters in Plan and Discover use the same engine. Never put the query in `track()` props.
- `essential: true` on a card (set only by the owner) = a key step: shown with a red "!" (`components/KeyMark.tsx`), and only legal facts (purpose, citizenship, status, state, city) may hide it, never `match` answers (household, housing, driving). Check 14 enforces it; `src/lib/essential.ts` + `essential.test.ts` prove it over every combination of answers. Any future "hide what is not for me" layer must skip essential cards.
- `parkWhen` on a card (e.g. `{ "contract": ["looking"] }`) = parked when an answer says so: the card moves to the closed group "Not for you right now (N)" on the plan; it stays searchable and openable, is not counted, not in the calendar, blocks nothing. `parkUnless` is the other way round (parked when the question is answered and none of the listed options is among the answers; used for children's ages). Never on an essential card (check 15). `isParked()` and `planTasks(..., { parked: true })` in `engine.ts`; branch answers (`contract`, `degree`, `study_stage`, `admission`, `family_who`, `children_ages`, `training_kind`) are device-only.
- `src/lib/taskView.ts` (+ `taskFixture.ts`, tests only): what the task card shows, as pure functions.
- `src/lib/ics.ts` (pure iCalendar writer: escaping, folding, alarms) + `calendar.ts` (which steps and dates become events) + `download.ts` (plain file download; the share sheet was dropped: on iPhone it offers WhatsApp and Files, not Calendar) + `components/CalendarButton.tsx`. The file is built on the device; nothing is sent. Download on iPhone from the installed app still to be confirmed by the owner.
- `src/lib/storage.ts`: everything in `localStorage`, validated on load by `sanitize()`.
- `src/lib/analytics.ts`: `track()` (events with random anon id), `submitSituation()` and `sendFeedback()` (no ID at all).
- Routes: `/plan`, `/discover` (both `Timeline.tsx`, prop `view`), `/topics`, `/topics/:id` (`Topics.tsx`), `/task/:id`, `/entitled`, `/glossary`, `/search`, `/me`, `/people`. `/timeline` redirects. `lib/nav.ts` says which menu item a screen lights; `lib/topicView.ts` splits the plan into actions, guides and topics.
- `src/screens/`, `src/components/`: UI. All UI strings in `src/content/i18n/en.json` via `t()` (typed keys).

## Conventions and gotchas
- Hooks come before any early return (oxlint flags it; warnings fail CI).
- Never call `new Date()` during render: one `today` per screen via `useState(() => new Date())`; `sampleProfile()` also reads the date, so keep it in state.
- Helpers live in `lib/`, not in component files (react-refresh rule).
- New field in `localStorage`: add validation in `sanitize()` **and a test**.
- Router is `createHashRouter`. A scroll-to-anchor must be a function, not `#id` (the hash belongs to the router). `/about#privacy` style hashes work because the router splits them.
- Date/time inputs: global CSS in `src/index.css` keeps them inside the screen on iPhone. Keep it, and check new forms at 320 px.
- CSP and referrer are meta tags injected at **build only** (`vite.config.ts`). Adding any external origin (fonts, APIs, analytics) means updating the CSP, or it breaks silently in production. `DEPLOY_TARGET=cloudflare` additionally writes `dist/_headers`.
- Every external link goes through `safeUrl()` (https only). No `innerHTML`, no `eval`.
- Events: names match `^[a-z][a-z0-9_]{0,63}$`. Never put email, free text, nationality, residence status or the "women only" flag in props.
- Situation statistics and feedback are stored **without any ID** so a row cannot be linked to a person. Keep it that way.
- Content: `status: "verified"` only after checking official sources; set `lastVerified` and `sources` (https). Re-verify about every 6 months, and every two weeks what `content:stale` lists (process in `docs/CONTENT_LOG.md`). `lastVerified` = sources opened and compared; `updatedOn` = the text changed (optional, never later than `lastVerified`); `changeNote` = one line, shown for 60 days. Product copy always says "guidance, not legal advice". Paid paperwork help must respect RDG; insurance only as tip-giver (§ 34d GewO); no per-referral fees to lawyers (§ 49b BRAO).
- Halal: the app only filters pork and alcohol; it never claims meat is halal.
- Migrations are tested on a local Postgres 16 with stub roles `anon` and `authenticated`: anon can insert, cannot select, cannot set server columns, bad values are rejected, running twice is safe.

## Models
Sonnet is fine for UI, copy, docs, queries and staged feature work with tests. Use Opus (or ask for a second look) for migrations and RLS, security-sensitive changes, wording on the edge of the law, and verifying facts against sources.
