import { describe, expect, it } from 'vitest'
import { getEventRegistrationLabel, getEventRegistrationState } from '@/lib/eventRegistration'
import { isLocalRegistrationEvent } from '@/lib/registrationEvents'

describe('event registration availability', () => {
  const now = new Date('2026-12-01T10:00:00.000Z')
  const baseEvent = {
    registrationState: 'open',
    registrationOpen: '2026-12-01T09:00:00.000Z',
    registrationClose: '2026-12-01T11:00:00.000Z',
    allowIndividualRegistration: true,
    allowInstitutionRegistration: true,
  }

  it('marks an event open inside its registration window', () => {
    expect(getEventRegistrationState(baseEvent, now)).toBe('open')
  })

  it('marks an event not yet open before its opening time', () => {
    expect(getEventRegistrationState({ ...baseEvent, registrationOpen: '2026-12-01T11:00:00.000Z' }, now)).toBe('not_open')
  })

  it('marks an event closed after its closing time or when manually closed', () => {
    expect(getEventRegistrationState({ ...baseEvent, registrationClose: '2026-12-01T09:00:00.000Z' }, now)).toBe('closed')
    expect(getEventRegistrationState({ ...baseEvent, registrationState: 'closed' }, now)).toBe('closed')
  })

  it('does not advertise registration when dates are invalid or both registration types are disabled', () => {
    expect(getEventRegistrationState({ ...baseEvent, registrationOpen: undefined }, now)).toBe('unavailable')
    expect(getEventRegistrationState({ ...baseEvent, allowIndividualRegistration: false, allowInstitutionRegistration: false }, now)).toBe('unavailable')
  })

  it('provides a clear public label', () => {
    expect(getEventRegistrationLabel('not_open')).toBe('Registration not yet open')
  })
})


describe('local delegation portal event discovery', () => {
  const now = new Date('2026-12-01T10:00:00.000Z')
  const baseEvent = {
    registrationState: 'open',
    registrationOpen: '2026-12-01T09:00:00.000Z',
    registrationClose: '2026-12-01T11:00:00.000Z',
    allowIndividualRegistration: true,
    allowInstitutionRegistration: true,
  }

  it('includes open local events', () => {
    expect(isLocalRegistrationEvent({ ...baseEvent, eventType: 'local' }, now)).toBe(true)
  })

  it('excludes international events even when their registration is open', () => {
    expect(isLocalRegistrationEvent({ ...baseEvent, eventType: 'international' }, now)).toBe(false)
  })

  it('excludes local events outside their registration window', () => {
    expect(isLocalRegistrationEvent({
      ...baseEvent,
      eventType: 'local',
      registrationClose: '2026-12-01T09:00:00.000Z',
    }, now)).toBe(false)
  })
})
