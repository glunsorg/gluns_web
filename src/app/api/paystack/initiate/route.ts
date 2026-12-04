/* eslint-disable @typescript-eslint/no-explicit-any */
import { NextResponse } from 'next/server'
import { getPayload } from 'payload'
import config from '@payload-config'
import crypto from 'crypto'

function relationshipId(value: unknown): number | undefined {
  if (value == null) return undefined
  const raw = typeof value === 'object' ? (value as { id?: unknown }).id : value
  const id = Number(raw)
  return Number.isSafeInteger(id) && id > 0 ? id : undefined
}

export async function POST(req: Request) {
  const payload = await getPayload({ config })
  const { user } = await payload.auth({ headers: req.headers })

  if (!user || user.collection !== 'users') {
    return NextResponse.json({ message: 'Unauthorized' }, { status: 401 })
  }
  if (!user.email) {
    return NextResponse.json({ message: 'User email missing' }, { status: 400 })
  }

  let body: { registrationId?: number | string }
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ message: 'Invalid JSON body' }, { status: 400 })
  }

  const registrationId = Number(body.registrationId)
  if (!Number.isInteger(registrationId) || registrationId <= 0) {
    return NextResponse.json({ message: 'Invalid registration ID' }, { status: 400 })
  }
  if (!process.env.PAYSTACK_SECRET_KEY) {
    return NextResponse.json({ message: 'Paystack key missing' }, { status: 500 })
  }

  let createdInvoiceId: number | string | undefined
  let createdPaymentId: number | string | undefined

  try {
    const registration = await payload.findByID({
      collection: 'registrations',
      id: registrationId,
      depth: 1,
    })
    if (!registration) {
      return NextResponse.json({ message: 'Registration not found' }, { status: 404 })
    }

    const registeredBy = relationshipId(registration.registeredBy)
    if (String(registeredBy) !== String(user.id)) {
      return NextResponse.json({ message: 'Forbidden' }, { status: 403 })
    }

    const delegatesResult = await payload.find({
      collection: 'delegates',
      where: {
        and: [
          { registration: { equals: registration.id } },
          { delegateState: { equals: 'pending' } },
        ],
      },
      limit: 0,
      depth: 0,
      overrideAccess: true,
    })

    const pendingDelegates = delegatesResult.docs as Array<Record<string, any>>
    if (pendingDelegates.length === 0) {
      return NextResponse.json(
        { message: 'There are no unpaid delegates on this registration.' },
        { status: 400 },
      )
    }

    // Payment must never proceed while imported delegate data is awaiting review.
    const placementRequired = registration.registrationType === 'institution'
    const eventIdForPlacement = relationshipId(registration.event)
    const availableCommitteeIds = new Set<number>()
    if (placementRequired && eventIdForPlacement) {
      const eventCommitteeRows = await payload.find({
        collection: 'event-committees',
        where: {
          and: [{ event: { equals: eventIdForPlacement } }, { available: { equals: true } }],
        },
        limit: 0,
        depth: 0,
        overrideAccess: true,
      })
      for (const row of eventCommitteeRows.docs as Array<Record<string, any>>) {
        const committeeId = relationshipId(row.committee)
        if (committeeId) availableCommitteeIds.add(committeeId)
      }
    }
    const blockedDelegates: Array<{ id: number | string; fullName: string; issues: string[] }> = []

    for (const delegate of pendingDelegates) {
      const issues: string[] = []
      if (!String(delegate.fullName ?? '').trim()) issues.push('Full name is required.')
      if (!String(delegate.gradeLevel ?? '').trim()) issues.push('Grade level is required.')
      if (!String(delegate.gender ?? '').trim()) issues.push('Gender is required.')
      if (delegate.importNeedsReview) {
        const savedIssues = String(delegate.importIssues ?? '').trim()
        issues.push(savedIssues || 'Delegate information needs review.')
      }

      if (placementRequired) {
        const organId = relationshipId(delegate.organ)
        const committeeId = relationshipId(delegate.committee)
        if (!organId) issues.push('An organ must be selected.')
        if (!committeeId) issues.push('A committee must be selected.')

        if (organId) {
          const organ = await payload
            .findByID({
              collection: 'organs',
              id: organId,
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => null)
          if (!organ || organ.active === false) issues.push('The selected organ is unavailable.')
        }
        if (committeeId) {
          const committee = await payload
            .findByID({
              collection: 'committees',
              id: committeeId,
              depth: 0,
              overrideAccess: true,
            })
            .catch(() => null)
          if (!committee) {
            issues.push('The selected committee no longer exists.')
          } else if (String(relationshipId(committee.organ)) !== String(organId)) {
            issues.push('The selected committee does not belong to the selected organ.')
          } else if (!availableCommitteeIds.has(committeeId)) {
            issues.push('The selected committee is not available for this event.')
          }
        }
      }

      if (issues.length) {
        blockedDelegates.push({
          id: delegate.id,
          fullName: String(delegate.fullName ?? 'Unnamed delegate'),
          issues: [...new Set(issues)],
        })
      }
    }

    if (blockedDelegates.length) {
      return NextResponse.json(
        {
          code: 'DELEGATES_NOT_PAYMENT_READY',
          message:
            'Payment cannot start because some delegates need corrections. Fix the listed records and try again.',
          blockedCount: blockedDelegates.length,
          blockedDelegates,
        },
        { status: 409 },
      )
    }

    const batchIds = Array.from(
      new Set(
        pendingDelegates
          .map((delegate) => relationshipId(delegate.batch))
          .filter((id): id is number => id != null),
      ),
    )
    const invoiceBatchId = batchIds.length === 1 ? batchIds[0] : undefined

    const event =
      typeof registration.event === 'object'
        ? registration.event
        : await payload.findByID({ collection: 'events', id: registration.event, depth: 0 })
    if (!event) {
      return NextResponse.json({ message: 'Event not found' }, { status: 404 })
    }

    const pricePerDelegate = Number(event.cost)
    if (!Number.isFinite(pricePerDelegate) || pricePerDelegate <= 0) {
      return NextResponse.json({ message: 'Event has an invalid price' }, { status: 400 })
    }

    const currency = event.currency || 'KES'
    const subtotal = pricePerDelegate * pendingDelegates.length
    const discount = 0
    const tax = 0
    const total = subtotal - discount + tax
    if (!Number.isFinite(total) || total <= 0) {
      return NextResponse.json({ message: 'Invalid invoice total' }, { status: 400 })
    }

    const invoiceNumber = `GLUNSINV-${crypto.randomUUID()}`
    const invoice = await payload.create({
      collection: 'invoices',
      data: {
        invoiceNumber,
        registration: registration.id,
        batch: invoiceBatchId,
        invoiceState: 'issued',
        issueDate: new Date().toISOString(),
        currency,
        subtotal,
        discount,
        tax,
        total,
        amountPaid: 0,
        balanceDue: total,
      },
      overrideAccess: true,
    })
    createdInvoiceId = invoice.id

    const paymentNumber = `GLUNSPAY-${crypto.randomUUID()}`
    const transactionReference = `REG-${registration.id}-${crypto.randomUUID()}`
    const payment = await payload.create({
      collection: 'payments',
      data: {
        paymentNumber,
        registration: registration.id,
        invoice: invoice.id,
        amount: total,
        currency,
        transactionReference,
        paymentState: 'pending',
        initiatedAt: new Date().toISOString(),
      },
      overrideAccess: true,
    })
    createdPaymentId = payment.id

    const response = await fetch('https://api.paystack.co/transaction/initialize', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.PAYSTACK_SECRET_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        email: user.email,
        amount: Math.round(total * 100),
        currency,
        reference: transactionReference,
        callback_url: `${process.env.PAYLOAD_URL}/api/paystack/verify`,
        metadata: {
          paymentId: payment.id,
          invoiceId: invoice.id,
          registrationId: registration.id,
        },
      }),
    })

    const data = await response.json().catch(() => null)
    if (!response.ok || !data?.status || !data?.data?.authorization_url) {
      const failure = data ?? { message: 'Paystack returned an unreadable response.' }
      await Promise.all([
        payload.update({
          collection: 'payments',
          id: payment.id,
          data: { paymentState: 'failed', providerResponse: failure },
          overrideAccess: true,
        }),
        payload.update({
          collection: 'invoices',
          id: invoice.id,
          data: { invoiceState: 'void' },
          overrideAccess: true,
        }),
      ])
      return NextResponse.json(
        {
          message:
            failure.message ||
            'Paystack initialization failed. No payment is pending; please try again.',
        },
        { status: 502 },
      )
    }

    await payload.update({
      collection: 'payments',
      id: payment.id,
      data: { providerResponse: data.data },
      overrideAccess: true,
    })

    return NextResponse.json({
      authorization_url: data.data.authorization_url,
      access_code: data.data.access_code,
      reference: transactionReference,
      paymentId: payment.id,
      invoiceId: invoice.id,
      amount: total,
      currency,
    })
  } catch (error) {
    console.error('Paystack initialization error:', error)

    // Network/provider exceptions must not leave an invoice issued or payment pending.
    const cleanup: Promise<unknown>[] = []
    if (createdPaymentId != null) {
      cleanup.push(
        payload
          .update({
            collection: 'payments',
            id: createdPaymentId,
            data: {
              paymentState: 'failed',
              providerResponse: { message: 'Paystack initialization did not complete.' },
            },
            overrideAccess: true,
          })
          .catch((cleanupError) => console.error('Could not mark payment failed:', cleanupError)),
      )
    }
    if (createdInvoiceId != null) {
      cleanup.push(
        payload
          .update({
            collection: 'invoices',
            id: createdInvoiceId,
            data: { invoiceState: 'void' },
            overrideAccess: true,
          })
          .catch((cleanupError) => console.error('Could not void invoice:', cleanupError)),
      )
    }
    await Promise.all(cleanup)
    return NextResponse.json(
      { message: 'Payment initialization failed. No payment is pending; please try again.' },
      { status: 502 },
    )
  }
}
