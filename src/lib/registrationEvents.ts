import { getEventRegistrationState } from '@/lib/eventRegistration'

type RegistrationEvent = {
  eventType?: string | null
  registrationState?: string | null
  registrationOpen?: string | Date | null
  registrationClose?: string | Date | null
  allowIndividualRegistration?: boolean | null
  allowInstitutionRegistration?: boolean | null
}

/**
 * The delegation portal is intentionally limited to local conferences.
 * International events remain available elsewhere on the public events site.
 */
export function isLocalRegistrationEvent(event: RegistrationEvent, now = new Date()) {
  return event.eventType === 'local' && getEventRegistrationState(event, now) === 'open'
}
