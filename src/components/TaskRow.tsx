import { Link } from 'react-router-dom'
import { ConfirmDialog } from './ConfirmDialog'
import { KeyMark } from './KeyMark'
import type { PlannedTask } from '../lib/engine'
import { t } from '../lib/i18n'

export function DoneDialog({
  asking,
  confirm,
  close,
}: {
  asking: { title: string; done: boolean } | null
  confirm: () => void
  close: () => void
}) {
  return (
    <ConfirmDialog
      open={Boolean(asking)}
      title={asking?.done ? t('done.undoTitle') : t('done.askTitle')}
      body={asking?.title}
      yes={asking?.done ? t('done.undoYes') : t('done.yes')}
      no={asking?.done ? t('done.undoNo') : t('done.no')}
      onYes={confirm}
      onClose={close}
    />
  )
}

/**
 * One card in a list. An action has a round tick box; a guide (`plain`) is a link only, there is nothing to tick.
 * `from` tells the card page which menu item to light up (a card opened from Topics stays under Topics).
 */
export function TaskRow({
  p,
  titles,
  label,
  locked,
  plain,
  from,
  onToggle,
}: {
  p: PlannedTask
  titles: Map<string, string>
  label?: string
  locked?: boolean
  plain?: boolean
  from?: 'topics'
  onToggle?: () => void
}) {
  const { task, done, blockedBy } = p
  return (
    <li className="flex gap-3 border-b border-ink/15 py-3.5">
      {plain ? null : locked ? (
        <span aria-hidden className="mt-0.5 h-7 w-7 shrink-0 rounded-full border-2 border-dashed border-ink/30" />
      ) : (
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          aria-label={t('task.markDone', { title: task.title.en })}
          onClick={onToggle}
          className={`relative mt-0.5 grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 border-ink text-sm font-bold after:absolute after:-inset-2.5 after:content-[''] ${
            done ? 'bg-ink text-sign' : ''
          }`}
        >
          {done ? '✓' : ''}
        </button>
      )}
      <div className="min-w-0">
        {label && <p className="text-sm font-semibold">{label}</p>}
        <Link
          to={`/task/${task.id}`}
          state={from ? { from } : undefined}
          className={`block text-[17px] leading-snug font-semibold ${done && !plain ? 'text-muted line-through' : ''}`}
        >
          {task.essential && <KeyMark />}{task.title.en} <span aria-hidden className="text-muted no-underline">›</span>
        </Link>
        {(plain || !done) && (
          <p className="mt-1 text-sm text-muted">
            {task.deadline.hard && <span className="font-semibold text-alert">{t('task.legal')} </span>}
            {!plain && blockedBy.length > 0 && (
              <span>{t('task.first', { list: blockedBy.map((id) => titles.get(id) ?? id).join('; ') })} </span>
            )}
            {task.status === 'draft' && <span className="bg-sign-soft px-1">{t('draft.badge')}</span>}
          </p>
        )}
      </div>
    </li>
  )
}
