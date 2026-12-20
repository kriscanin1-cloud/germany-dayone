# Backlog

Priority order, as of 19 Dec 2026. Order inside a section = rough priority.

> The current state, the content-spec stages and the verification recipes are in `docs/HANDOVER.md`. This file is the longer wish list.

## 0. Content spec (wave 1)
- [x] Stage 1: schema, `tasks/` loader, content checks, `content:stale`
- [x] Stage 2: new blocks on the task card
- [ ] Stage 3: glossary (`/glossary`, chips on the task card)
- [ ] Stage 4: wave 1 content (165 cards, 80 terms), strict block check, bundle-size decision
- [ ] Stage 5: regional words in the city guide, "Local" filter, `city.none` text without the city list

## A. Before real user testing (January / before the Circle U. week)
1. **Domain + Cloudflare Pages.** Must happen before testers start: localStorage doesn't move between addresses.
   - Code is ready: `DEPLOY_TARGET=cloudflare` builds from `/` and writes `dist/_headers` (see README). Missing: the domain and a Cloudflare account.
   - Cloudflare Email Routing for a contact address.
   - Optional "transfer my plan" link from the old address.
2. **Impressum + privacy policy pages.** Required before a public launch. DPIA-light: residence status is processed on the device.
3. **Supabase:** 005 and 006 are applied (confirmed 19 Dec). Keep an eye on pauses of the free project; optional keep-alive.
4. **User-testing kit**
   - [x] Session script and notes sheet (`docs/USER_TESTING.md`)
   - [x] Feedback card in the app (Next steps from day 2, always in Me)
   - [x] Metrics queries 13–16, `screen_viewed` event per tab
5. **Willingness-to-pay fake door** ("Arrival Pack"): offer page for paperwork help at 2–3 price points, counts taps.
6. Pin GitHub Actions to commit SHAs (owner looks them up, or Dependabot pinning).

## B. Product
- Reminders (push/e-mail): visa end, passport end, legal deadlines.
- Anmeldung helper: moved in but not registered → ask the few facts, fill the PDF on the device, landlord-confirmation message, Bürgeramt booking link. Reuse for permit and Kindergeld forms. Stay within RDG.
- People for real: migration 003 + magic-link auth, city feed, Interested/Going, exact place only for "going" (RPC), report/block, moderation queue, rate limits (edge function), code of conduct. "Women only" can't be verified technically; say so.
- "Do it with others" from tasks (e.g. Anmeldung together).
- Translations: ru, uk, ar, tr, es (i18n is ready).
- Re-enable the research part of the questionnaire (consent `research_v1`).

## C. Content
- Leipzig → Halle day trip is still draft (travel time not checked).
- "Benefits and your permit" warning: claiming Bürgergeld/Wohngeld can affect permit extension.
- Wohngeld, Sozialticket/city passes, free museum days.
- Asylum/protection content with counselling partners (excluded at start).
- Dated city events: Oktoberfest, carnival, Christmas markets.
- More cities beyond the 6 pilots.
- Hint "ask for halal" on meat ideas (the app only filters pork and alcohol).
- Re-verify everything about every 6 months; external review by a migration counselling service.

## D. Business
- University pilot (summer semester 2027) and B2B offer for international offices.
- Legal check: RDG boundary for paid help, § 34d GewO, § 49b BRAO, GDPR.
- Company setup: where the business is registered for German affiliate contracts.
- Co-founder search (sales/partnerships, ideally German-speaking).
- Next segment: skilled workers (Blue Card, Opportunity Card).
