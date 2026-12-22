export type Purpose = 'study' | 'work' | 'chancenkarte' | 'family' | 'training' | 'other'

/** ISO 3166-2:DE */
export type StateCode =
  | 'DE-BW' | 'DE-BY' | 'DE-BE' | 'DE-BB' | 'DE-HB' | 'DE-HH' | 'DE-HE' | 'DE-MV'
  | 'DE-NI' | 'DE-NW' | 'DE-RP' | 'DE-SL' | 'DE-SN' | 'DE-ST' | 'DE-SH' | 'DE-TH'

/** Residence status ids, see questionnaire.json → status */
export type ResidenceStatus =
  | 'not_arrived' | 'visa_free' | 'national_visa' | 'fiktion' | 'temporary'
  | 'blue_card' | 'chancenkarte' | 'permanent' | 'protection' | 'not_sure' | 'other'

/** Citizenship group, see questionnaire.json → citizenship.
 * eu = EU/EEA/Switzerland (free movement);
 * best_friend = § 41 AufenthV: may enter visa-free and apply for a permit inside Germany;
 * other = everyone else. */
export type Citizenship = 'eu' | 'best_friend' | 'other'

export type Lang = 'en'
/** Translatable text; `en` is required. */
export type T = Partial<Record<Lang, string>> & { en: string }

export type Category = 'status' | 'money' | 'everyday' | 'people'
export type ContentStatus = 'draft' | 'verified'

export interface AppliesTo {
  purposes: Purpose[] | 'all'
  /** omit = everyone; false = non-EU only; true = EU only */
  euCitizen?: boolean
  /** omit = all of Germany */
  states?: StateCode[]
  /** city ids from places.de.json; omit = everywhere */
  cities?: string[]
  /** residence statuses; omit = any. A profile without a status (e.g. EU citizens) always matches. */
  statuses?: ResidenceStatus[]
  /** citizenship groups; omit = any */
  citizenship?: Citizenship[]
  /** profile answers that must match, e.g. { drives: ['yes','maybe'] }. A missing answer does not match. */
  match?: Partial<Record<MatchField, string[]>>
  /** at least one of these must also apply (OR across alternatives) */
  anyOf?: AppliesTo[]
}

export type MatchField = 'household' | 'housing' | 'drives'

/** Answers that can park a card (`parkWhen`). Option ids from questionnaire.json. */
export type ParkField = MatchField | 'contract' | 'degree' | 'studyStage' | 'admission' | 'familyWho' | 'childAges' | 'trainingKind'

/** Which date a deadline counts from. If that date is unknown, it counts from arrival with fallbackOffsetDays. */
export type DeadlineFrom = 'arrival' | 'moveIn' | 'visaEnd'

export interface Link {
  label: T
  url: string
  official: boolean
}

/** A step is a text; where, when and cost are optional extras shown under it. */
export type Step = T & {
  /** where exactly, e.g. "Lidl, any branch" */
  where?: T
  /** when, e.g. "on the day you arrive" */
  when?: T
  /** how much, e.g. "about €10" */
  cost?: T
}

/** One provider or route to compare, e.g. a mobile network or a bank. */
export interface ChoiceItem {
  name: string
  /** short line under the name, e.g. "Prepaid · O2 network" */
  tag: T
  pros: T[]
  cons: T[]
  url: string
  /** e.g. "€10 for 4 weeks" */
  price?: T
  /** what you need, e.g. "passport", "an address in Germany" */
  needs?: T[]
  /** true = partner. Gets a "Partner" label; the order of items never changes. */
  sponsored?: boolean
}

/** A question the verdicts answer, e.g. 'easiest', 'cheapest', 'best-for-students'. */
export interface ChoiceCriterion {
  id: string
  label: T
}

/** The best item for one criterion. `item` is a ChoiceItem.name exactly as written in items. */
export interface ChoiceVerdict {
  /** id from criteria */
  criterion: string
  item: string
  why: T
}

export interface Choices {
  title: T
  intro?: T
  items: ChoiceItem[]
  /** e.g. "Prices checked in Nov 2026" */
  note?: T
  criteria?: ChoiceCriterion[]
  verdicts?: ChoiceVerdict[]
  /** ISO date the prices were checked on */
  asOf?: string
}

/** How fast a card goes out of date. Not shown to people; used for review dates. */
export type Volatility = 'high' | 'medium' | 'low' | 'event'

/** Review dates, shared by every kind of content. `lastVerified` (on each type) = the day the sources were last opened and compared. */
export interface ContentDates {
  /** ISO date the text last changed in substance. Empty = not changed since first published. Not later than lastVerified. */
  updatedOn?: string
  /** one line on what changed, shown for a while after updatedOn; needs updatedOn */
  changeNote?: T
  volatility?: Volatility
  /** ISO date to check this again */
  reviewBy?: string
}

export interface Task extends ContentDates {
  id: string
  category: Category
  title: T
  summary: T
  why: T
  steps: Step[]
  documents: T[]
  /** options to compare (providers, banks…) */
  choices?: Choices
  /** short practical tips */
  tips?: T[]
  /** how people get cheated, what is often done wrong */
  pitfalls?: T[]
  /** what to do if … */
  ifItGoesWrong?: T[]
  /** task ids worth opening after this one */
  next?: string[]
  /** glossary term ids */
  terms?: string[]
  /** content block 'B01' … 'B08', for grouping and checks */
  block?: string
  /**
   * Key step: shown with a "!" and never hidden by what a person said about their way of life (household, housing, driving) and never parked.
   * Only legal facts may hide it: purpose, citizenship, status, state, city. Set by the owner; content check 14 enforces it.
   */
  essential?: boolean
  /**
   * Parked = moved to "Not for you right now" when an answer says so (any one field matches). Still searchable and
   * readable, not counted, not in the calendar. Never on an essential card; content check 15.
   */
  parkWhen?: Partial<Record<ParkField, string[]>>
  /**
   * The other way round: parked when the person answered the question and none of the listed options is among the
   * answers ("show only to people with a school-age child"). No answer = not parked. Same rules as `parkWhen`.
   */
  parkUnless?: Partial<Record<ParkField, string[]>>
  deadline: { offsetDays: number; from?: DeadlineFrom; fallbackOffsetDays?: number; hard: boolean; note?: T }
  dependsOn: string[]
  appliesTo: AppliesTo
  links: Link[]
  lastVerified: string
  /** pages the facts were checked against when it was marked verified */
  sources?: string[]
  status: ContentStatus
}

export type EntitlementCategory = 'money' | 'discount' | 'learning' | 'help'

export interface Entitlement extends ContentDates {
  id: string
  category: EntitlementCategory
  title: T
  /** what it is worth, e.g. "€259 a month per child" */
  valueHint: T
  /** one line: who qualifies, by status */
  who: T
  /** legal basis, e.g. "§ 62 EStG" */
  law?: string
  conditions: T[]
  howTo: T
  appliesTo: AppliesTo
  links: Link[]
  lastVerified: string
  /** pages the facts were checked against when it was marked verified */
  sources?: string[]
  status: ContentStatus
}

/** Long-term steps beyond the first weeks (permanent residence, citizenship…). */
export interface Milestone extends ContentDates {
  id: string
  title: T
  when: T
  summary: T
  appliesTo: AppliesTo
  links: Link[]
  lastVerified: string
  /** pages the facts were checked against when it was marked verified */
  sources?: string[]
  status: ContentStatus
}

/** A German word the person will meet, with a plain explanation. */
export interface Term extends ContentDates {
  /** kebab-case, e.g. 'anmeldung' */
  id: string
  /** the German word as written, e.g. 'Anmeldung' */
  term: string
  /** how to say it, in letters, e.g. 'AHN-mel-doong' */
  say?: string
  /** one line */
  short: T
  /** 2–4 sentences */
  explain: T
  /** ids of other terms */
  seeAlso?: string[]
  /** ids of tasks where the term is needed */
  tasks?: string[]
  lastVerified: string
  sources: string[]
  status: ContentStatus
}

export type RegionalWordKind = 'greeting' | 'food' | 'transport' | 'everyday'

/** A word or phrase that is local to a city or a state. */
export interface RegionalWord extends ContentDates {
  id: string
  /** e.g. 'Moin', 'Schrippe' */
  word: string
  say?: string
  kind: RegionalWordKind
  /** city ids from places.de.json */
  cities?: string[]
  states?: StateCode[]
  /** e.g. "Ruhr area", when it is neither a city nor a state */
  region?: T
  meaning: T
  /** when and where to say it */
  use: T
  /** what would go wrong */
  avoid?: T
  example?: T
  lastVerified: string
  sources: string[]
  status: ContentStatus
}

export interface Scenario {
  meta: Record<string, unknown>
  tasks: Task[]
  entitlements: Entitlement[]
  milestones: Milestone[]
}

export interface Profile {
  purpose: Purpose
  /** derived: citizenship === 'eu' */
  eu: boolean
  citizenship?: Citizenship
  /** ISO date YYYY-MM-DD */
  arrival: string
  state: StateCode
  cityId?: string
  /** only asked of non-EU citizens */
  status?: ResidenceStatus
  /** option ids from questionnaire.json */
  household?: string
  /** option ids: moved_in | soon | searching */
  housing?: string
  /** ISO date of moving into the flat (device only) */
  moveIn?: string
  /** ISO date the visa or permit ends (device only) */
  visaEnd?: string
  /** yes | maybe | no */
  drives?: string
  /** work: signed | offer | looking (device only) */
  contract?: string
  /** work, Opportunity Card: done | in_progress | not_yet | not_needed | unsure (device only) */
  degree?: string
  /** study: prep | degree | phd | exchange (device only) */
  studyStage?: string
  /** study: yes | applied | no (device only) */
  admission?: string
  /** family: partner_de | partner_permit | parent | other (device only) */
  familyWho?: string
  /** children's age groups, any of: baby | kita | school (device only) */
  childAges?: string[]
  /** training: ausbildung | au_pair | volunteer | language_course (device only) */
  trainingKind?: string
}

export interface State {
  name: string
  code: StateCode
  localName: string
}

export interface City {
  id: string
  name: string
  state: StateCode
  aliases?: string[]
}
