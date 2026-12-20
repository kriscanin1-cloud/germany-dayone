// Lists cards whose reviewBy date has passed, so they get checked again.
//   npm run content:stale             print the list, always exit 0
//   npm run content:stale -- --strict print the list, exit 1 if any card is overdue (for a reminder job)
// Reads src/content/first30days.de.json and every file in src/content/tasks/. No dependencies.
// Test helpers: --today=YYYY-MM-DD (instead of the real date), --root=<dir> (instead of the repository).
import { readdirSync, readFileSync, existsSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const args = process.argv.slice(2)
const flag = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const strict = args.includes('--strict')
const root = resolve(flag('root') ?? join(dirname(fileURLToPath(import.meta.url)), '..'))
const now = new Date()
const today = flag('today') ?? `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`
if (!/^\d{4}-\d{2}-\d{2}$/.test(today)) {
  console.error(`--today must be YYYY-MM-DD, got "${today}"`)
  process.exit(2)
}

const files = ['src/content/first30days.de.json']
const dir = join(root, 'src/content/tasks')
if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) files.push(`src/content/tasks/${f}`)

const stale = []
let cards = 0
for (const file of files) {
  const path = join(root, file)
  if (!existsSync(path)) continue
  const tasks = JSON.parse(readFileSync(path, 'utf8')).tasks ?? []
  for (const t of tasks) {
    cards++
    // dates are ISO, so comparing the strings compares the days
    if (typeof t.reviewBy === 'string' && t.reviewBy < today) stale.push({ file, id: t.id, reviewBy: t.reviewBy, volatility: t.volatility ?? '-' })
  }
}

if (!stale.length) {
  console.log(`No overdue cards (${cards} checked, today ${today}).`)
} else {
  stale.sort((a, b) => a.reviewBy.localeCompare(b.reviewBy) || a.id.localeCompare(b.id))
  console.log(`${stale.length} card(s) overdue for review (${cards} checked, today ${today}):`)
  for (const s of stale) console.log(`  ${s.id}  reviewBy ${s.reviewBy}  volatility ${s.volatility}  ${s.file}`)
}
if (strict && stale.length) process.exit(1)
