# Backlog

Priority order, as of 19 Dec 2026. Order inside a section = rough priority.

> The current state, the content-spec stages and the verification recipes are in `docs/HANDOVER.md`. This file is the longer wish list.

## 0. Content spec (wave 1)
- [x] Stage 1: schema, `tasks/` loader, content checks, `content:stale`
- [x] Stage 2: new blocks on the task card
- [ ] Stage 3: glossary (`/glossary`, chips on the task card)
- [ ] Stage 4: wave 1 content. Done: 152 of 165 cards, 117 terms (PRs 19, 20, 21). Open: the gaps in section C2, strict block check, bundle-size decision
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
- **Optional account** (sync across devices, reminders, restore a purchase; the app keeps working without one). Not started, no technical plan yet. Owner's idea (22 Dec): the "data stays on the device" principle may be relaxed. Today the server gets only anonymous rows without any ID (`situations`, migration 005) and anonymous events; exact dates (visa end, move-in) and the v4 follow-ups (contract, degree, study stage, admission) are device-only. Before building: decide what goes to the server per field, legal basis and consent screen, privacy impact assessment, processor contracts, how existing anonymous rows and testers are handled, and replace the "data stays on your device" wording everywhere (large change: security check, then ask). Notes and field-by-field map: project file `proposals/DayOneGermany_Strategic_Canvas_updated.xlsx` (sheets Data principle, Data map, GDPR before accounts, Decisions).
- "Do it with others" from tasks (e.g. Anmeldung together).
- Translations: ru, uk, ar, tr, es (i18n is ready).
- Re-enable the research part of the questionnaire (consent `research_v1`).

## C. Content

### C2. Wave 1 gaps (13 cards under the 165 target, as of 20 Dec 2026)
Counts now: B01 21 of 20, B02 27 of 25, B04 20 of 30, B06 31 of 35, B07 26 of 25, B08 27 of 30. These topics were left out because no reliable, dated source could be found. Add a card only after checking an official or consumer-advice source; do not fill from memory.
- **Kindergeld 2027.** Not decided. €259 stays until the reform passes; €267 is only in the government draft (as of 19 Dec 2026). Check again when the Bundestag decides.
- **Deutschlandsemesterticket.** The DB page gave no price or rules.
- **B04 choice cards with price comparisons.** Phone with contract vs prepaid, language course (VHS vs private), discounter vs supermarket, neobank vs Girocard or Visa. Needs dated price sources.
- **Kleinreparaturklausel.** Only an old, ambiguous source.
- **Car registration of a used car, car sharing.** Only Berlin pages seen. A national source is needed.
- **Traffic basics.** Pedestrian rules and the 130 km/h Autobahn recommendation. The fetch failed and no other source was found.
- **Dog breed restrictions** by state or city.
- **Prices** for household contents insurance and rent guarantee. No prices found, so cards make no price claims.

Weak spots in cards that already exist (single non-official source or an old page; replace when an official one is found): public holidays by state (DGB union page), tipping (Sparkasse, test.de), router security (2023), loyalty cards (2022), index rent (2022), cosmetic repairs (2020), points check (2021), the integration-course circular (EUAA summary of the BAMF text), and four Berlin-only cards (dog tax, WBS, second-home tax, resident parking). `blue-card-salary-2027` shows euro limits calculated from the law's percentages; check them against an official figure.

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
