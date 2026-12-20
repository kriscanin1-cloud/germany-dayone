// Proposes a topic and a kind for every card and benefit, for the owner to check.
//   node scripts/suggest-taxonomy.mjs            print the review table (Markdown)
//   node scripts/suggest-taxonomy.mjs --write    also write src/content/taxonomy.json
// Topics are in src/content/topics.json. A card's kind is "action" (the person has to do, apply, choose or check
// something) or "guide" (rules, rights, tips: good to know). The rules below are a draft: the owner's corrections win,
// and are made in taxonomy.json (or here, then --write again). Reads content only; no dependencies, no network.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(join(dirname(fileURLToPath(import.meta.url)), '..'))
const read = (p) => JSON.parse(readFileSync(join(root, p), 'utf8'))
const base = read('src/content/first30days.de.json')
const tasks = [...base.tasks]
const dir = join(root, 'src/content/tasks')
if (existsSync(dir)) for (const f of readdirSync(dir).filter((f) => f.endsWith('.json')).sort()) tasks.push(...read(`src/content/tasks/${f}`).tasks)
const topics = read('src/content/topics.json').topics

const ids = (s) => s.trim().split(/\s+/)

/** topic by block; ids listed below override the block */
const BLOCK_TOPIC = { B01: 'first-days', B02: 'work-tax', B04: 'money-health', B06: 'housing', B07: 'phone-online', B08: 'getting-around' }
const TOPIC = {
  papers: ids('eu-right-of-residence lost-documents deregister-when-leaving permit-extension-in-time online-id residence-permit anmeldung residence-permit-visa-free tourist-visa-advice chancenkarte-job-switch arrival-book-registration'),
  study: ids('student-insurance-proof semester-fee studienkolleg-check university-enrolment student-work-limits blocked-account choose-student-housing'),
  housing: ids('temporary-housing-options choose-deposit-form find-housing electricity-internet'),
  'money-health': ids('dog-tax broadcasting-fee health-insurance bank-account family-doctor liability-insurance instant-transfers epa-health-record online-pharmacy-check'),
  'family-people': ids('kindergeld-apply integration-course-check integration-course-places kita-application school-enrolment measles-proof meet-people kita-school child-car-seat'),
  'work-tax': ids('employer-documents tax-id social-security-number elster-account'),
  'first-days': ids('emergency-numbers nora-emergency-app'),
  'phone-online': ids('sim-card'),
  'getting-around': ids('public-transport driving-licence intercity-travel choose-used-bike arrival-first-ticket arrival-flight-problems'),
  'help-rights': ids('protection-counselling'),
}
/** cards that are guides (rules, rights, tips); every other card is an action */
const GUIDE = ids(`
  arrival-cash arrival-sunday-shopping arrival-pharmacy-night arrival-bottle-deposit arrival-waste-sorting arrival-quiet-hours
  arrival-tap-water arrival-ventilation arrival-id-on-request arrival-medicines arrival-food-import arrival-moving-goods-customs
  arrival-flight-problems arrival-pets arrival-public-holidays arrival-tipping arrival-plugs
  eu-right-of-residence probation-notice annual-leave working-hours sick-leave church-tax minijob-limits tax-return-basics
  ways-to-pay intercity-travel loyalty-cards
  rental-scams rent-terms notice-period rental-application-data rent-increase-rules stepped-rent fixed-term-lease landlord-termination
  rent-defects subletting-permission smoke-alarms broker-fee cosmetic-repairs pets-in-flat index-rent heating-cost-split balcony-solar
  second-home-tax-berlin
  internet-contract-rights fake-messages roaming-home-sim instant-transfers account-security classifieds-scams job-scam-video-ident
  fake-police-calls hello-mum-scam non-eu-orders epa-health-record packstation online-pharmacy-check
  deutschlandticket-basics ticket-inspection rail-strike bike-rules e-scooter-rules sparpreis-vs-flexpreis winter-tyres rescue-lane
  drink-driving-car fernbus-rights bike-on-train pedelec-rules bike-theft phone-while-driving hu-inspection accident-steps thc-driving
  parking-disc low-emission-zones child-car-seat speed-limits right-before-left
  tourist-visa-advice student-work-limits
`)
const BENEFIT_TOPIC = {
  'family-people': ids('kindergeld kinderzuschlag elterngeld integration-course berufssprachkurs vhs vhs-lernportal university-language'),
  'work-tax': ids('tax-refund recognition-advice minimum-wage unemployment-benefit'),
  study: ids('bafoeg semesterticket student-discounts scholarships studierendenwerk international-office'),
  'getting-around': ids('deutschlandticket jobticket'),
  'money-health': ids('broadcasting-exemption doctor-appointments'),
  housing: ids('mieterverein'),
  'help-rights': ids('migration-counselling faire-integration faire-mobilitaet work-hotline trade-union verbraucherzentrale refugee-council crisis-line beratungshilfe law-clinic tafel'),
}

const flip = (m) => Object.fromEntries(Object.entries(m).flatMap(([topic, list]) => list.map((id) => [id, topic])))
const taskTopic = flip(TOPIC)
const benefitTopic = flip(BENEFIT_TOPIC)
const guides = new Set(GUIDE)

const out = { version: 1, note: 'Draft proposed by scripts/suggest-taxonomy.mjs; the owner checks it. A card without an entry fails content check 12.', tasks: {}, benefits: {} }
for (const t of tasks) out.tasks[t.id] = { topic: taskTopic[t.id] ?? BLOCK_TOPIC[t.block] ?? 'first-days', kind: guides.has(t.id) ? 'guide' : 'action' }
for (const e of base.entitlements) out.benefits[e.id] = { topic: benefitTopic[e.id] ?? 'help-rights' }

const unknown = [...GUIDE, ...Object.keys(taskTopic)].filter((id) => !(id in out.tasks))
const unknownB = Object.keys(benefitTopic).filter((id) => !(id in out.benefits))
if (unknown.length || unknownB.length) {
  console.error('Rules name ids that are not in the content:', [...new Set(unknown), ...unknownB].join(', '))
  process.exit(1)
}

if (process.argv.includes('--write')) writeFileSync(join(root, 'src/content/taxonomy.json'), JSON.stringify(out, null, 2) + '\n')

// the review table
const title = new Map([...tasks.map((t) => [t.id, t.title.en]), ...base.entitlements.map((e) => [e.id, e.title.en])])
const lines = ['# Topic and kind for every card and benefit (draft for review)', '']
const kindsCount = { action: 0, guide: 0 }
for (const v of Object.values(out.tasks)) kindsCount[v.kind]++
lines.push(`${tasks.length} cards (${kindsCount.action} actions, ${kindsCount.guide} guides) and ${base.entitlements.length} benefits.`, '')
for (const tp of topics) {
  const cards = Object.entries(out.tasks).filter(([, v]) => v.topic === tp.id)
  const bens = Object.entries(out.benefits).filter(([, v]) => v.topic === tp.id)
  lines.push(`## ${tp.title.en} (${cards.length} cards, ${bens.length} benefits)`, '', `_${tp.intro.en}_`, '', '| id | title | kind |', '|---|---|---|')
  for (const [id, v] of cards) lines.push(`| \`${id}\` | ${title.get(id)} | ${v.kind} |`)
  for (const [id] of bens) lines.push(`| \`${id}\` | ${title.get(id)} | benefit |`)
  lines.push('')
}
console.log(lines.join('\n'))
