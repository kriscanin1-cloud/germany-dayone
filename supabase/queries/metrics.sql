-- Day One — numbers for the Circle U application and weekly check-ins.
-- Paste one block at a time into Supabase → SQL Editor → Run. Read-only.

-- 1. Headline numbers (activation, meetup intent)
select * from public.metric_activation_7d;

-- 2. Return in week 2 (only users onboarded 14+ days ago count)
select * from public.metric_week2_return;

-- 3. Funnel: visitors → onboarding → useful action
select
  count(distinct anon_id) filter (where name = 'app_opened')           as visitors,
  count(distinct anon_id) filter (where name = 'onboarding_started')   as started_onboarding,
  count(distinct anon_id) filter (where name = 'onboarding_completed') as completed_onboarding,
  count(distinct anon_id) filter (where name in ('task_opened','task_done')) as used_tasks,
  count(distinct anon_id) filter (where name = 'entitlement_opened')   as opened_entitlements,
  count(distinct anon_id) filter (where name = 'discover_category')    as browsed_discover
from public.events;

-- 4. Where people drop out of onboarding (step = question number)
select props->>'question' as question, (props->>'step')::int as step, count(distinct anon_id) as users
from public.events where name = 'onboarding_step'
group by 1, 2 order by 2;

-- 5. Tasks done per user in the first 30 days
with o as (select anon_id, min(created_at) t0 from public.events where name = 'onboarding_completed' group by 1)
select round(avg(n), 1) as avg_tasks_done, percentile_cont(0.5) within group (order by n) as median
from (
  select o.anon_id, count(e.*) filter (where e.name = 'task_done' and e.created_at <= o.t0 + interval '30 days') as n
  from o left join public.events e using (anon_id) group by o.anon_id
) t;

-- 6. Which tasks people open and tick
select props->>'task' as task,
       count(*) filter (where name = 'task_opened') as opened,
       count(*) filter (where name = 'task_done')   as done
from public.events where name in ('task_opened','task_done')
group by 1 order by opened desc;

-- 7. Provider clicks (affiliate potential) and entitlements opened
select 'provider' as kind, props->>'name' as item, count(distinct anon_id) as users
from public.events where name = 'choice_clicked' group by 2
union all
select 'entitlement', props->>'id', count(distinct anon_id)
from public.events where name = 'entitlement_opened' group by 2
order by kind, users desc;

-- 8. People tab (fake door): who wants meetups
select name, props->>'kind' as kind, count(distinct anon_id) as users
from public.events where name in ('meetup_create_opened','meetup_created','meetup_rsvp','meetup_notify','people_filter')
group by 1, 2 order by users desc;

-- 9. Who our newcomers are — anonymous situations (no ID, can't be linked to events)
--    Publish only groups with at least 10 rows.
select purpose, citizenship, status, count(*) as people
from public.situations group by 1, 2, 3 having count(*) >= 10 order by people desc;

-- 10. Newcomers by state and arrival month
select arrival_month, state, count(*) as people
from public.situations group by 1, 2 order by 1 desc, 3 desc;

-- 11. Errors in the app (type only, never the message)
select props->>'kind' as kind, count(*) as times, max(created_at) as last_seen
from public.events where name = 'app_error' group by 1 order by times desc;

-- 12. Daily activity (last 30 days)
select date_trunc('day', created_at)::date as day, count(distinct anon_id) as active_users, count(*) as events
from public.events where created_at > now() - interval '30 days'
group by 1 order by 1;

-- ── User testing (added Dec 2026) ─────────────────────────────────────────

-- 13. The three first metrics: finish the questions, tick a task, come back in week 2
with started as (
  select distinct anon_id from public.events
  where name = 'onboarding_started' and coalesce(props->>'editing', 'false') <> 'true'
),
completed as (select distinct anon_id from public.events where name = 'onboarding_completed'),
ticked as (select distinct anon_id from public.events where name = 'task_done')
select
  (select count(*) from started)                                                      as started,
  (select count(*) from completed)                                                    as completed,
  round(100.0 * (select count(*) from completed) / nullif((select count(*) from started), 0), 1) as completed_pct,
  (select count(*) from ticked t join completed c using (anon_id))                    as ticked_a_task,
  round(100.0 * (select count(*) from ticked t join completed c using (anon_id))
        / nullif((select count(*) from completed), 0), 1)                             as ticked_pct,
  (select week2_return_pct from public.metric_week2_return)                           as week2_return_pct;

-- 14. Which of the four parts people use (of those who finished onboarding)
--     screen_viewed exists since Dec 2026; earlier users only count through actions.
--     From 21 Dec 2026 the menu is Plan · Topics · Discover · Words · Me (People is a card in Discover). Screen names:
--     old 'timeline' = plan (or Discover, told apart by next_steps_view) and 'entitled' (now also reached from Topics);
--     new 'plan', 'topics', 'topic', 'discover', 'glossary', 'search'. Parts are kept as before so old and new rows add up.
with onboarded as (select distinct anon_id from public.events where name = 'onboarding_completed'),
parts as (
  select anon_id,
    case
      when (name = 'screen_viewed' and props->>'screen' in ('timeline', 'plan', 'task')) or name in ('task_opened', 'task_done') then '1 next steps'
      when (name = 'screen_viewed' and props->>'screen' in ('entitled', 'topics', 'topic')) or name in ('entitlement_opened', 'topic_opened') then '2 entitled and topics'
      when (name = 'next_steps_view' and props->>'view' = 'discover') or name in ('discover_category', 'taste_opened', 'city_guide_opened')
        or (name = 'screen_viewed' and props->>'screen' like 'discover%') then '3 discover'
      when (name = 'screen_viewed' and props->>'screen' like 'people%') or name like 'meetup%' or name = 'people_filter' then '4 people'
      when (name = 'screen_viewed' and props->>'screen' = 'glossary') then '5 words'
      when (name = 'screen_viewed' and props->>'screen' = 'search') or name = 'search_used' then '6 search'
    end as part
  from public.events
  where not (name = 'screen_viewed' and props->>'example' = 'true')
)
select part, count(distinct p.anon_id) as users,
       round(100.0 * count(distinct p.anon_id) / nullif((select count(*) from onboarded), 0), 1) as pct_of_onboarded
from parts p join onboarded o using (anon_id)
where part is not null group by part order by part;

-- 15. In-app feedback (no IDs, day only — needs migration 006)
select rating, count(*) as answers from public.feedback group by 1 order by 1;

select created_on, rating, message from public.feedback
where message is not null order by created_on desc, id desc limit 50;

-- 16. Installed to the home screen, and the feedback card closed with "Not now"
select
  count(distinct anon_id) filter (where name = 'app_opened' and props->>'is_standalone' = 'true') as opened_installed,
  count(distinct anon_id) filter (where name = 'app_opened')                                      as opened_any,
  count(distinct anon_id) filter (where name = 'feedback_later')                                   as feedback_not_now
from public.events;
