import { TaskRow } from './TaskRow'
import type { PlannedTask } from '../lib/engine'
import { t } from '../lib/i18n'

/** Guides (rules, rights, tips) under a week, closed by default so the week shows what there is to do. Open while searching. */
export function GuideGroup({
  guides,
  titles,
  open,
  label,
  from,
}: {
  guides: PlannedTask[]
  titles: Map<string, string>
  open?: boolean
  /** month label for cards in "Later" */
  label?: (p: PlannedTask) => string
  from?: 'topics'
}) {
  if (guides.length === 0) return null
  return (
    <details open={open} className="mt-3 rounded-md border-2 border-ink/20">
      <summary className="cursor-pointer px-3.5 py-3 font-semibold">{t('guides.title', { n: String(guides.length) })}</summary>
      <ol className="px-3.5">
        {guides.map((p) => (
          <TaskRow key={p.task.id} p={p} titles={titles} plain label={label?.(p)} from={from} />
        ))}
      </ol>
    </details>
  )
}
