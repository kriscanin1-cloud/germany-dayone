-- Day One Germany — anonymous situation statistics (no link to a person)
-- Run after 001–004 in Supabase → SQL Editor. Safe to run more than once.
--
-- One row per finished questionnaire. There is deliberately NO anon_id and no exact time:
--   * the row can't be joined to events, waitlist, feedback or meetups;
--   * created_on is the day only, so it can't be matched to an event by timestamp;
--   * only coarse answers: arrival as month, city only if it's one of the listed large cities;
--   * never names, free text, exact dates, diet/alcohol/taste answers or anything typed.
-- The research answers (worries, helpers …) are added only when the person ticked the consent.

create table if not exists public.situations (
  id                     bigint generated always as identity primary key,
  questionnaire_version  text not null check (char_length(questionnaire_version) <= 32),
  purpose                text check (char_length(purpose) <= 32),
  citizenship            text check (char_length(citizenship) <= 32),
  status                 text check (char_length(status) <= 32),
  state                  text check (char_length(state) <= 8),
  city_id                text check (char_length(city_id) <= 64),
  arrival_month          text check (arrival_month ~ '^\d{4}-\d{2}$'),
  household              text check (char_length(household) <= 32),
  housing                text check (char_length(housing) <= 32),
  german_level           text check (char_length(german_level) <= 32),
  drives                 text check (char_length(drives) <= 16),
  done_already           jsonb not null default '[]'::jsonb check (jsonb_typeof(done_already) = 'array' and pg_column_size(done_already) < 500),
  research               jsonb not null default '{}'::jsonb check (jsonb_typeof(research) = 'object' and pg_column_size(research) < 2000),
  created_on             date  not null default current_date
);

alter table public.situations enable row level security;
drop policy if exists "anon insert situations" on public.situations;
create policy "anon insert situations" on public.situations for insert to anon with check (true);

-- Insert only the answer columns; id and created_on come from the database. No reading back.
revoke all on public.situations from anon, authenticated;
grant insert (questionnaire_version, purpose, citizenship, status, state, city_id, arrival_month,
              household, housing, german_level, drives, done_already, research)
  on public.situations to anon;

-- Example: newcomers by status and state, per arrival month
-- select arrival_month, status, state, count(*) from public.situations group by 1,2,3 order by 1 desc, 4 desc;
-- Small groups can still single people out: publish only cells with at least 10 rows.

-- Retention: delete rows older than 24 months
-- delete from public.situations where created_on < current_date - interval '24 months';
