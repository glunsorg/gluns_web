export const dynamic = 'force-dynamic'

import React from 'react'
import config from '@/payload.config'
import { getPayload } from 'payload'
import { notFound } from 'next/navigation'
import { RichText } from '@payloadcms/richtext-lexical/react'
import { Calendar, MapPin, ArrowLeft } from 'lucide-react'
import { FaMoneyBillTransfer } from 'react-icons/fa6'
import Link from 'next/link'
import type { Metadata } from 'next'
import { getEventRegistrationState, getEventRegistrationLabel } from '@/lib/eventRegistration'

/* ───────────────────────── Helpers ───────────────────────── */

const CURRENCY_SYMBOLS: Record<string, string> = {
  USD: '$',
  KES: 'KSh ',
  EUR: '€',
}

function formatPrice(cost: number, currency?: string | null) {
  const symbol = (currency && CURRENCY_SYMBOLS[currency]) ?? ''
  return `${symbol}${cost.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ',')}`
}

/** "March 12 – 14, 2026" · "March 30 – April 2, 2026" · "March 12, 2026" */
function formatDateRange(startISO: string, endISO?: string | null) {
  const start = new Date(startISO)
  const full: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }

  if (!endISO) return start.toLocaleDateString('en-US', full)

  const end = new Date(endISO)
  if (start.toDateString() === end.toDateString()) {
    return start.toLocaleDateString('en-US', full)
  }

  const sameYear = start.getFullYear() === end.getFullYear()
  const sameMonth = sameYear && start.getMonth() === end.getMonth()

  if (sameMonth) {
    const month = start.toLocaleDateString('en-US', { month: 'long' })
    return `${month} ${start.getDate()} – ${end.getDate()}, ${end.getFullYear()}`
  }
  if (sameYear) {
    const short: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric' }
    return `${start.toLocaleDateString('en-US', short)} – ${end.toLocaleDateString('en-US', short)}, ${end.getFullYear()}`
  }
  return `${start.toLocaleDateString('en-US', full)} – ${end.toLocaleDateString('en-US', full)}`
}

function InfoItem({
  icon,
  iconBg,
  label,
  children,
}: {
  icon: React.ReactNode
  iconBg: string
  label: string
  children: React.ReactNode
}) {
  return (
    <div className="flex items-center gap-4 border-2 border-[#104179]/20 p-4 transition-all duration-300 hover:border-[#85c226]">
      <div
        className={`flex h-12 w-12 shrink-0 items-center justify-center text-[#104179] md:h-14 md:w-14`}
      >
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-gray-600">{label}</p>
        <p className="break-words text-base font-bold leading-snug text-[#104179] md:text-lg">
          {children}
        </p>
      </div>
    </div>
  )
}

/* ───────────────────────── Metadata ───────────────────────── */

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params

  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const { docs } = await payload.find({
    collection: 'events',
    where: {
      slug: { equals: slug },
    },
    depth: 2,
  })

  const event = docs[0]

  if (!event) {
    return {
      title: 'Event Not Found | GLUNS',
      description:
        'This GLUNS event could not be found. Explore our upcoming Model United Nations conferences and global youth leadership events.',
    }
  }

  const title = `${event.title} | GLUNS Model United Nations`
  const description =
    event.subtitle ||
    `Join ${event.title}, a GLUNS Model United Nations event bringing together students for diplomacy, debate, and leadership in Kenya, Africa, and internationally.`

  const url = `${process.env.NEXT_PUBLIC_PAYLOAD_URL}/events/${slug}`

  return {
    title,
    description,
    metadataBase: new URL(
      process.env.NEXT_PUBLIC_PAYLOAD_URL || process.env.PAYLOAD_URL || 'http://localhost:3000',
    ),

    openGraph: {
      title,
      description,
      url,
      siteName: 'GLUNS',

      type: 'article',
      locale: 'en_KE',
    },

    alternates: {
      canonical: url,
    },

    keywords: [
      // Brand
      'GLUNS',
      'Global Leaders United Nations Symposium',

      // Core
      'Model United Nations',
      'Model UN',
      'MUN',

      // Event-specific
      'Model United Nations conference',
      'MUN conference',
      'Student diplomacy conference',

      // Geography
      'Model United Nations Kenya',
      'MUN Kenya',
      'Model United Nations Africa',
      'MUN Africa',
      'International Model United Nations',

      // Audience
      'High school MUN',
      'Youth leadership conference',
      'Global youth diplomacy',
    ],
  }
}

/* ───────────────────────── Page ───────────────────────── */

export default async function EventPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const payloadConfig = await config
  const payload = await getPayload({ config: payloadConfig })

  const { docs } = await payload.find({
    collection: 'events',
    where: {
      slug: {
        equals: slug,
      },
    },
    depth: 2,
  })

  const event = docs[0]

  // Check before using `event` so the registration helpers never receive undefined
  if (!event) {
    notFound()
  }

  const registrationState = getEventRegistrationState(event)
  const registrationLabel = getEventRegistrationLabel(registrationState)

  return (
    <div className="relative z-10 min-h-screen bg-[#0d0d0d] px-4 pb-12 sm:px-6 md:px-8 lg:pb-20 2xl:px-16">
      {/* ── Hero ── */}
      <header className="relative mx-auto flex w-full max-w-6xl items-center pb-28 pt-28 md:pt-8 md:pb-8 lg:min-h-[520px] lg:justify-center">
        <div className="w-full max-w-4xl space-y-5 text-left md:space-y-6 lg:text-center">
          <div>
            <h1 className="mb-4 break-words text-3xl font-bold uppercase leading-tight text-white sm:text-5xl md:text-6xl lg:text-7xl">
              {event.title}
            </h1>
            <div className="h-1.5 w-3/4 bg-[#85c226] md:h-2 lg:mx-auto" />
          </div>

          {event.subtitle && (
            <p className="max-w-3xl text-lg font-medium leading-relaxed text-white/90 sm:text-xl md:text-2xl lg:mx-auto">
              {event.subtitle}
            </p>
          )}
        </div>
      </header>

      {/* ── Event details card ── */}
      <section
        aria-label="Event details"
        className="relative z-10 mx-auto -mt-16 mb-10 max-w-6xl md:-mt-20 md:mb-12"
      >
        <div className="border-t-8 border-[#85c226] bg-white p-4 shadow-2xl sm:p-6 md:p-8">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-[repeat(auto-fit,minmax(16rem,1fr))] md:gap-6">
            {event.startDate && (
              <InfoItem
                icon={<Calendar className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />}
                iconBg="bg-[#85c226]"
                label="Date"
              >
                {formatDateRange(event.startDate, event.endDate)}
              </InfoItem>
            )}

            {event.venue && (
              <InfoItem
                icon={<MapPin className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />}
                iconBg="bg-[#104179]"
                label="Location"
              >
                {event.venue}
              </InfoItem>
            )}

            {event.cost ? (
              <InfoItem
                icon={<FaMoneyBillTransfer className="h-6 w-6 md:h-7 md:w-7" aria-hidden="true" />}
                iconBg="bg-[#85c226]"
                label="Registration Fee"
              >
                {formatPrice(event.cost, event.currency)}
              </InfoItem>
            ) : null}
          </div>

          {/* Registration */}
          <div className="mt-6 flex flex-col items-center justify-center gap-3 border-t border-[#104179]/10 pt-6 md:mt-8 md:pt-8">
            {registrationState === 'open' ? (
              <>
                <Link
                  href={`/registration?event=${encodeURIComponent(event.slug || slug)}`}
                  className="w-full bg-[#104179] px-8 py-3.5 text-center text-lg font-semibold text-[#fffff6] transition-all duration-300 hover:bg-[#85c226] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:w-auto sm:min-w-64"
                >
                  Register for this event
                </Link>
                <p className="text-center text-sm font-medium text-[#104179]/70">
                  {registrationLabel}
                </p>
              </>
            ) : (
              <span
                aria-live="polite"
                className="inline-flex w-full cursor-not-allowed items-center justify-center border border-gray-300 bg-gray-100 px-8 py-3.5 text-center text-lg font-semibold text-gray-600 sm:w-auto sm:min-w-64"
              >
                {registrationLabel}
              </span>
            )}
          </div>
        </div>
      </section>

      {/* ── Overview ── */}
      <section aria-labelledby="event-overview" className="relative z-10 mx-auto max-w-6xl">
        <div className="mb-10 border-t-8 border-[#104179] bg-white p-5 shadow-2xl sm:p-8 md:p-12 lg:mb-16 lg:p-16">
          <div className="mb-6 flex items-center justify-center gap-3 sm:gap-4 md:mb-12">
            <div className="h-1 w-8 shrink-0 bg-[#85c226] sm:w-12 md:w-16" />
            <h2
              id="event-overview"
              className="text-center text-2xl font-bold tracking-tight text-[#104179] sm:text-4xl md:text-5xl"
            >
              Event Overview
            </h2>
            <div className="h-1 w-8 shrink-0 bg-[#85c226] sm:w-12 md:w-16" />
          </div>

          <article className="prose prose-base max-w-none break-words md:prose-lg lg:prose-xl prose-headings:font-bold prose-headings:text-[#104179] prose-p:leading-relaxed prose-p:text-gray-700 prose-a:text-[#104179] prose-a:no-underline prose-a:transition-colors hover:prose-a:text-[#85c226] prose-img:rounded-xl prose-img:shadow-lg">
            <RichText data={event.description} className="richtext" />
          </article>
        </div>
      </section>
    </div>
  )
}
