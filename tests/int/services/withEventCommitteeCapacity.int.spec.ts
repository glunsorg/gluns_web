import { describe, expect, it, vi } from 'vitest'
import { withEventCommitteeCapacity } from '@/services/delegation/withEventCommitteeCapacity'

function createPayload({ delegates = [] as Array<{ id: number }> } = {}) {
  const calls: string[] = []
  const payload = {
    db: {
      beginTransaction: vi.fn(async () => 'tx-1'),
      commitTransaction: vi.fn(async () => { calls.push('commit') }),
      rollbackTransaction: vi.fn(async () => { calls.push('rollback') }),
    },
    find: vi.fn(async (args: any) => {
      calls.push(`find:${args.collection}`)
      if (args.collection === 'event-committees') {
        return { docs: [{ id: 7, capacity: 1, available: true }] }
      }
      if (args.collection === 'registrations') return { docs: [{ id: 10 }] }
      if (args.collection === 'delegates') return { docs: delegates }
      return { docs: [] }
    }),
    update: vi.fn(async (args: any) => {
      calls.push('lock-event-committee')
      expect(args.req).toEqual({ transactionID: 'tx-1' })
      return { id: 7, capacity: 1, available: true }
    }),
  }
  return { payload, calls }
}

describe('withEventCommitteeCapacity', () => {
  it('locks the event committee before counting and writes in the same transaction', async () => {
    const { payload, calls } = createPayload()
    const run = vi.fn(async (req?: { transactionID: string }) => {
      calls.push('create-delegate')
      expect(req).toEqual({ transactionID: 'tx-1' })
      return { id: 99 }
    })

    await expect(withEventCommitteeCapacity({
      payload,
      eventId: 3,
      committeeId: 4,
      run,
    })).resolves.toEqual({ id: 99 })

    expect(calls).toEqual([
      'find:event-committees',
      'lock-event-committee',
      'find:registrations',
      'find:delegates',
      'create-delegate',
      'commit',
    ])
    expect(payload.db.commitTransaction).toHaveBeenCalledWith('tx-1')
  })

  it('rejects a full committee and rolls back without creating a delegate', async () => {
    const { payload } = createPayload({ delegates: [{ id: 20 }] })
    const run = vi.fn()

    await expect(withEventCommitteeCapacity({
      payload,
      eventId: 3,
      committeeId: 4,
      run,
    })).rejects.toThrow('This committee has reached its capacity')

    expect(run).not.toHaveBeenCalled()
    expect(payload.db.rollbackTransaction).toHaveBeenCalledWith('tx-1')
    expect(payload.db.commitTransaction).not.toHaveBeenCalled()
  })
})
