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
      return NextResponse.json(
        { message: 'A valid registration and delegate rows are required.' },
        { status: 400 },
      )
    }
    if (rows.length < 1 || rows.length > 250) {
      return NextResponse.json(
        { message: 'Upload between 1 and 250 delegates at a time.' },
        { status: 400 },
      )
    }

    const registration = await getOwnedRegistration(payload, user, registrationId)
    if (!registration || registration.registrationType !== 'institution') {
      return NextResponse.json({ message: 'Institution registration not found.' }, { status: 404 })
    }
    if (!isAdminUser(user) && !user.roles?.includes('teacher')) {
      return NextResponse.json(
        { message: 'Only school accounts can bulk-add delegates.' },
        { status: 403 },
      )
    }

    const eventIdValue = relationId(registration.event)
    if (!eventIdValue)
      return NextResponse.json({ message: 'The registration has no event.' }, { status: 400 })
    const eventId = toDatabaseId(eventIdValue, 'Event')

    const [organsResult, eventCommitteesResult] = await Promise.all([
      payload.find({
        collection: 'organs',
        where: { active: { equals: true } },
        limit: 0,
        depth: 0,
      }),
      payload.find({
        collection: 'event-committees',
        where: { event: { equals: eventId }, available: { equals: true } },
        limit: 0,
        depth: 1,
      }),
    ])
    const organs = organsResult.docs
    const committees = eventCommitteesResult.docs
      .map((entry: any) => (typeof entry.committee === 'object' ? entry.committee : null))
      .filter(Boolean)

    const institutionIdValue = relationId(registration.institution) ?? relationId(user.institution)
    const institutionId =
      institutionIdValue == null ? undefined : toDatabaseId(institutionIdValue, 'Institution')
    const institutionRecord = institutionId
      ? await payload
          .findByID({
            collection: 'institutions',
            id: institutionId,
            depth: 0,
            overrideAccess: true,
          })
          .catch(() => null)
      : null
    const institutionName =
      institutionRecord?.name ??
      (typeof user.institution === 'object' ? user.institution?.name : user.institutionName)
    const existingResult = await payload.find({
      collection: 'delegates',
      where: { registration: { equals: registrationId } },
      limit: 0,
      depth: 0,
      overrideAccess: true,
    })
    const existingEmails = new Set<string>()
    const existingPhones = new Set<string>()
    const existingIdentities = new Set<string>()
    for (const delegate of existingResult.docs as any[]) {
      const existingEmail = text(delegate.email).toLowerCase()
      const existingPhone = text(delegate.phone).replace(/\D/g, '')
      if (existingEmail) existingEmails.add(existingEmail)
      if (existingPhone) existingPhones.add(existingPhone)
      if (existingPhone && text(delegate.fullName))
        existingIdentities.add(`${text(delegate.fullName).toLocaleLowerCase()}|${existingPhone}`)
    }

    const batchId = await getBatchId(payload, registrationId)
    const seenEmails = new Set<string>()
    const seenPhones = new Set<string>()
    const seenIdentities = new Set<string>()
    const results: Array<{
      row: number
      status: 'created' | 'duplicate' | 'error'
      message: string
      id?: string | number
      issues?: string[]
    }> = []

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
        if (!isDelegateGender(gender))
          throw new Error('Gender must be Male, Female, or Not specified.')

        // Email is the hard duplicate key. Phone matches are surfaced as a warning
        // because institutions and families may legitimately share phone numbers.
        const phoneDigits = phone.replace(/\D/g, '')
        const identityKey = phoneDigits ? `${fullName.toLocaleLowerCase()}|${phoneDigits}` : ''
        if (
          (email && (existingEmails.has(email) || seenEmails.has(email))) ||
          (identityKey && (existingIdentities.has(identityKey) || seenIdentities.has(identityKey)))
        ) {
          results.push({
            row: index + 2,
            status: 'duplicate',
            message:
              'This delegate matches an existing record or an earlier row in this CSV by email or by name and phone number.',
          })
          continue
        }
        if (email) seenEmails.add(email)
        if (identityKey) seenIdentities.add(identityKey)

        const organ = organs.find((item: any) => item.name.trim().toLocaleLowerCase() === organName)
        const committee = committees.find(
          (item: any) => item.name.trim().toLocaleLowerCase() === committeeName,
        )
        const issues: string[] = []
        if (organName && !organ)
          issues.push(`Organ "${text(row.organ)}" was not found or is inactive.`)
        if (committeeName && !committee)
          issues.push(`Committee "${text(row.committee)}" is not available for this event.`)
        if (!committeeName && committees.length > 0) issues.push('No committee was selected.')

        const organId = relationId(organ?.id)
        const committeeOrganId = relationId(committee?.organ)
        let resolvedCommittee = committee
        let resolvedOrganValue = organId ?? committeeOrganId
        if (committee && organId && String(organId) !== String(committeeOrganId)) {
          issues.push('The selected committee does not belong to the selected organ.')
          resolvedCommittee = null
          resolvedOrganValue = organId
        }
        const resolvedOrganId = resolvedOrganValue == null ? undefined : Number(resolvedOrganValue)
        if (resolvedOrganId !== undefined && !Number.isInteger(resolvedOrganId)) {
          issues.push('The selected organ is invalid.')
        }
        if (!resolvedCommittee && !resolvedOrganId && (organName || committeeName)) {
          issues.push('Choose a valid organ and committee.')
        }

        if (phoneDigits && (existingPhones.has(phoneDigits) || seenPhones.has(phoneDigits))) {
          issues.push('This phone number is also used by another delegate. Please verify it.')
        }
        if (phoneDigits) seenPhones.add(phoneDigits)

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
          committee: resolvedCommittee?.id,
          importNeedsReview: issues.length > 0,
          importIssues: issues.join('\n'),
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

        const created = resolvedCommittee
          ? await withEventCommitteeCapacity({
              payload,
              eventId,
              committeeId: resolvedCommittee.id,
              run: createDelegate,
            })
          : await createDelegate()
        results.push({
          row: index + 2,
          status: 'created',
          message: issues.length ? 'Delegate added; placement needs review.' : 'Delegate added.',
          id: created.id,
          ...(issues.length ? { issues } : {}),
        })
      } catch (error) {
        results.push({
          row: index + 2,
          status: 'error',
          message: error instanceof Error ? error.message : 'Could not add this delegate.',
        })
      }
    }

    return NextResponse.json(
      {
        created: results.filter((item) => item.status === 'created').length,
        flagged: results.filter((item) => item.status === 'created' && item.issues?.length).length,
        duplicates: results.filter((item) => item.status === 'duplicate').length,
        failed: results.filter((item) => item.status === 'error').length,
        results,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error('Bulk delegate import failed:', error)
    return NextResponse.json({ message: 'Failed to import delegates.' }, { status: 500 })
  }
}
