import React from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { fetchEvents } from '@/data/eventFetch'
import type { Event } from '@/types/event'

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
function formatDateRange(startISO: string, endISO: string) {
  const start = new Date(startISO)
  const end = new Date(endISO)
  const full: Intl.DateTimeFormatOptions = { year: 'numeric', month: 'long', day: 'numeric' }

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

function PinIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 md:h-5 md:w-5"
    >
      <path d="M12 21s-7-5.6-7-11a7 7 0 1 1 14 0c0 5.4-7 11-7 11Z" />
      <circle cx="12" cy="10" r="2.5" />
    </svg>
  )
}

function CalendarIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-4 w-4 shrink-0 md:h-5 md:w-5"
    >
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  )
}

function ArrowIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5 transition-transform duration-300 group-hover:translate-x-0.5"
    >
      <path d="M5 12h14M13 6l6 6-6 6" />
    </svg>
  )
}

export default async function EventsList() {
  const { events }: { events: Event[] } = await fetchEvents()

  /* ───────────────────────── Empty state ───────────────────────── */
  if (events.length === 0) {
    return (
      <section className="relative z-30 overflow-hidden bg-[#0d0d0d] px-5 py-12 sm:px-8 md:px-12 md:py-20 2xl:px-18">
        <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
          <div className="mb-6 h-44 w-44 sm:h-60 sm:w-60 md:h-72 md:w-72">
            <Image
              src="/icons/nolist.png"
              alt="GLUNS event calendar"
              width={800}
              height={800}
              className="h-full w-full object-contain"
            />
          </div>

          <h3 className="mb-4 text-2xl font-bold uppercase leading-tight text-white sm:text-4xl md:text-5xl">
            The GLUNS Calendar Is Being Prepared
          </h3>
          <p className="mb-8 text-base leading-relaxed text-white/70 md:text-xl">
            We are preparing the next GLUNS Model UN conferences, leadership workshops, and
            diplomacy experiences. Contact our team for information about upcoming opportunities.
          </p>

          <Link
            href="/contact"
            className="w-full border-2 border-[#104179] px-8 py-3 text-center font-semibold text-white transition-all duration-300 hover:scale-105 hover:bg-[#104179] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:w-auto"
          >
            Contact Us
          </Link>
        </div>
      </section>
    )
  }

  /* ───────────────────────── Events list ───────────────────────── */
  return (
    <section className="relative z-30 min-h-screen overflow-hidden bg-[#0d0d0d] px-5 py-8 sm:px-8 md:min-h-[60vh] md:px-12 md:py-12 lg:min-h-screen 2xl:px-18">
      <div className="mx-auto max-w-7xl">
        {/* List header */}
        <div className="mb-6 flex items-center gap-4 md:mb-8">
          <h2 className="text-xl font-semibold text-white md:text-2xl 2xl:text-3xl">
            Upcoming events
          </h2>
          <span className="rounded-full border border-[#85c226] px-3 py-0.5 text-sm font-semibold text-[#85c226]">
            {events.length}
          </span>
          <div className="h-px flex-1 bg-white/10" />
        </div>

        <ul className="flex flex-col gap-4 md:gap-5">
          {events.map((event, index) => {
            const start = new Date(event.startDate)

            return (
              <li key={event.slug ?? index}>
                <Link
                  href={`/events/${event.slug}`}
                  className="group flex flex-col gap-5 border border-white/10 bg-white/[0.03] p-4 transition-colors duration-300 hover:border-[#85c226] hover:bg-white/[0.06] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:p-5 md:flex-row md:items-center md:gap-8 md:p-6"
                >
                  {/* Date badge + title + venue */}
                  <div className="flex min-w-0 items-start gap-4 md:flex-1 md:items-center md:gap-6">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center border border-[#85c226] md:h-20 md:w-20">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#85c226] md:text-sm">
                        {start.toLocaleDateString('en-US', { month: 'short' })}
                      </span>
                      <span className="text-2xl font-bold leading-none text-white md:text-3xl">
                        {start.getDate()}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-semibold uppercase leading-snug text-white [overflow-wrap:anywhere] sm:text-xl md:text-2xl lg:text-3xl 2xl:text-4xl">
                        {event.title}
                      </h3>
                      <p className="mt-2 flex items-start gap-1.5 text-sm text-white/65 md:text-lg 2xl:text-2xl">
                        <span className="mt-0.5 text-[#85c226] md:mt-1">
                          <PinIcon />
                        </span>
                        <span>{event.venue}</span>
                      </p>
                    </div>
                  </div>

                  {/* Dates · price · action */}
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4 md:justify-end md:gap-6 md:border-t-0 md:pt-0 lg:gap-8">
                    <p className="flex items-center gap-2 text-xs text-white/65 md:text-base lg:text-lg 2xl:text-2xl">
                      <span className="text-[#85c226]">
                        <CalendarIcon />
                      </span>
                      <span>{formatDateRange(event.startDate, event.endDate)}</span>
                    </p>

                    <div className="flex items-center gap-4 md:gap-6">
                      {event.cost ? (
                        <>
                          <div className="hidden h-8 w-1 bg-[#85c226] md:block" />
                          <p className="whitespace-nowrap font-bold text-[#85c226] text-base sm:text-xl md:text-3xl lg:text-4xl">
                            {formatPrice(event.cost, event.currency)}
                          </p>
                        </>
                      ) : null}

                      <span
                        aria-hidden="true"
                        className="flex h-10 w-10 shrink-0 items-center justify-center border-2 border-[#104179] text-white transition-colors duration-300 group-hover:bg-[#104179]"
                      >
                        <ArrowIcon />
                      </span>
                    </div>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
