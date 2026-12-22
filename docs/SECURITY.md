# Security review — OWASP Top 10 (2025)

Reviewed 26 Nov 2026. App: static PWA on GitHub Pages, data on the device, optional Supabase (EU) for anonymous events, consented research answers and — later — meetups. Policies were tested on a real PostgreSQL with Supabase-like roles (`anon`, `authenticated`, `auth.uid()`).

| # | Risk | Finding | Fix |
|---|---|---|---|
| A01 | Broken access control | Draft meetups schema: `exact_place` sat on `meetups`, readable by every signed-in user; all public profiles readable by everyone; RSVPs allowed on pending meetups; counts view leaked pending meetups. | Exact place in `meetup_places` (host + people going only); profiles only for people who share a meetup; RSVPs only to live meetups; counts only for live meetups; helper functions `security definer` with fixed `search_path`, not callable by `anon`. |
| A01 | | Anon could set `id`/`created_at` on inserts and read analysis views if default grants apply. | Column-level `grant insert (…)` per table; `revoke` on all views from API roles. |
| A02 | Security misconfiguration | No Content-Security-Policy; GitHub Pages cannot send headers. | CSP + referrer policy as meta tags, injected at build only (dev server needs inline scripts). `frame-ancestors` cannot be set by meta — clickjacking protection needs a host with headers (residual). |
| A02 | | Drafts shown in production by default (`VITE_SHOW_DRAFTS`). | Content risk, not a security hole; set to `false` at launch (backlog). |
| A03 | Software supply chain | 0 vulnerabilities in shipped dependencies; 4 moderate in build-only tooling (workbox-build → glob/minimatch). No update process. | Dependabot (npm + GitHub Actions); deploy fails on high/critical vulnerabilities in shipped deps (`npm audit --omit=dev --audit-level=high`); `npm ci` with lockfile; checkout without persisted credentials. Pinning actions to commit SHAs: optional next step. |
| A04 | Cryptographic failures | Fallback anonymous id used `Math.random`. No secrets in the client (anon key is public by design; `service_role` never used). HTTPS everywhere (GitHub Pages, Supabase). | Fallback uses `crypto.getRandomValues`. |
| A05 | Injection | React escapes all text; no `innerHTML`/`eval`. Links come from content JSON — a `javascript:` URL would be clickable. SQL only through PostgREST with checks. | `safeUrl()` allows only `https:` on every external link; test that all content links are https; event names restricted to `^[a-z][a-z0-9_]{0,63}$`; length/size checks on every text and JSON column. |
| A06 | Insecure design | Residence status is sensitive in practice. Spam/abuse: anyone with the public key can insert events. | Status never public, never in ads, research only with opt-in; size limits per row. Rate limiting via an edge function before meetups go live (residual). |
| A07 | Authentication failures | No accounts yet. Planned: Supabase e-mail magic link. | Use Supabase Auth defaults (short-lived JWT, refresh rotation); never roll our own (backlog). |
| A08 | Software and data integrity | `localStorage` was trusted as-is: an edited or old value could crash screens. | `sanitize()` validates every field on load (types, lengths, uuid, enums); unit-tested. Service worker serves only same-origin build files. |
| A09 | Logging and alerting | Analytics are anonymous; no personal data in events. No alerting. | Errors tracked as type only (`app_error`), never the message. Supabase logs + weekly check of inserts volume (residual). |
| A10 | Mishandling of exceptional conditions | Router's default error page printed raw errors; one effect-cleanup bug crashed navigation (fixed earlier). | Friendly error screen on every route with reload; analytics and storage never throw into the UI. |

## Residual risks / todo
- Clickjacking: move to a host with headers (Cloudflare Pages, Netlify) or accept for now — the app has no one-click destructive actions without a confirm dialog.
- Rate limits and moderation tooling before meetups go live; women-only cannot be verified technically.
- Privacy policy and Impressum pages before public launch; DPIA-light because residence status is processed.
- Pin GitHub Actions to commit SHAs.

## Review 2026-12-10

Checked: OWASP Top 10 (2021/2025), data protection, dependencies, CI, React best practice.

Fixed
- **A06 Vulnerable components:** `npm audit` showed 1 critical (cross-spawn, build tooling) and 4 moderate (glob/minimatch via vite-plugin-pwa → workbox-build). Updated; `glob` pinned to ^15 via `overrides`. Now 0 vulnerabilities in all dependencies.
- **A08 Integrity / supply chain:** new `ci.yml` checks every pull request (incl. Dependabot) with audit, lint, tests and build before it can be merged. CI actions updated to current majors. Lint warnings now fail the build.
- **A04 Insecure design — clickjacking:** GitHub Pages can't send `frame-ancestors`; the app now refuses to render inside a frame (tries to break out first).
- **A03/A04 Untrusted local data:** saved questionnaire answers are now validated (types, lengths, state codes) like every other stored field, so a tampered or old localStorage can't crash screens.
- **Privacy:** situations are stored without any ID (migration 005); usage events carry no situation fields; the meetup "women only" setting is no longer sent with an event.
- **React:** one stable `today` per screen (no impure `Date` during render), memoised profile, helper moved out of a component file.

Still open (need a host with real response headers — see BACKLOG, domain/hosting)
- HSTS, `frame-ancestors`, `X-Content-Type-Options`, `Permissions-Policy` as HTTP headers (Cloudflare Pages `_headers`).
- Pin GitHub Actions to commit SHAs.
- Impressum and full privacy policy before public launch.

## Changes 2026-12-19

- **Feedback** (migration 006): the app sends rating and text without `anon_id`; the exact `created_at` is replaced by `created_on` (day only), like `situations`. Anon may insert `rating` and `message` only; empty rows and ratings outside 1–5 are rejected. Tested on a local Postgres 16 with an `anon` role: insert works, select and setting id/time are denied.
- **`screen_viewed` event:** route name only (no task ids), plus whether the person is in example mode.
- The privacy text in About now covers feedback.
- **Real headers ready for Cloudflare Pages:** `DEPLOY_TARGET=cloudflare` builds from `/` and writes `dist/_headers` from the same CSP (plus `frame-ancestors 'none'`, X-Frame-Options, HSTS, nosniff, Permissions-Policy, COOP). Closes the header residual risks once the site runs there.

## Changes 2026-12-20 (content spec, stages 1–2)

Each stage was checked before merging: no new dependencies, workflows or CSP changes, `npm audit` 0 vulnerabilities, no `innerHTML` or `eval`, no new network calls or analytics events, test and check code not in the shipped bundle.
- Content is first-party JSON read at build time (`import.meta.glob`); a broken file fails the build, never the app. Texts are rendered by React (escaped).
- Choice links still go through `safeUrl()` (https only); "After this" links are internal and built only from ids found in the content. Anchor ids for choices are made of `[a-z0-9-]` only.
- A "Partner" label depends only on a content flag and never changes the order of options.
- `scripts/content-stale.mjs` only reads JSON files in the repository: no writes, no network.

## Changes 2026-12-21 (search, Words tab)

- **Search runs on the device.** `src/lib/search.ts` looks through text already in the app. No server, no library, nothing is sent.
- **New event `search_used`:** only `scope` (app, plan or discover) and `hits` (`0`, `1-5` or `6+`). The text a person types is never an event property. The text is also in the address (`?q=`), which stays in the browser (the part after `#` is not sent to any server).
- **"Tell us what you were looking for"** (when a search finds nothing) goes through the existing feedback path: the person sees the text and presses Send, no ID, tagged `Search:`.
- Results are plain text rendered by React; links are internal routes built from content ids. Entitled opens a card from `?open=<id>` only by looking up that id in the page (`getElementById`), never as HTML.

## Changes 2026-12-21 (menu, topics)

- New event `topic_opened` with the topic id (a fixed id from `topics.json`, no personal data). `screen_viewed` has new route names: `plan`, `discover`, `topics`, `topic` (no topic id in the name).
- Old addresses keep working: `/timeline` and `/timeline?view=discover` redirect to `/plan` and `/discover` (the query is kept). No new storage fields; "Good to know" is a plain `<details>`.
- Topic pages and titles come from first-party JSON and are rendered by React (escaped). The topic id from the address is only used to look up a topic in a fixed list.

## Changes 2026-12-21 (content dates, stage 1 of the value plan)

- New optional content fields `updatedOn`, `changeNote` (and `volatility`, `reviewBy` on benefits, milestones, terms, words). Plain strings in first-party JSON, read at build time; shown by React (escaped). No new dependencies, workflows, CSP changes, storage fields, network calls or analytics events.
- Content check 13 validates the dates; seeded-error tests prove it catches bad values (A08).
- `scripts/content-stale.mjs` still only reads JSON files in the repository: no writes, no network.

## Changes 2026-12-21 (progress only in Discover)

- New usage event `idea_tried` with `category` (one of five fixed ids) and `on` (true/false). Never the idea id, title or any text. It shows whether people use "I tried it" at all. Same anonymous-id rules as every other event; no schema change, no migration.
- Progress per category is computed on the device from `saved.tried`; nothing new is stored or sent. No new dependencies, workflows, CSP or network changes.

## Changes 2026-12-21 (`essential` guard)

- New optional card field `essential`, content check 14 and a test over every combination of questionnaire answers (`essential.test.ts`). No card is marked yet: the owner approves the list first. No runtime change for people, no new dependencies, storage, network or analytics.
- A04 (insecure design): protects against a future personalisation layer hiding a legally important step.

## Changes 2026-12-21 (calendar export, .ics)

- The calendar file is built on the device from the saved plan and dates. Nothing is uploaded; no server, no new dependency, no storage field, no CSP change, no migration.
- Injection (A03): all text goes through `escapeText`; control characters are dropped; lines are folded at 75 octets; UIDs are reduced to `[A-Za-z0-9._@-]`; the link in an event is kept only if it is https (`safeUrl` rule). Tests in `src/lib/ics.test.ts`.
- New usage event `calendar_export` with `scope` (`all`, `legal` or `task`). No dates, ids or titles.
- Privacy note: the file contains personal dates (visa end, passport end) and stays on the device or goes only where the person shares it.
- Open: behaviour of the file on iPhone from the installed app is untested; the button falls back to a download and says what to do if nothing opens.

## Changes 2026-12-21 (key-step marker, calendar download)

- `essential` now also shows a red "!" before the title (React text, no `innerHTML`). Five cards marked (flag only; no text, date or link changed). Check 14 still applies: marked cards must be verified and cannot depend on `match` answers.
- Calendar: the Web Share path is removed; the file is a plain download built on the device. Less code, no new API, no network, no new dependency, CSP or storage.

## Changes 2026-12-22 (questionnaire v4, parked cards)

- Four new questions (`contract`, `degree`, `study_stage`, `admission`) are stored on the device only (`server: none`); they are not part of `situations`, events or feedback. The profile object is already stored whole and read through `sanitize()`; new fields are plain strings read only by `isParked()`.
- `situations.german_level` receives null from now on (column unchanged, no migration).
- `parkWhen` only moves a card into a closed group; it cannot remove content. Check 15 requires real answer ids and forbids it on essential cards. Content change: flags on 11 cards, no text, date or link changed.
- No new dependency, origin, CSP or storage key.

## Changes 2026-12-22 (family branch)

- Two new device-only answers (`family_who`, `children_ages`); `children_ages` is a list of fixed option ids and is read by `isParked()` only. They are not in `situations`, events or feedback. No new storage key, no migration.
- `parkUnless` moves a card to the closed group; it cannot remove content. Check 15 covers both rules.
- Two new cards are **draft**, so they are not visible in production. Their facts come from official pages opened on 22 Dec (verwaltung.bund.de, make-it-in-germany.com); both links are https.
- No new dependency, origin, CSP or storage change.

## Changes 2026-12-22 (training and exchange branch)

- New purpose value `training` and the device-only answer `training_kind` (fixed option ids). `situations.purpose` is free text up to 32 characters: no migration, no new column, only a new value.
- Four new cards are **draft**: not visible in production. Facts and links come from official pages opened on 22 Dec (make-it-in-germany.com, Auswärtiges Amt fact sheet, City of Munich, German Pension Insurance); all links are https.
- No new dependency, origin, CSP or storage key.
