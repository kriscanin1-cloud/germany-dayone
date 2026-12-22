# Questionnaire and data flow

Source of truth: `src/content/questionnaire.json` (version `2026-12-v6`).
Database: `supabase/migrations/` (run in order; see README).
Research behind v3: the "Steps by status" table (20 steps × 8 statuses, with sources).

## What is asked now

Only the **Your plan** part is enabled (~1–2 minutes). Answers are picked, then confirmed with **Next** (no auto-advance).

| # | Question | Shown to | Notes |
|---|---|---|---|
| 1 | Why are you moving to Germany? | everyone | study · job · job search (Opportunity Card) · family · train or exchange · something else (free text) |
| 2 | Which passport do you hold? | everyone | `eu` EU/EEA/Swiss · `best_friend` § 41 AufenthV countries (AU, CA, IL, JP, NZ, KR, UK, US) · `other`. Replaces v2 `eu: yes/no` (old answers migrated) |
| 3 | Current residence status | non-EU | as in v2 |
| 4 | When does your visa or permit end? | status = D visa, Opportunity Card, residence permit, Blue Card | optional; **device only**; permit deadline = end − 42 days |
| 5 | Arrival date | everyone | exact on device, month on server |
| 6 | Do you have a place to live? | everyone | moved in · not yet moved in · still looking |
| 7 | Move-in date | has a place | **device only**; Anmeldung, tax ID, broadcasting fee and licence count from it |
| 8 | City (or state) | everyone | |
| 9 | Who is moving with you? | everyone | children → Kindergeld |
| 10 | Will you drive in Germany? | non-EU | yes/maybe → licence swap task (6-month limit) |
| 11 | Do you already have a job contract? | purpose = job | signed · offer · looking. **Device only**; parks employer and payslip cards while "looking" |
| 12 | Is your degree recognised in Germany? | purpose = job or Opportunity Card | done · applied · not yet · not needed · not sure. **Device only**; parks the recognition card when done or not needed |
| 13 | Where are you in your studies? | purpose = study | language course or Studienkolleg · bachelor/master · PhD · exchange. **Device only**; parks the Studienkolleg check for PhD and exchange |
| 14 | Do you have your place at the university? | purpose = study | yes · applied · not yet. **Device only**; parks enrolment, semester fee and insurance proof while "not yet" |
| 15 | Who are you joining? | purpose = family | partner German/EU · partner with a residence permit · parent · someone else. **Device only**; parks the "may I work" card for children joining a parent |
| 16 | How old are your children? | household = children (any purpose) | under 3 · 3 to 5 · 6 to 17 (several). **Device only**; shows the Kita card to under 6, the school card to 3 and up |
| 17 | What will you do? | purpose = train or exchange | Ausbildung · au pair · volunteer service · language course. **Device only**; shows the card of that kind and parks the others |
| 18 | Already done | everyone | pre-ticks tasks |

`showIf` takes a list (`{question, in: [...]}`) and chains: a follow-up of a hidden question is hidden too.

### How answers change the plan
- `appliesTo` can filter by `purposes`, `euCitizen`, `statuses`, `citizenship`, `match` (household / housing / drives / germanLevel; a missing answer does not match) and `anyOf` (OR of alternatives).
- `deadline.from` = `arrival` | `moveIn` | `visaEnd`; if that date is unknown, the deadline counts from arrival with `fallbackOffsetDays`.
- Permit tasks: D visa / Opportunity Card / not sure → *Apply before your visa ends*; § 41 nationals visa-free → *Apply within 90 days* (no work until issued); other nationals on a tourist stay → *Check what your tourist stay allows*.
- Long-term **milestones** (job-search permit, settlement permits, EU permanent right, citizenship) appear under *Further ahead*.
- Asylum/protection: still to add — point to free counselling.

## Data streams

```
Device (localStorage)
  all answers, exact dates, free text, done tasks, taste, name
  ──► builds the plan, never leaves the phone

Supabase  events      (anonymous usage, random anon_id)            001, 004
  onboarding_step, onboarding_completed, screen_viewed {screen}, search_used {scope, hits}, topic_opened {topic}, task_done, …
  never situation fields, names, email or free text
  ──► funnel, activation, week-2 return, use per part

Supabase  situations  (anonymous statistics, NO id, day only)       005
  purpose, citizenship group, status, state, listed city, arrival month,
  household, housing, drives, already done
  ──► who our newcomers are; publish only groups with ≥ 10 rows
  switch off: Me → anonymous statistics

Supabase  feedback    (only when the person sends it, NO id, day only)   006
  rating 1–5, optional text (≤ 500 characters)

Supabase  responses   (consented research part, currently disabled)  002
```

Rules:
- Never sent to the server: exact dates, names, nationality, taste answers, free text from the questionnaire.
- Rows without an ID can't be joined to events, and can't be found and deleted on request; the app says so.
- Each question and option has a stable id. A changed meaning means a new id and a new questionnaire version; old rows keep their version.

## What consented data can be used for

Covered by `research_v1`:
- improving the app (which tasks, statuses, cities and languages to cover);
- segmentation: who struggles with what (students vs workers, by status, state);
- **combined statistics that cannot identify anyone**, e.g. a report for universities or employers.

Not covered (needs a new consent): sharing individual rows, contacting people with offers, linking to other datasets.

## Deletion and retention

- *Me → Delete my data* clears the device and shows the anonymous ID for a server deletion request (SQL in migration 002).
- Consented rows older than 24 months are deleted (SQL in migration 002; schedule it).

## Before going public

The consent text, the privacy note and the legal basis for anonymous usage events need a check by someone qualified in GDPR. This document describes the technical design, not legal advice.

## v4 (22 Dec 2026): branches by purpose
- German level is no longer asked (no card used it). The `situations.german_level` column stays and receives null.
- Work and study have two follow-up questions each (rows 11-14 above). They only decide which cards are *parked* (`parkWhen`); they never hide a key step (`essential`). Parked cards sit in a closed group on the plan and can still be searched and opened.
- Per path: at most 10 questions with answer options (the test `no path asks more than 10 questions…`); dates and the city screen come on top.
- Next branches (family, training and exchange, job search) follow with their own cards.

## v5 (22 Dec 2026): family branch
- `family_who` for purpose = family, `children_ages` for everyone who moves with children (both device only). The A1 question was dropped: A1 is a visa-stage rule with many exceptions (for example no proof for family of skilled workers), so the "not in Germany yet" status is enough.
- `parkUnless` on `kita-application` (shown to under 6) and `school-enrolment` (shown to 3 and up). Both stay searchable.
- Two new cards, published on 22 Dec after the owner read them: `family-insurance` (Familienversicherung, source: Bundesverwaltung service description) and `family-work-rights` (source: Make it in Germany). Sources were opened and compared on 22 Dec.

## v6 (22 Dec 2026): training and exchange branch
- New purpose `training` (Ausbildung, au pair, volunteer service, language course) and the device-only question `training_kind`. The server stores `purpose` as free text up to 32 characters, so there is no migration; `situations` rows simply get the new value.
- Four **draft** cards, each parked (`parkUnless`) for the other three kinds: `trainee-permit-rules`, `au-pair-rules`, `language-course-rules`, `volunteer-insurance`. Sources were opened and compared on 22 Dec. The au pair card has high volatility (pocket money and hours) and a review date of 5 Jan 2027.
- Cards that list their purposes explicitly (for example the employment cards for `work`) do not include `training` yet; cards for `all` purposes do. Adding `training` to more lists is a content decision for each card.
- Persona P7 (training, non-EU) added to the content checks.
