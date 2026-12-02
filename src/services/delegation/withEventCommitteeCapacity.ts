/* eslint-disable @typescript-eslint/no-explicit-any */

function relationshipId(value: unknown): string | number | undefined {
  if (value == null) return undefined

  if (typeof value === 'object' && 'id' in value) {
    return relationshipId((value as { id?: unknown }).id)
  }

  if (typeof value === 'string' || typeof value === 'number') return value

  return undefined
}

type CapacityArgs<T> = {
  payload: any
  eventId: string | number
  committeeId: string | number
  delegateId?: string | number
  run: (req?: { transactionID: string }) => Promise<T>
}

/**
 * Runs a delegate write while holding a PostgreSQL row lock on the event-
 * committee configuration. Every capacity check and its corresponding write
 * therefore share one Payload transaction. This prevents two concurrent
 * requests from both observing the same final vacancy and overbooking it.
 */
export async function withEventCommitteeCapacity<T>({
  payload,
  eventId,
  committeeId,
  delegateId,
  run,
}: CapacityArgs<T>): Promise<T> {
  const initialResult = await payload.find({
    collection: 'event-committees',
    where: {
      and: [
        { event: { equals: eventId } },
        { committee: { equals: committeeId } },
      ],
    },
    limit: 1,
    depth: 0,
  })

  const initialEventCommittee = initialResult.docs[0]
  if (!initialEventCommittee) {
    throw new Error('This committee is not configured for the selected event.')
  }
  if (initialEventCommittee.available === false) {
    throw new Error('This committee is not available for the selected event.')
  }

  const transactionID = await payload.db.beginTransaction()
  if (transactionID == null) {
    throw new Error('Could not safely verify committee capacity. Please try again.')
  }
  const req = { transactionID }

  try {
    // A no-op update obtains a PostgreSQL row-level write lock. Concurrent
    // requests for this event/committee wait here until the first transaction
    // commits, then perform their count against the newly committed delegates.
    const eventCommittee = await payload.update({
      collection: 'event-committees',
      id: initialEventCommittee.id,
      data: {},
      depth: 0,
      overrideAccess: true,
      req,
    })

    if (eventCommittee.available === false) {
      throw new Error('This committee is not available for the selected event.')
    }
    if (eventCommittee.capacity == null) {
      const result = await run(req)
      await payload.db.commitTransaction(transactionID)
      return result
    }

    const registrations = await payload.find({
      collection: 'registrations',
      where: { event: { equals: eventId } },
      limit: 0,
      depth: 0,
      req,
    })
    const registrationIds = registrations.docs.map((registration: any) => registration.id)

    if (registrationIds.length > 0) {
      const delegates = await payload.find({
        collection: 'delegates',
        where: {
          and: [
            { committee: { equals: committeeId } },
            { registration: { in: registrationIds } },
            { delegateState: { not_equals: 'cancelled' } },
          ],
        },
        limit: 0,
        depth: 0,
        req,
      })

      const currentDelegateId = relationshipId(delegateId)
      const assignedCount = delegates.docs.filter(
        (delegate: any) => String(delegate.id) !== String(currentDelegateId),
      ).length

      if (assignedCount >= eventCommittee.capacity) {
        throw new Error('This committee has reached its capacity for the selected event.')
      }
    }

    const result = await run(req)
    await payload.db.commitTransaction(transactionID)
    return result
  } catch (error) {
    await payload.db.rollbackTransaction(transactionID)
    throw error
  }
}
