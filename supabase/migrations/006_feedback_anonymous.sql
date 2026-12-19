-- Day One Germany — in-app feedback without any link to a person
-- Run after 001–005 in Supabase → SQL Editor. Safe to run more than once. Keeps existing rows.
--
-- The app now sends feedback (rating 1–5 and/or a short text) from Next steps and Me.
-- Like `situations` (005), a feedback row must not be joinable to usage events:
--   * no anon_id: the app stops sending it, and anon may no longer set it;
--   * created_on is the day only; the exact created_at is no longer filled for new rows.

alter table public.feedback alter column anon_id drop not null;
alter table public.feedback add column if not exists created_on date not null default current_date;
-- rows saved before this migration keep their own day
update public.feedback set created_on = created_at::date where created_at is not null and created_on <> created_at::date;
alter table public.feedback alter column created_at drop not null;
alter table public.feedback alter column created_at drop default;

-- A row must carry something.
alter table public.feedback drop constraint if exists feedback_not_empty;
alter table public.feedback add constraint feedback_not_empty check (rating is not null or message is not null);

-- Insert rating and message only; id and created_on come from the database. No reading back.
revoke all on public.feedback from anon, authenticated;
grant insert (rating, message) on public.feedback to anon;

-- Read in the SQL editor:
-- select created_on, rating, message from public.feedback order by created_on desc, id desc;
