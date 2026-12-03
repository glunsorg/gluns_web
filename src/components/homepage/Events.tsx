import React from 'react'
import Link from 'next/link'
import { GrLinkNext } from 'react-icons/gr'
import { fetchEvents } from '@/data/eventFetch'

/** "12 – 14 March 2026" · "30 March – 2 April 2026" · "12 March 2026" */
function formatDateRange(startISO: string, endISO: string) {
  const start = new Date(startISO)
  const end = new Date(endISO)
  const full: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long', year: 'numeric' }

  if (start.toDateString() === end.toDateString()) {
    return start.toLocaleDateString('en-GB', full)
  }

  const sameYear = start.getFullYear() === end.getFullYear()
  const sameMonth = sameYear && start.getMonth() === end.getMonth()

  if (sameMonth) {
    const month = start.toLocaleDateString('en-GB', { month: 'long' })
    return `${start.getDate()} – ${end.getDate()} ${month} ${end.getFullYear()}`
  }
  if (sameYear) {
    const short: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }
    return `${start.toLocaleDateString('en-GB', short)} – ${end.toLocaleDateString('en-GB', short)} ${end.getFullYear()}`
  }
  return `${start.toLocaleDateString('en-GB', full)} – ${end.toLocaleDateString('en-GB', full)}`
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

export default async function Events() {
  const { events } = await fetchEvents()

  /* ───────────────────────── Empty state ───────────────────────── */
  if (events.length === 0) {
    return (
      <section className="relative z-30 -mt-7 min-h-[40vh] overflow-hidden rounded-t-3xl bg-[#0d0d0d] px-5 py-12 sm:px-8 md:px-12 lg:min-h-[60vh] 2xl:px-18">
        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-white sm:text-3xl md:text-5xl">
            EVENTS &amp; COMPETITIONS
          </h2>
        </div>

        <div className="mx-auto flex max-w-2xl flex-col items-center py-6 text-center md:py-8">
          <div className="mb-8 flex h-28 w-28 items-center justify-center rounded-full bg-linear-to-br from-[#104179]/10 to-[#85c226]/10 md:h-40 md:w-40">
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-white shadow-lg md:h-32 md:w-32">
              <svg
                className="h-10 w-10 text-[#85c226] md:h-16 md:w-16"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                xmlns="http://www.w3.org/2000/svg"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
          </div>

          <h3 className="mb-3 text-xl font-bold uppercase leading-tight text-white sm:text-2xl md:text-3xl">
            The GLUNS Calendar Is Being Prepared
          </h3>
          <p className="mb-8 text-base leading-relaxed text-white/70 md:text-lg">
            Our team is preparing the next Model UN conferences, leadership workshops, and diplomacy
            experiences. Contact GLUNS if you would like information about upcoming opportunities.
          </p>

          <Link
            href="/contact"
            className="w-full border-2 border-white/65 px-8 py-3 text-center font-semibold text-white/65 transition-all duration-300 hover:scale-105 hover:bg-[#104179] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:w-auto"
          >
            Contact Us
          </Link>
        </div>
      </section>
    )
  }

  /* ───────────────────────── Events section ───────────────────────── */
  return (
    <section className="relative z-30 -mt-7 min-h-screen overflow-hidden rounded-t-3xl bg-[#0d0d0d] px-5 py-12 sm:px-8 md:min-h-[60vh] md:px-12 md:py-16 lg:min-h-auto 2xl:px-18">
      <div className="mx-auto max-w-7xl">
        {/* Header */}
        <div className="mb-8 text-center md:mb-12">
          <h2 className="text-3xl font-bold leading-tight text-white sm:text-5xl lg:text-6xl 2xl:text-7xl">
            EVENTS &amp; COMPETITIONS
          </h2>
          <div className="mx-auto mt-4 h-1 w-16 bg-[#85c226] md:mt-6 md:w-24" />
        </div>

        {/* Events grid */}
        <ul className="grid grid-cols-1 gap-4 sm:gap-5 md:grid-cols-2 md:gap-6 lg:gap-8">
          {events.slice(0, 4).map((event, index) => {
            const start = new Date(event.startDate)

            return (
              <li key={event.slug ?? index} className="flex">
                <Link
                  href={`/events/${event.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex w-full flex-col justify-between gap-6 border border-white/10 border-b-2 border-b-white/65 bg-white/[0.03] p-5 transition-all duration-300 hover:border-[#85c226] hover:bg-white/[0.06] hover:shadow-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:p-6"
                >
                  {/* Badge + title + venue */}
                  <div className="flex items-start gap-4 md:gap-5">
                    <div className="flex h-16 w-16 shrink-0 flex-col items-center justify-center border border-white/40 md:h-20 md:w-20">
                      <span className="text-xs font-semibold uppercase tracking-wide text-[#85c226] md:text-sm">
                        {start.toLocaleDateString('en-GB', { month: 'short' })}
                      </span>
                      <span className="text-2xl font-bold leading-none text-white md:text-3xl">
                        {start.getDate()}
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <h3 className="text-lg font-bold uppercase leading-snug text-white [overflow-wrap:anywhere] sm:text-xl md:text-2xl lg:text-3xl 2xl:text-4xl">
                        {event.title}
                      </h3>
                      <p className="mt-2 flex items-start gap-1.5 text-sm text-white/65 md:text-base 2xl:text-2xl">
                        <span className="mt-0.5">
                          <PinIcon />
                        </span>
                        <span>{event.venue}</span>
                      </p>
                    </div>
                  </div>

                  {/* Dates + action */}
                  <div className="flex items-center justify-between gap-4 border-t border-white/10 pt-4">
                    <p className="flex items-center gap-2 text-sm text-white/65 md:text-base 2xl:text-xl">
                      <span className="text-[#85c226]">
                        <CalendarIcon />
                      </span>
                      <span>{formatDateRange(event.startDate, event.endDate)}</span>
                    </p>
                    <span className="flex shrink-0 items-center gap-2 text-sm font-semibold text-white md:text-base">
                      <span className="hidden sm:inline">View details</span>
                      <GrLinkNext
                        aria-hidden="true"
                        className="transition-transform duration-300 group-hover:translate-x-1"
                      />
                    </span>
                  </div>
                </Link>
              </li>
            )
          })}
        </ul>

        {/* Link to all events */}
        <div className="mt-10 flex justify-center md:mt-12">
          <Link
            href="/events"
            className="flex w-full items-center justify-center gap-2 border border-white/65 px-6 py-4 text-lg text-white/65 transition-transform duration-300 hover:scale-105 hover:bg-white hover:text-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#85c226] sm:w-auto md:text-xl"
          >
            Explore All Events
            <GrLinkNext className="-rotate-45" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  )
}
