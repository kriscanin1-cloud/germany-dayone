# Day One Germany

A personal, week-by-week plan for your first months in Germany: what to do, by when, what you may be entitled to, and what to discover in your city.
Freemium mobile web app (PWA), hosted on GitHub Pages.

> Practical guidance, not legal advice. Every task and entitlement lists its sources and the date it was last checked.

Live: https://kriscanin1-cloud.github.io/germany-dayone/

## Run locally

```bash
npm ci
npm run dev      # http://localhost:5173/germany-dayone/
npm run lint     # oxlint, warnings fail CI
npm test         # vitest: engine, content checks, storage, questionnaire, people, url, dates, activities, feedback
npm run content:stale   # content due for review
npm run build    # tsc -b && vite build → dist/
npm run preview  # serve the build (service worker active)
```

Run lint, tests and build before every push. CI runs the same checks.
Picking the work up in a new chat or session: read `CLAUDE.md`, then `docs/HANDOVER.md`.

## Deploy

- `deploy.yml`: every push to `main` runs audit, lint, tests and build, then deploys to GitHub Pages.
- `ci.yml`: the same checks on every pull request.
- Repository variables (Settings → Secrets and variables → Actions → Variables):
  - `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`: turn on anonymous analytics and feedback. Only the public anon key; never the service-role key.
  - `VITE_SHOW_DRAFTS`: show content that is still marked draft (default `true`).

### Moving to Cloudflare Pages (own domain)

The same code builds for both hosts. GitHub Pages stays the default.

1. Cloudflare → Workers & Pages → Create → Pages → connect this repository.
2. Build command `npm ci && npm run build`, output folder `dist`, Node 22.
3. Environment variables: `DEPLOY_TARGET=cloudflare` (served from `/`, writes `dist/_headers` with CSP incl. `frame-ancestors`, HSTS, nosniff, Permissions-Policy), plus the three `VITE_*` variables above.
4. Add the custom domain in the Pages project.
5. Before testers start: change the old `github.io` link in `first30days.de.json` (task with the People link), and decide what happens to the GitHub Pages site. Plans saved there stay on that address.

## Structure

```
src/
  App.tsx           router (hash routes); Install first on phones, then Welcome / Onboarding
  components/       Layout (bottom nav), InstallBar, PhoneBar (desktop QR), ConfirmDialog, FeedbackCard
  screens/          Welcome, Install, Onboarding, Timeline (Plan and Discover), Topics, Search, TaskDetail, Entitled,
                    People, NewMeetup, Me, About, Personalise, CityGuide, ErrorScreen
  lib/              engine, questionnaire, storage (validates everything it loads), analytics, feedback,
                    content (assembles all cards), contentChecks (integrity checks), taskView (task card logic), …
  content/          first30days.de.json (25 tasks, 34 entitlements, 6 milestones), tasks/ (more cards),
                    questionnaire.json,
                    activities, local spots, city guides (6 pilot cities), places, i18n/en.json
supabase/
  migrations/       run in order in Supabase → SQL Editor (see below)
  queries/metrics.sql  funnel, first metrics, use per part, feedback
docs/               HANDOVER (state and next steps), BACKLOG, QUESTIONNAIRE, SECURITY, USER_TESTING,
                    ARCHITECTURE (original MVP plan, historical)
CLAUDE.md           rules and conventions for Claude Code sessions
```

### Migrations

| File | What | Status |
|---|---|---|
| 001_schema.sql | events, waitlist, feedback | applied |
| 002_responses.sql | questionnaire responses (consented) | applied |
| 003_people.sql | real meetups, magic-link auth | draft, **not applied** |
| 004_metrics.sql | metrics views | applied |
| 005_situations.sql | anonymous situation statistics (no ID) | to confirm |
| 006_feedback_anonymous.sql | feedback without ID, day only | new |

## Editing content

- The first 25 tasks, the entitlements and the milestones live in `src/content/first30days.de.json`.
- More cards go in `src/content/tasks/*.json`, one file per batch: `{ "tasks": [ … ] }`. They are read in file-name order and added after the first 25. An empty or missing folder changes nothing.
- Set `"status": "verified"` and `"lastVerified": "YYYY-MM-DD"` only after checking official or provider sources, and list the sources (https only).
- `npm test` runs 14 checks over all content files (`src/lib/content.test.ts`, logic in `src/lib/contentChecks.ts`): unique ids; `dependsOn`, `next` and `terms` point to existing ids; no cycles; a dependency is never due later than the card that needs it, for six personas (P1–P6); known cities and states; verified items have a real date and https sources; every card has title, summary, why and a step; verdicts match their items; high-volatility cards have `reviewBy`; every new card is visible to some persona; every persona sees a card from each block that has cards. A failure names the file and the id.
- `npm run content:stale` lists everything due for review: `reviewBy` passed, or the window since `lastVerified` passed (high volatility 14 days, medium 90, low 180). `-- --ahead=14` adds what falls due in the next two weeks; `-- --strict` exits with code 1 if anything is due now. The two-weekly review is described in `docs/CONTENT_LOG.md`.
- `lastVerified` is the day the sources were compared; `updatedOn` (optional) is the day the text changed; `changeNote` (optional) is one line shown under the card for 60 days. Check 13 keeps these dates consistent. `essential: true` (owner only) marks a card that answers about household, housing, driving or German level may never hide; check 14 enforces it.

## Privacy

No accounts. Answers, plan, dates and ticks stay on the device (`localStorage`).
Optional Supabase (EU) receives:
- anonymous usage events with a random ID (never situation, name, email or free text);
- anonymous situation statistics without any ID;
- feedback the person chooses to send, without any ID.

Anon may only insert; nobody can read through the API.
