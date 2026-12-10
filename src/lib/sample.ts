// The example everyone sees before onboarding (and on the Welcome "See an example" link):
// a student from outside the EU who arrived in Leipzig ten days ago.
import type { Profile } from './types'

function isoDaysAgo(n: number): string {
  const d = new Date()
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

export function sampleProfile(): Profile {
  return {
    purpose: 'study', eu: false, citizenship: 'other', status: 'national_visa',
    arrival: isoDaysAgo(10), state: 'DE-SN', cityId: 'leipzig', housing: 'moved_in', household: 'alone',
  } as Profile
}
