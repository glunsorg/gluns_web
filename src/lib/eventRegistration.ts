export type EventRegistrationState = 'not_open' | 'open' | 'closed' | 'unavailable'

export type EventRegistrationWindow = {
  registrationState?: string | null
  registrationOpen?: string | Date | null
  registrationClose?: string | Date | null
  allowIndividualRegistration?: boolean | null
  allowInstitutionRegistration?: boolean | null
}

/** A single source of truth for the public CTA and event discovery endpoint. */
export function getEventRegistrationState(
  event: EventRegistrationWindow,
  now: Date = new Date(),
): EventRegistrationState {
  if (event.registrationState === 'closed') return 'closed'
  if (event.registrationState !== 'open') return 'unavailable'

  const toTimestamp = (value: string | Date | null | undefined) =>
    value instanceof Date ? value.getTime() : typeof value === 'string' ? Date.parse(value) : NaN
  const opensAt = toTimestamp(event.registrationOpen)
  const closesAt = toTimestamp(event.registrationClose)
  const current = now.getTime()

  if (!Number.isFinite(opensAt) || !Number.isFinite(closesAt) || closesAt < opensAt) {
    return 'unavailable'
  }
  if (current < opensAt) return 'not_open'
  if (current > closesAt) return 'closed'
  if (event.allowIndividualRegistration === false && event.allowInstitutionRegistration === false) {
    return 'unavailable'
  }
  return 'open'
}

export function getEventRegistrationLabel(state: EventRegistrationState): string {
  switch (state) {
    case 'not_open': return 'Registration not yet open'
    case 'closed': return 'Registration closed'
    case 'unavailable': return 'Registration unavailable'
    default: return 'Registration open'
  }
}
