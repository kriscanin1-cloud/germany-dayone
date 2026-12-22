import { useEffect, useState, type MouseEvent } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { taskEventAt } from '../lib/calendar'
import { fmtChecked } from '../lib/dates'
import { appBaseUrl } from '../lib/download'
import { track } from '../lib/analytics'
import { scenario, SHOW_DRAFTS } from '../lib/content'
import { dueDate, daysBetween, isParked, parseDate } from '../lib/engine'
import { glossary, termsFor } from '../lib/glossary'
import { t } from '../lib/i18n'
import { withApp } from '../lib/pageTitle'
import { safeUrl } from '../lib/url'
import { toProfile } from '../lib/questionnaire'
import { sampleProfile } from '../lib/sample'
import { choiceRows, hasPartner, nextCards, stepExtras, verdictCards } from '../lib/taskView'
import { useDone } from '../lib/useDone'
import type { ChoiceItem } from '../lib/types'
import { CalendarButton } from '../components/CalendarButton'
import { CheckedLine } from '../components/CheckedLine'
import { KeyMark } from '../components/KeyMark'
import { DoneDialog } from '../components/TaskRow'

export function TaskDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { key } = useLocation()
  const task = scenario.tasks.find((x) => x.id === id)
  const { saved, isDone, ask, asking, confirm, close } = useDone()
  // the example plan's profile, fixed for this visit (it counts days from "today")
  const [example] = useState(() => sampleProfile())
  const [today] = useState(() => new Date())

  useEffect(() => {
    if (task) track('task_opened', { task: task.id })
  }, [task])
  useEffect(() => {
    if (task) document.title = withApp(task.title.en)
  }, [task])
  /** Back goes to where the person came from (the plan at the same place, a topic, a word); a direct link goes to the plan. */
  const goBack = (e: MouseEvent) => {
    if (key === 'default') return
    e.preventDefault()
    navigate(-1)
  }

  if (!task) {
    return (
      <section>
        <p className="text-muted">{t('task.notFound')}</p>
        <Link to="/plan" className="mt-4 inline-block font-semibold underline">‹ {t('task.back')}</Link>
      </section>
    )
  }

  const profile = saved.profile && !saved.profile.citizenship && saved.answers ? toProfile(saved.answers) : saved.profile
  const week = profile
    ? Math.max(1, Math.ceil((daysBetween(parseDate(profile.arrival), dueDate(task, profile)) + 1) / 7))
    : null
  const done = isDone(task.id)
  const titles = new Map(scenario.tasks.map((x) => [x.id, x.title.en]))
  const deps = task.dependsOn.filter((d) => !saved.done.includes(d))
  const verdicts = task.choices ? verdictCards(task.choices) : []
  const words = termsFor(task, glossary)
  const after = nextCards(task, scenario.tasks, profile ?? example, SHOW_DRAFTS)

  return (
    <article className="pb-6">
      <Link to="/plan" onClick={goBack} className="-ml-1 inline-block py-2 font-semibold">‹ {t('task.back')}</Link>

      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-semibold">
        {week && <span className="bg-sign px-2 py-0.5">{t('task.when', { n: String(week) })}</span>}
        {task.deadline.hard && <span className="text-alert">{t('task.legal')}</span>}
      </div>
      <h1 className={`mt-2 font-sign text-[30px] leading-tight font-bold ${done ? 'text-muted line-through' : ''}`}>
        {task.essential && <KeyMark />}{task.title.en}
      </h1>
      <p className="mt-3 text-[17px]">{task.summary.en}</p>
      {task.deadline.note && <p className="mt-3 border-l-4 border-alert pl-3 text-sm">{task.deadline.note.en}</p>}
      {saved.profile && profile && isParked(task, profile) && (
        <p role="status" className="mt-3 border-l-4 border-sign pl-3 text-sm">{t('task.parked')}</p>
      )}
      {deps.length > 0 && (
        <p className="mt-3 text-sm text-muted">{t('task.first', { list: deps.map((d) => titles.get(d) ?? d).join('; ') })}</p>
      )}

      <Section title={t('task.why')}>
        <p>{task.why.en}</p>
      </Section>

      {words.length > 0 && (
        <Section title={t('task.terms')}>
          <ul className="flex flex-wrap gap-2">
            {words.map((w) => (
              <li key={w.id} className="max-w-full">
                <Link to={`/glossary#${w.id}`} className="block rounded-md border-2 border-ink/20 px-3 py-1.5 text-left">
                  <span className="font-sign font-bold">{w.term}</span>
                  <span className="text-sm text-muted"> · {w.short.en}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {task.choices && (
        <Section title={task.choices.title.en}>
          {task.choices.intro && <p className="mb-3">{task.choices.intro.en}</p>}
          {verdicts.length > 0 && (
            <ul className="mb-4 space-y-2">
              {verdicts.map(({ criterion, verdict, anchor }) => (
                <li key={`${criterion.id}-${verdict.item}`}>
                  <button
                    type="button"
                    onClick={() => scrollToChoice(anchor)}
                    className="w-full rounded-md border-2 border-ink p-3 text-left"
                  >
                    <span className="block font-semibold">
                      {t('task.verdict', { label: criterion.label.en, item: verdict.item })}
                    </span>
                    <span className="mt-0.5 block text-sm">{verdict.why.en}</span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <ul className="space-y-3">
            {choiceRows(task.choices).map(({ item, anchor, partner }) => (
              <Choice key={item.name} c={item} anchor={anchor} partner={partner} />
            ))}
          </ul>
          {hasPartner(task.choices) && <p className="mt-3 text-sm text-muted">{t('task.commission')}</p>}
          {task.choices.note && <p className="mt-3 text-sm text-muted">{task.choices.note.en}</p>}
          {task.choices.asOf && (
            <p className="mt-1 text-sm text-muted">{t('task.pricesChecked', { date: fmtChecked(task.choices.asOf) })}</p>
          )}
        </Section>
      )}

      {task.steps.length > 0 && (
        <Section title={t('task.steps')}>
          <ol className="space-y-3">
            {task.steps.map((s, i) => (
              <li key={i} className="flex gap-3">
                <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-ink font-sign font-bold text-sign">
                  {i + 1}
                </span>
                <div className="min-w-0 pt-0.5">
                  <p>{s.en}</p>
                  {stepExtras(s).map((e) => (
                    <p key={e.kind} className="text-sm text-muted">
                      {t(e.kind === 'when' ? 'task.when.step' : e.kind === 'where' ? 'task.where' : 'task.cost')} {e.text}
                    </p>
                  ))}
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      {task.documents.length > 0 && (
        <Section title={t('task.documents')}>
          <ul className="list-disc space-y-1 pl-5">
            {task.documents.map((d, i) => (
              <li key={i}>{d.en}</li>
            ))}
          </ul>
        </Section>
      )}

      {task.pitfalls && task.pitfalls.length > 0 && (
        <Section title={t('task.pitfalls')}>
          <ul className="space-y-2">
            {task.pitfalls.map((x, i) => (
              <li key={i} className="border-l-4 border-alert pl-3">{x.en}</li>
            ))}
          </ul>
        </Section>
      )}

      {task.ifItGoesWrong && task.ifItGoesWrong.length > 0 && (
        <Section title={t('task.ifWrong')}>
          <ul className="space-y-2">
            {task.ifItGoesWrong.map((x, i) => (
              <li key={i}>{x.en}</li>
            ))}
          </ul>
        </Section>
      )}

      {task.tips && task.tips.length > 0 && (
        <Section title={t('task.tips')}>
          <ul className="space-y-2">
            {task.tips.map((x, i) => (
              <li key={i} className="border-l-4 border-sign pl-3">{x.en}</li>
            ))}
          </ul>
        </Section>
      )}

      {task.links.length > 0 && (
        <Section title={t('task.links')}>
          <ul className="space-y-1">
            {task.links.map((l) => (
              <li key={l.url}>
                <a href={safeUrl(l.url)} target="_blank" rel="noopener noreferrer" className="font-semibold underline">
                  {l.label.en} ↗
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {after.length > 0 && (
        <Section title={t('task.next')}>
          <ul className="space-y-1">
            {after.map((x) => (
              <li key={x.id}>
                <Link to={`/task/${x.id}`} className="font-semibold underline">
                  {x.title.en} ›
                </Link>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <p className="mt-6 text-sm text-muted">
        <CheckedLine item={task} lastVerified={task.lastVerified} verified={task.status === 'verified'} />{' '}
        {t('me.disclaimer')}
      </p>

      {saved.profile && profile && !done && (
        <CalendarButton
          label={t('calendar.task')}
          filename={`day-one-${task.id}.ics`}
          scope="task"
          secondary
          events={() => [taskEventAt(task, dueDate(task, profile), today, appBaseUrl())]}
        />
      )}

      {saved.profile ? (
        <button
          type="button"
          onClick={() => ask(task.id, task.title.en)}
          className={`mt-6 w-full rounded-md py-4 text-lg font-semibold ${done ? 'border-2 border-ink' : 'bg-ink text-paper'}`}
        >
          {done ? t('task.isDone') : t('task.markDoneCta')}
        </button>
      ) : (
        <Link to="/" className="mt-6 block w-full rounded-md bg-ink py-4 text-center text-lg font-semibold text-paper">
          {t('task.exampleCta')}
        </Link>
      )}

      <DoneDialog asking={asking} confirm={confirm} close={close} />
    </article>
  )
}

/** Scrolls to a choice. Not a #link: the hash is used by the router. */
function scrollToChoice(anchor: string) {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  document.getElementById(anchor)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' })
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-7">
      <h2 className="border-b-2 border-ink pb-1 font-sign text-xl font-bold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  )
}

function Choice({ c, anchor, partner }: { c: ChoiceItem; anchor: string; partner: boolean }) {
  return (
    <li id={anchor} className="scroll-mt-4 rounded-md border-2 border-ink/20 p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="min-w-0 font-sign text-xl font-bold">
          {c.name}
          {partner && <span className="ml-2 bg-sign px-2 py-0.5 align-middle font-sans text-xs font-semibold">{t('task.partner')}</span>}
        </p>
        <a
          href={safeUrl(c.url)}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => track('choice_clicked', { name: c.name })}
          className="shrink-0 text-sm font-semibold underline"
        >
          Website ↗
        </a>
      </div>
      <p className="text-sm text-muted">{c.tag.en}</p>
      {c.price && <p className="mt-2 font-semibold">{c.price.en}</p>}
      {c.needs && c.needs.length > 0 && (
        <p className="text-sm text-muted">{t('task.youNeed', { list: c.needs.map((n) => n.en).join(', ') })}</p>
      )}
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div>
          <p className="text-sm font-semibold">{t('task.pros')}</p>
          <ul className="mt-1 space-y-1 text-[15px]">
            {c.pros.map((x, i) => (
              <li key={i} className="flex gap-2"><span aria-hidden className="font-bold">+</span>{x.en}</li>
            ))}
          </ul>
        </div>
        <div>
          <p className="text-sm font-semibold">{t('task.cons')}</p>
          <ul className="mt-1 space-y-1 text-[15px]">
            {c.cons.map((x, i) => (
              <li key={i} className="flex gap-2"><span aria-hidden className="font-bold text-alert">–</span>{x.en}</li>
            ))}
          </ul>
        </div>
      </div>
    </li>
  )
}
