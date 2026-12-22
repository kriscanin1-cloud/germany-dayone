# Handover — state on 20 Dec 2026

For a new chat or session. Read `CLAUDE.md` first (rules, commands, conventions). This file says where the work stands, what comes next and how to verify. Keep it current: change the "State" and "Next" parts at the end of every working session.

## How to start a new chat
1. Give the new session access to this repository only (`kriscanin1-cloud/germany-dayone`).
2. Paste the owner's private business context file, if it is needed for the task. It is not in this repository.
3. For content work, paste the current content spec (the "ТЗ для Claude Code" document) and write "do stage N".
4. First message, for example: *"Read CLAUDE.md and docs/HANDOVER.md, check `git log` and open PRs, then continue with <next step>."*

## State
- `main` is live on GitHub Pages. 149 tests (15 files), lint and build clean, `npm audit`: 0 vulnerabilities.
- **Merged since the first handover (19 Dec):**
  - [#11](https://github.com/kriscanin1-cloud/germany-dayone/pull/11): in-app feedback (rating + text, no ID), `screen_viewed` event, metrics queries 13–16, user-testing kit (`docs/USER_TESTING.md`), docs refresh, Cloudflare-ready build (`DEPLOY_TARGET=cloudflare`).
  - [#12](https://github.com/kriscanin1-cloud/germany-dayone/pull/12): date and time fields no longer push the page wider than an iPhone screen.
  - [#13](https://github.com/kriscanin1-cloud/germany-dayone/pull/13): content stage 1 — schema, `src/content/tasks/` loader, 11 content checks, `npm run content:stale`.
  - [#15](https://github.com/kriscanin1-cloud/germany-dayone/pull/15): content stage 2 — new blocks on the task card.
- **Supabase migrations:** 001, 002, 004, 005, 006 applied (owner confirmed 005 and 006 on 19 Dec). **003 (real meetups, auth) is a draft and not applied.** The free project pauses after inactivity: if events stop arriving, the owner resumes it in the dashboard.
- **Open pull requests:** [#14](https://github.com/kriscanin1-cloud/germany-dayone/pull/14) (Dependabot, minor and patch group) and [#6](https://github.com/kriscanin1-cloud/germany-dayone/pull/6) (Dependabot, setup-node 6 → 7). Not reviewed yet. Dependency and workflow changes count as large: security check, then ask.
- Old merged branches (`claude/*`) can be deleted; nothing depends on them.
- Wave 1 content is merged (PRs 19, 20, 21): 152 task cards in B01–B08 and 117 glossary terms, on top of the original 25 tasks, 34 entitlements, 6 milestones and 6 city guides. Not complete, see Stage 4 notes.

## Content spec: stages
The spec (owner's document) splits the work into five small PRs. Rules from it that always apply: do not change facts, `status`, `lastVerified` or `sources`; do not fix content errors silently (report file, id, rule); no new dependencies or backend; UI text in English via `en.json`; existing Tailwind classes and components only; all new schema fields optional; old cards must look the same.

| Stage | What | State |
|---|---|---|
| 1 | Types, `tasks/` loader, content checks 1–11, `content:stale` | **done** (#13) |
| 2 | Task card: step where/when/cost, verdicts, price, needs, Partner label, asOf, Watch out, If something goes wrong, After this | **done** (#15) |
| 3 | Glossary: `glossary.ts`, `/glossary` screen, entries from Discover and Me, "Words to know" chips on the task card | **done** (#17, waits for `glossary.de.json`) |
| 4 | Content wave 1: owner delivers JSON files by block; load them, run checks, open cards per persona, report errors | after content arrives (24 Dec – 2 Jan) |
| 5 | Regional words in the city guide and a "Local" filter in the glossary | **code done on a fixture, PR open** (waits for `regional.de.json`) |

### Stage 3 — what to build (from the spec)
- Pure helpers in `src/lib/glossary.ts` with tests: search is case-insensitive and diacritic-insensitive (`ä ö ü ß` found by `a o u ss`; `Kündigung` found by `kundigung` and `kuendigung`), searches `term`, `short`, `explain`; groups by first letter ignoring diacritics; an empty query returns everything.
- Screen `src/screens/Glossary.tsx`, route in `App.tsx` inside the Layout next to `/discover/city`. Search box on top; alphabetical list with letter headings; row = German word (bold, `font-sign`), `say` grey on the right, `short` below; tap opens a `<details>` with `explain`, `seeAlso` links (same screen, anchor by id) and links to the cards in `tasks`. `/glossary#anmeldung` opens and scrolls to that term. Back = `navigate(-1)`, or `/timeline?view=discover` when there is no history. Under the list: "Checked on <date>" from the oldest `lastVerified`.
- Entries: a card in the Discover tab next to the city guide (keys `glossary.cta`, `glossary.ctaHint`), a link on Me. Add `'glossary'` to `SCREENS` in `src/lib/screen.ts` and a test in `screen.test.ts`.
- "Words to know" chips on the task card under "Why it matters": German word + `short`, tap opens `/glossary#<id>` (`task.terms` already exists in the schema).
- Test with a small fixture in code (`taskFixture.ts` style), not in `src/content`. For a manual look, a temporary file may be used and must not be committed.
- **Decided:** `glossary.ts` reads `glossary.de.json` through `import.meta.glob`, so the app builds without the file. With no terms there is no Discover card, no link on Me and no chips; `/glossary` says the glossary is not ready yet. Drafts are hidden like tasks (`SHOW_DRAFTS`). Test fixture: `src/lib/glossaryFixture.ts`.

### Stage 4 — notes
- Files: `src/content/tasks/b01-arrival.json`, `b02-mandatory`, `b04-choices`, `b06-housing`, `b07-connectivity`, `b08-transport`, plus `src/content/glossary.de.json`. They come ready from the owner and go in as they are.
- Check 11 (every persona sees a card from each block) only applies to blocks that already have cards. When wave 1 is complete, make it strict for all six blocks (`BLOCKS` in `contentChecks.ts`).
- **Bundle size:** a local `npm run build` has no Supabase keys, so Vite drops supabase-js and the bundle looks smaller (about 876 kB) than the live one (about 1,095 kB with keys). To measure the real size build with dummy `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`. supabase-js and the rarely opened screens now load on demand (first download about 825 kB). `vite build` already warns about a chunk over 500 kB (before any new content). 165 more cards will grow it. Moving content to a lazy chunk changes app start, because `scenario` is read synchronously on every screen. Decide with real file sizes; offline use must keep working (PWA precache).
- **Wave 1 is not complete:** 152 of 165 cards, 117 terms. B04 has 20 of 30, B06 31 of 35, B08 27 of 30. The missing topics and why are in `docs/BACKLOG.md`, section C2. Do not fill them from memory. Keep `BLOCKS` in `contentChecks.ts` as it is until the owner says the blocks are done.
- Run `npm run content:stale` before each release; consider a scheduled reminder with `--strict`.

### Stage 5 — notes
- Built ahead of content on the owner's go (20 Dec): `src/lib/regional.ts` (glob loader, `wordsFor`, `searchWords`), `components/RegionalWordList.tsx`, section "How people talk here" at the end of `CityGuide.tsx`, "All words / Local" filter in `/glossary` (only when the person's city or state has words; with no glossary terms the screen shows the local words alone). `city.none` no longer lists cities. Test fixture: `src/lib/regionalFixture.ts`.
- When `regional.de.json` arrives: put it in as it is, run the checks, look at Berlin, München and Köln.

### Navigation, search and topics (20 Dec, owner's decisions)
Plan: `/mnt/project-files/proposals/navigation-search-plan-views.md` (project files, not in the repo). Decided: five menu items Plan · Topics · Discover · Words · Me (People becomes a card in Discover); start screen Plan; 10 topics, proposed by `scripts/suggest-taxonomy.mjs` and checked by the owner; guides stay in Plan as a closed group "Good to know"; search events carry only scope and result count, never the text.
Done: #23 (lazy supabase-js and screens, Back keeps list position, offline fonts, accessibility), #24 (search, Words tab), #25 (topics and kinds data, check 12), and the new menu: Plan · Topics · Discover · Words · Me, Topics screens, "Good to know" group in Plan, People as a card in Discover, redirects for old addresses (`/timeline`), `metrics.sql` query 14 updated.
Next: look at the live site on a phone (owner), then the optional items in the plan file (collapse past weeks, onboarding length, `load()` in every render), and a decision on People once there are numbers.

### Decisions already taken in stages 1–2 (do not redo)
- Checks are pure functions (`contentChecks.ts`) with tests that feed each one a seeded error.
- The protection-status and `sim-card` tests stay in `engine.test.ts` (specific old cards).
- Personas P1–P6 all arrive on 2026-10-01. P7–P9 are postponed by the owner.
- "After this" sits after "Official information" and before the "Checked on…" note; it hides cards that do not apply or are drafts hidden from the plan. The commission line goes under the choices list, then the note, then "Prices checked on <date>".
- A verdict tap scrolls by function (the hash belongs to the router).

### Content dates and the two-weekly review (21 Dec, stage 1 of the value plan)
New optional `updatedOn` and `changeNote` on every kind of content, shown under task cards and benefits ("Checked … Updated …"); `content:stale` covers all content by windows; check 13; process and log in `docs/CONTENT_LOG.md`. The plan for the paid features (project file, not in the repo): Day One value plan. Done since: the "N of M" bar is gone from the plan; Discover shows "Tried X of Y here" per category and a note at 5, 10 and 25 tried; new event `idea_tried` (category, on/off) to see whether people use it (owner: keep it only if they do). Calendar export (.ics, free): Me has "all steps and dates" and "legal deadlines only"; each task has "Add this step to my calendar". Open steps within eight weeks, hard deadlines always, key dates (visa, passport) in "all". Reminders: hard deadlines 7 days and 1 day before, others 1 day before. Event `calendar_export` (scope only). **To test on a real iPhone from the Home Screen app.** Done: `essential` field, check 14 and the answer-combination test (no card marked yet: the owner approves the list). Owner's call (21 Dec): `essential` is only a "!" marker, no hiding logic. Marked: anmeldung, landlord-confirmation, health-insurance, residence-permit, residence-permit-visa-free. Calendar: the share sheet is gone (iPhone showed WhatsApp/Files); plain download now, to be re-tested on an iPhone. Questionnaire v4 (22 Dec): branches for work and study with device-only follow-ups, `parkWhen` and the closed group "Not for you right now", check 15, German level dropped. Family branch (22 Dec): `family_who`, `children_ages`, `parkUnless`, two cards (`family-insurance`, `family-work-rights`, published on 22 Dec after the owner read them). Training and exchange branch (22 Dec): purpose `training`, `training_kind`, four draft cards (owner publishes them). Next: job-search follow-ups, German level as a statistical question in Words.

## Other open work (owner's priority list)
1. **Domain + Cloudflare Pages.** Must happen before real testers start: `localStorage` does not move between addresses. Code is ready (`DEPLOY_TARGET=cloudflare`, steps in README). Needs the domain and a Cloudflare account. Also update the old `github.io` link in `first30days.de.json` (task with the People link).
2. **Impressum and privacy policy pages.** Required before a public launch. Needs the owner's name, postal address, contact email, and the country the owner operates from. The current privacy text in About says a full policy follows.
3. **Willingness-to-pay fake door** ("Arrival Pack"): offer page with 2–3 price points that counts taps. Prices are the owner's decision (a starting idea was €9 / €19 / €39 one-off).
4. Pin GitHub Actions to commit SHAs. Do **not** open `actions/*` repositories; the owner looks up the SHAs or uses Dependabot.
5. Optional: keep-alive for the free Supabase project.
6. Product ideas live in `docs/BACKLOG.md` (reminders, Anmeldung helper, People for real, translations).

## Verification recipes
- **Old cards unchanged:** build `main`, screenshot six cards (`anmeldung`, `sim-card`, `residence-permit`, `health-insurance`, `tax-id`, `bank-account`) at 390 and 320 px with Playwright, build the branch, compare the PNGs byte for byte.
- **New card fields without real content:** `node --experimental-strip-types` can turn `src/lib/taskFixture.ts` into a JSON file in `src/content/tasks/` for a local look. Delete it before committing; the content checks would fail on it.
- **Migrations:** local Postgres 16 (`/usr/lib/postgresql/16/bin`), run `initdb` as the `postgres` user in a folder it can read (for example under `/var/lib/postgresql/`), create roles `anon` and `authenticated`, run the migrations twice, then try inserts and reads as `anon`.
- **Phone width:** no page may be wider than 320 px; filter rows (Discover, Entitled, People) scroll sideways on purpose.
- Real Safari/WebKit is not available in a cloud session; iPhone checks are done by the owner.

## Cloud session notes
- GitHub GraphQL is blocked: `gh pr create` fails. Open a PR with `gh api repos/<owner>/<repo>/pulls -f title=… -f head=… -f base=main -F body=@file`, and merge with `gh api -X PUT repos/<owner>/<repo>/pulls/<n>/merge -f merge_method=merge -f sha=<head sha from the PR>`. Take the head sha from the PR itself.
- After a merge, `deploy.yml` publishes to GitHub Pages in about two minutes. The live site is not reachable from the cloud session (host not allowed), so the owner checks it on a phone.
- Chromium and Playwright are preinstalled (`require('playwright')`).
- Use the session scratchpad for screenshots and temporary files, never the repository.
