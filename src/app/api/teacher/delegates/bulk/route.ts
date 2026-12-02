/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import { getOwnedRegistration, getRouteUser, isAdminUser, relationId } from '@/lib/routeAuth'
import { withEventCommitteeCapacity } from '@/services/delegation/withEventCommitteeCapacity'
import type { Delegate } from '@/payload-types'

const text = (value: unknown) => (typeof value === 'string' ? value.trim() : '')

function toDatabaseId(value: unknown, field: string): number {
  const id = Number(value)
  if (!Number.isSafeInteger(id) || id <= 0) {
    throw new Error(`${field} ID is invalid.`)
  }
  return id
}

function isDelegateGender(value: string): value is Delegate['gender'] {
  return value === 'male' || value === 'female' || value === 'not-specified'
}

async function getBatchId(payload: any, registrationId: number): Promise<number> {
  const latest = await payload.find({
    collection: 'registration-batches',
    where: { registration: { equals: registrationId } },
    sort: '-sequence',
    limit: 1,
    depth: 0,
    overrideAccess: true,
  })
  const batch = latest.docs[0]
  if (batch?.id && batch.batchState !== 'paid') {
    return toDatabaseId(batch.id, 'Registration batch')
  }
  const sequence = Number(batch?.sequence ?? 0) + 1
  const created = await payload.create({
    collection: 'registration-batches',
    data: {
      registration: registrationId,
      sequence,
      batchState: 'draft',
      batchNumber: `BATCH-${registrationId}-${sequence}-${Date.now()}`,
    },
    depth: 0,
    overrideAccess: true,
  })
  return toDatabaseId(created.id, 'Registration batch')
}

export async function POST(request: Request) {
  const payload = await getPayload({ config })
  const user = await getRouteUser(payload, request)
  if (!user) return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })

  try {
    const body = await request.json()
    const registrationId = Number(body?.registrationId)
    const rows = body?.rows

    if (!Number.isInteger(registrationId) || registrationId <= 0 || !Array.isArray(rows)) {
      return NextResponse.json({ message: 'A valid registration and delegate rows are required.' }, { status: 400 })
    }
    if (rows.length < 1 || rows.length > 250) {
      return NextResponse.json({ message: 'Upload between 1 and 250 delegates at a time.' }, { status: 400 })
    }

    const registration = await getOwnedRegistration(payload, user, registrationId)
    if (!registration || registration.registrationType !== 'institution') {
      return NextResponse.json({ message: 'Institution registration not found.' }, { status: 404 })
    }
    if (!isAdminUser(user) && !user.roles?.includes('teacher')) {
      return NextResponse.json({ message: 'Only school accounts can bulk-add delegates.' }, { status: 403 })
    }

    const eventIdValue = relationId(registration.event)
    if (!eventIdValue) return NextResponse.json({ message: 'The registration has no event.' }, { status: 400 })
    const eventId = toDatabaseId(eventIdValue, 'Event')

    const [organsResult, eventCommitteesResult] = await Promise.all([
      payload.find({ collection: 'organs', where: { active: { equals: true } }, limit: 0, depth: 0 }),
      payload.find({ collection: 'event-committees', where: { event: { equals: eventId }, available: { equals: true } }, limit: 0, depth: 1 }),
    ])
    const organs = organsResult.docs
    const committees = eventCommitteesResult.docs
      .map((entry: any) => typeof entry.committee === 'object' ? entry.committee : null)
      .filter(Boolean)

    const institutionIdValue = relationId(registration.institution) ?? relationId(user.institution)
    const institutionId = institutionIdValue == null
      ? undefined
      : toDatabaseId(institutionIdValue, 'Institution')
    const institutionRecord = institutionId
      ? await payload.findByID({ collection: 'institutions', id: institutionId, depth: 0, overrideAccess: true }).catch(() => null)
      : null
    const institutionName = institutionRecord?.name ?? (typeof user.institution === 'object' ? user.institution?.name : user.institutionName)
    const batchId = await getBatchId(payload, registrationId)
    const results: Array<{ row: number; status: 'created' | 'error'; message: string; id?: string | number }> = []

    for (let index = 0; index < rows.length; index += 1) {
      const row = rows[index] ?? {}
      const fullName = text(row.fullName)
      const email = text(row.email).toLowerCase()
      const gender = text(row.gender).toLowerCase() || 'not-specified'
      const gradeLevel = text(row.gradeLevel)
      const phone = text(row.phone ?? row.phoneNumber)
      const organName = text(row.organ).toLocaleLowerCase()
      const committeeName = text(row.committee).toLocaleLowerCase()

      try {
        if (!fullName || !gradeLevel) throw new Error('Full name and grade level are required.')
        if (email && !/^\S+@\S+\.\S+$/.test(email)) throw new Error('Email address is invalid.')
        if (!isDelegateGender(gender)) throw new Error('Gender must be Male, Female, or Not specified.')

        const organ = organs.find((item: any) => item.name.trim().toLocaleLowerCase() === organName)
        const committee = committees.find((item: any) => item.name.trim().toLocaleLowerCase() === committeeName)
        if (organName && !organ) throw new Error(`Organ "${text(row.organ)}" was not found or is inactive.`)
        if (committeeName && !committee) throw new Error(`Committee "${text(row.committee)}" is not available for this event.`)

        const organId = relationId(organ?.id)
        const committeeOrganId = relationId(committee?.organ)
        if (committee && organId && String(organId) !== String(committeeOrganId)) {
          throw new Error('The selected committee does not belong to the selected organ.')
        }
        const resolvedOrganValue = organId ?? committeeOrganId
        const resolvedOrganId = resolvedOrganValue == null ? undefined : Number(resolvedOrganValue)
        if (resolvedOrganId !== undefined && !Number.isInteger(resolvedOrganId)) {
          throw new Error('The selected organ is invalid.')
        }
        const delegateData = {
          fullName,
          email: email || undefined,
          phone: phone || undefined,
          gender,
          gradeLevel,
          registration: registrationId,
          batch: batchId,
          institution: institutionId,
          institutionName: institutionName || undefined,
          organ: resolvedOrganId,
          committee: committee?.id,
          delegateState: 'pending' as const,
        }
        const createDelegate = (req?: { transactionID: string }) =>
          payload.create({
            collection: 'delegates',
            depth: 0,
            overrideAccess: true,
            data: delegateData,
            ...(req ? { req } : {}),
          })

        const created = committee
          ? await withEventCommitteeCapacity({
              payload,
              eventId,
              committeeId: committee.id,
              run: createDelegate,
            })
          : await createDelegate()
        results.push({ row: index + 2, status: 'created', message: 'Delegate added.', id: created.id })
      } catch (error) {
        results.push({ row: index + 2, status: 'error', message: error instanceof Error ? error.message : 'Could not add this delegate.' })
      }
    }

    return NextResponse.json({
      created: results.filter((item) => item.status === 'created').length,
      failed: results.filter((item) => item.status === 'error').length,
      results,
    }, { status: 200 })
  } catch (error) {
    console.error('Bulk delegate import failed:', error)
    return NextResponse.json({ message: 'Failed to import delegates.' }, { status: 500 })
  }
}
