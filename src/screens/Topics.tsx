import { useEffect, useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { DoneDialog, TaskRow } from '../components/TaskRow'
import { track } from '../lib/analytics'
import { scenario, SHOW_DRAFTS } from '../lib/content'
import { withApp } from '../lib/pageTitle'
import { planEntitlements, planTasks } from '../lib/engine'
import { t } from '../lib/i18n'
import { toProfile } from '../lib/questionnaire'
import { sampleProfile } from '../lib/sample'
import { taxonomy, topics } from '../lib/taxonomy'
import { topicContent, topicSummaries } from '../lib/topicView'
import { useDone } from '../lib/useDone'

/** The person's profile, and the cards and benefits that apply to them (same rules as the plan). */
function usePersonal() {
  const done = useDone()
  const { saved } = done
  const profile = useMemo(
    () => (saved.profile && !saved.profile.citizenship && saved.answers ? toProfile(saved.answers) : (saved.profile ?? sampleProfile())),
    [saved.profile, saved.answers],
  )
  const plan = useMemo(() => planTasks(scenario.tasks, profile, saved.done, { showDrafts: SHOW_DRAFTS }), [profile, saved.done])
  const benefits = useMemo(() => planEntitlements(scenario.entitlements, profile, { showDrafts: SHOW_DRAFTS }), [profile])
  const titles = useMemo(() => new Map(scenario.tasks.map((x) => [x.id, x.title.en])), [])
  return { ...done, profile, plan, benefits, titles, example: !saved.profile }
}

/** Topics: the same cards as the plan, sorted by subject instead of by week. Benefits live in their topic too. */
export function Topics() {
  const { plan, benefits } = usePersonal()
  const list = useMemo(() => topicSummaries(topics, plan, benefits, taxonomy), [plan, benefits])
  return (
    <section>
      <h1 className="font-sign text-[32px] leading-none font-bold">{t('topics.title')}</h1>
      <p className="mt-3 text-muted">{t('topics.intro')}</p>

      <Link to="/entitled" className="mt-5 flex items-center justify-between gap-3 rounded-md border-2 border-ink bg-sign p-3">
        <span>
          <span className="block font-semibold">{t('topics.benefits')}</span>
          <span className="block text-sm">{t('topics.benefitsHint', { n: String(benefits.length) })}</span>
        </span>
        <span aria-hidden className="text-xl">›</span>
      </Link>

      <ul className="mt-4 space-y-2">
        {list.map(({ topic, open, actions, guides, benefits: nb }) => (
          <li key={topic.id}>
            <Link to={`/topics/${topic.id}`} className="flex items-center justify-between gap-3 rounded-md border-2 border-ink/20 p-3.5">
              <span className="min-w-0">
                <span className="block text-[17px] leading-snug font-semibold">{topic.title.en}</span>
                <span className="mt-0.5 block text-sm text-muted">{topic.intro.en}</span>
                <span className="mt-1.5 block text-sm font-semibold">
                  {[
                    actions > 0 && t('topics.todo', { open: String(open), n: String(actions) }),
                    guides > 0 && t('topics.guides', { n: String(guides) }),
                    nb > 0 && t('topics.benefitsN', { n: String(nb) }),
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
              </span>
              <span aria-hidden className="text-xl">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}

/** One topic: what to do, what to know, what you can get. */
export function TopicPage() {
  const { id } = useParams()
  const topic = topics.find((x) => x.id === id)
  const { plan, benefits, titles, ask, asking, confirm, close, example } = usePersonal()
  useEffect(() => {
    if (topic) track('topic_opened', { topic: topic.id })
  }, [topic])
  useEffect(() => {
    if (topic) document.title = withApp(topic.title.en)
  }, [topic])
  const c = useMemo(() => (topic ? topicContent(topic.id, plan, benefits, taxonomy) : null), [topic, plan, benefits])

  if (!topic || !c)
    return (
      <section>
        <p className="text-muted">{t('topics.notFound')}</p>
        <Link to="/topics" className="mt-4 inline-block font-semibold underline">‹ {t('topics.title')}</Link>
      </section>
    )

  return (
    <section>
      <Link to="/topics" className="-ml-1 inline-block py-2 font-semibold">‹ {t('topics.title')}</Link>
      <h1 className="mt-2 font-sign text-[32px] leading-none font-bold">{topic.title.en}</h1>
      <p className="mt-3 text-muted">{topic.intro.en}</p>

      {c.actions.length > 0 && (
        <div className="mt-6">
          <h2 className="border-b-2 border-ink pb-1.5 font-sign text-2xl font-bold">{t('topics.actions')}</h2>
          <ol>
            {c.actions.map((p) => (
              <TaskRow
                key={p.task.id}
                p={p}
                titles={titles}
                locked={example}
                from="topics"
                label={t('week.n', { n: String(p.week) })}
                onToggle={() => ask(p.task.id, p.task.title.en)}
              />
            ))}
          </ol>
        </div>
      )}

      {c.guides.length > 0 && (
        <div className="mt-6">
          <h2 className="border-b-2 border-ink pb-1.5 font-sign text-2xl font-bold">{t('topics.guidesTitle')}</h2>
          <ol>
            {c.guides.map((p) => (
              <TaskRow key={p.task.id} p={p} titles={titles} plain from="topics" />
            ))}
          </ol>
        </div>
      )}

      {c.benefits.length > 0 && (
        <div className="mt-6">
          <h2 className="border-b-2 border-ink pb-1.5 font-sign text-2xl font-bold">{t('topics.benefits')}</h2>
          <ul>
            {c.benefits.map((b) => (
              <li key={b.id} className="border-b border-ink/15 py-3.5">
                <Link to={`/entitled?open=${b.id}`} className="block">
                  <span className="text-[17px] leading-snug font-semibold">{b.title.en}</span>
                  <span className="ml-2 bg-sign px-1.5 text-[15px] font-semibold">{b.valueHint.en}</span>
                  <span className="mt-0.5 line-clamp-2 block text-sm text-muted">{b.who.en}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      <DoneDialog asking={asking} confirm={confirm} close={close} />
    </section>
  )
}
