import { NextResponse } from 'next/server'
import { getPayload, Payload } from 'payload'
import config from '@payload-config'
import { isLocalRegistrationEvent } from '@/lib/registrationEvents'

// This endpoint feeds the delegation portal and must only expose local events.
export async function GET() {
  const payload: Payload = await getPayload({ config })

  try {
    const events = await payload.find({
      collection: 'events',
      where: {
        and: [{ eventType: { equals: 'local' } }, { registrationState: { equals: 'open' } }],
      },
      sort: 'startDate',
      limit: 0,
      depth: 0,
    })

    const now = new Date()
    // Keep the local-event guard here as well as in the database query so an
    // unexpected query change cannot expose international events in the portal.
    const availableEvents = events.docs.filter(
      (event: Parameters<typeof isLocalRegistrationEvent>[0]) =>
        isLocalRegistrationEvent(event, now),
    )

    return NextResponse.json({ events: availableEvents })
  } catch (error) {
    console.error('Error fetching registration events:', error)
    return NextResponse.json({ message: 'Failed to fetch events' }, { status: 500 })
  }
}
