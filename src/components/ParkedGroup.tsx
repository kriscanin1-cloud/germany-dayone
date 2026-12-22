import { TaskRow } from './TaskRow'
import type { PlannedTask } from '../lib/engine'
import { t } from '../lib/i18n'

/** Cards an answer parked (`parkWhen`): closed by default, open while searching. Nothing is hidden for good. */
export function ParkedGroup({ parked, titles, open }: { parked: PlannedTask[]; titles: Map<string, string>; open?: boolean }) {
  if (parked.length === 0) return null
  return (
    <details open={open} className="mt-10 rounded-md border-2 border-ink/20">
      <summary className="cursor-pointer px-3.5 py-3 font-semibold">{t('parked.title', { n: String(parked.length) })}</summary>
      <p className="px-3.5 text-sm text-muted">{t('parked.note')}</p>
      <ol className="px-3.5">
        {parked.map((p) => (
          <TaskRow key={p.task.id} p={p} titles={titles} plain />
        ))}
      </ol>
    </details>
  )
}
