// Lists content that is due for a review, for the review every two weeks (docs/CONTENT_LOG.md).
//   npm run content:stale             print the list, always exit 0
//   npm run content:stale -- --strict print the list, exit 1 if anything is due (for a reminder job)
// An item is due when its `reviewBy` date has passed, or when its review window since `lastVerified` has passed.
// Window by `volatility`: high 14 days, medium 90 days (also when the field is missing), low 180 days; event: only `reviewBy`.
// Reads src/content/first30days.de.json (tasks, entitlements, milestones), every file in src/content/tasks/,
// glossary.de.json (terms) and regional.de.json (words). No dependencies, no writes, no network.
// Options: --ahead=N also list items that fall due within N days (default 0), --today=YYYY-MM-DD (instead of the real date),
// --root=<dir> (instead of the repository).
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const WINDOW_DAYS = { high: 14, medium: 90, low: 180 }

const args = process.argv.slice(2)
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const strict = args.includes('--strict')
const root = resolve(flag('root') ?? join(dirname(fileURLToPath(import.meta.url)), '..'))
const now = new Date()
const today = flag('today') ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
const ahead = Number(flag('ahead') ?? 0)
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) {
  console.error(`--today must be YYYY-MM-DD, got "${today}"`)
  process.exit(2)
}
if (!Number.isInteger(ahead) || ahead < 0) {
  console.error(`--ahead must be a whole number of days, got "${flag('ahead')}"`)
  process.exit(2)
}

const ISO = /^\d{4}-\d{2}-\d{2}$/
/** ISO date plus days, as an ISO date (UTC arithmetic, so no daylight-saving drift). */
function plus(iso, days) {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10)
}

const read = (file) => {
  const path = join(root, file)
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : {}
}

// [file, kind, items]
const sources = []
const base = read('src/content/first30days.de.json')
sources.push(['src/content/first30days.de.json', 'task', base.tasks ?? []])
sources.push(['src/content/first30days.de.json', 'benefit', base.entitlements ?? []])
sources.push(['src/content/first30days.de.json', 'milestone', base.milestones ?? []])
const dir = join(root, 'src/content/tasks')
if (existsSync(dir))
  for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort())
    sources.push([`src/content/tasks/${f}`, 'task', read(`src/content/tasks/${f}`).tasks ?? []])
sources.push(['src/content/glossary.de.json', 'term', read('src/content/glossary.de.json').terms ?? []])
sources.push(['src/content/regional.de.json', 'word', read('src/content/regional.de.json').words ?? []])

const horizon = plus(today, ahead)
const due = []
let items = 0
let noVolatility = 0
for (const [file, kind, list] of sources) {
  for (const x of list) {
    items++
    if (!x.volatility) noVolatility++
    const reasons = []
    // dates are ISO, so comparing the strings compares the days
    if (typeof x.reviewBy === 'string' && x.reviewBy <= horizon) reasons.push({ why: 'reviewBy', date: x.reviewBy })
    const days = WINDOW_DAYS[x.volatility ?? 'medium']
    if (days && typeof x.lastVerified === 'string' && ISO.test(x.lastVerified)) {
      const end = plus(x.lastVerified, days)
      if (end <= horizon) reasons.push({ why: `${x.volatility ?? 'medium'} window ${days} d`, date: end })
    }
    if (!reasons.length) continue
    const first = reasons.map((r) => r.date).sort()[0]
    due.push({ file, kind, id: x.id, date: first, why: reasons.map((r) => r.why).join(', '), volatility: x.volatility ?? '-', overdue: first <= today })
  }
}

const note = ahead ? `, including those due within ${ahead} days` : ''
if (!due.length) {
  console.log(`Nothing due (${items} items checked, today ${today}${note}).`)
} else {
  due.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id))
  const overdue = due.filter((d) => d.overdue).length
  console.log(`${due.length} item(s) due for review, ${overdue} due now or overdue (${items} checked, today ${today}${note}):`)
  for (const d of due)
    console.log(`  ${d.kind.padEnd(9)} ${d.id}  due ${d.date}${d.overdue ? '' : ' (soon)'}  ${d.why}  volatility ${d.volatility}  ${d.file}`)
}
if (noVolatility) console.log(`${noVolatility} item(s) have no volatility and use the medium window (90 days).`)
// --strict: only what is already due fails, not what is merely coming up
if (strict && due.some((d) => d.overdue)) process.exit(1)
