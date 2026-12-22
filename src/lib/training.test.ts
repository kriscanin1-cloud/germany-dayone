// The training branch: one question decides which of the four kind cards a person sees.
import { describe, expect, it } from 'vitest'
import { scenario } from './content'
import { parseDate, planTasks } from './engine'
import { toProfile, visibleQuestions } from './questionnaire'
import type { Profile } from './types'

const today = parseDate('2026-12-22')
const base: Profile = { purpose: 'training', eu: false, citizenship: 'other', status: 'national_visa', arrival: '2026-12-20', state: 'DE-SN', cityId: 'leipzig' }
const KIND_CARDS = ['trainee-permit-rules', 'au-pair-rules', 'language-course-rules', 'volunteer-insurance']
const kindCards = (p: Profile, parked = false) =>
  planTasks(scenario.tasks, p, [], { today, showDrafts: true, parked })
    .map((x) => x.task.id)
    .filter((id) => KIND_CARDS.includes(id))

describe('training branch', () => {
  it('asks what the person will do only for purpose training', () => {
    expect(visibleQuestions({ purpose: 'training' }).map((q) => q.id)).toContain('training_kind')
    expect(visibleQuestions({ purpose: 'work' }).map((q) => q.id)).not.toContain('training_kind')
  })

  it('keeps the answer in the profile only on that branch', () => {
    const answers = { purpose: 'training', citizenship: 'other', arrival: '2026-12-20', place: { state: 'DE-SN' as const }, training_kind: 'au_pair' }
    expect(toProfile(answers).trainingKind).toBe('au_pair')
    expect(toProfile({ ...answers, purpose: 'work' }).trainingKind).toBeUndefined()
  })

  it('shows each person the card of their own kind and parks the others', () => {
    expect(kindCards({ ...base, trainingKind: 'ausbildung' })).toEqual(['trainee-permit-rules'])
    expect(kindCards({ ...base, trainingKind: 'au_pair' })).toEqual(['au-pair-rules'])
    expect(kindCards({ ...base, trainingKind: 'language_course' })).toEqual(['language-course-rules'])
    expect(kindCards({ ...base, trainingKind: 'volunteer' })).toEqual(['volunteer-insurance'])
    expect(kindCards({ ...base, trainingKind: 'au_pair' }, true).sort()).toEqual(['language-course-rules', 'trainee-permit-rules', 'volunteer-insurance'])
  })

  it('does not show the kind cards to people on other purposes', () => {
    expect(kindCards({ ...base, purpose: 'work', trainingKind: undefined })).toEqual([])
  })

  it('trainees and language students with an EU passport do not get the permit cards', () => {
    const eu: Profile = { ...base, eu: true, citizenship: 'eu', status: undefined }
    expect(kindCards({ ...eu, trainingKind: 'ausbildung' })).toEqual([])
    expect(kindCards({ ...eu, trainingKind: 'au_pair' })).toEqual(['au-pair-rules'])
  })
})
