/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import React, { useMemo, useState } from 'react'
import { Save, Check, Search, Loader2 } from 'lucide-react'
import { Registration } from '@/types/registrationTypes'

export type EventOption = {
  id: number | string
  title: string
  slug?: string
  date?: string
  venue?: string
  cost?: number | string | null
  currency?: string
}

export type InstitutionOption = {
  id: number | string
  name: string
}

interface DelegationFormStepProps {
  formData: Registration
  setFormData: React.Dispatch<React.SetStateAction<Registration>>
  handleSave: () => Promise<any> | any
  saving: boolean
  isDelegateAccount?: boolean
  events: EventOption[]
  institutions: InstitutionOption[]
  selectedInstitutionId: string
  selectedEventId: string
  registeredBy: string
  registrationType: 'individual' | 'institution'
  onEventChange: (eventId: string) => void
  onSaved?: (data: any) => void
}

/* ---------- helpers ---------- */

const SEARCH_THRESHOLD = 4

function parseDate(value?: string) {
  if (!value) return null
  const d = new Date(value)
  return Number.isNaN(d.getTime()) ? null : d
}

function formatCost(event: EventOption) {
  if (event.cost == null || event.cost === '') return null
  const amount = Number(event.cost)
  if (!Number.isNaN(amount) && amount === 0) return 'Free'
  const display = Number.isNaN(amount) ? String(event.cost) : amount.toLocaleString()
  return `${event.currency || 'KES'} ${display}`
}

function formatShortDate(value?: string) {
  const d = parseDate(value)
  return d
    ? d.toLocaleDateString('en-US', { day: 'numeric', month: 'short', year: 'numeric' })
    : 'Date to be announced'
}

function formatLongDate(value?: string) {
  const d = parseDate(value)
  return d
    ? d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Date to be announced'
}

/* ---------- event option ---------- */

function EventOptionCard({
  event,
  selected,
  onSelect,
}: {
  event: EventOption
  selected: boolean
  onSelect: () => void
}) {
  const cost = formatCost(event)

  return (
    <label className="relative block cursor-pointer">
      <input
        type="radio"
        name="event"
        value={String(event.id)}
        checked={selected}
        onChange={onSelect}
        className="peer sr-only"
      />
      <div
        className={`h-full border p-4 pr-11 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#85c226] ${
          selected
            ? 'border-[#85c226] bg-[#85c226]/5'
            : 'border-[#104179]/20 bg-white hover:border-[#104179]/50'
        }`}
      >
        <p className="text-base font-semibold leading-snug text-[#104179] break-words">
          {event.title}
        </p>
        <p className="mt-1.5 text-sm text-[#104179]/70">{formatShortDate(event.date)}</p>
        <p className="text-sm text-[#104179]/70 break-words">
          {event.venue || 'Venue to be announced'}
        </p>
        {cost && <p className="mt-3 text-base font-semibold text-[#4f7512]">{cost}</p>}
      </div>

      <Check
        className={`absolute right-4 top-4 h-5 w-5 text-[#85c226] transition-opacity ${
          selected ? 'opacity-100' : 'opacity-0'
        }`}
        strokeWidth={3}
        aria-hidden="true"
      />
    </label>
  )
}

/* ---------- main component ---------- */

export default function DelegationFormStep({
  formData,
  setFormData,
  handleSave,
  saving,
  isDelegateAccount,
  events,
  registrationType,
  selectedEventId,
  registeredBy,
  onEventChange,
  onSaved,
}: DelegationFormStepProps) {
  const [query, setQuery] = useState('')

  const currentEventId = String(formData.event || selectedEventId || '')
  const selectedEvent = events.find((event) => String(event.id) === currentEventId)

  const filteredEvents = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return events
    return events.filter(
      (event) =>
        event.title.toLowerCase().includes(q) || (event.venue || '').toLowerCase().includes(q),
    )
  }, [events, query])

  const handleEventSelect = (eventId: string) => {
    onEventChange(eventId)
    setFormData((prev) => ({
      ...prev,
      event: eventId,
      registeredBy: registeredBy,
      registrationType: registrationType,
    }))
  }

  const onSaveClick = async () => {
    try {
      const data = await handleSave()
      if (data && typeof onSaved === 'function') onSaved(data)
    } catch (err) {
      console.error('Error saving form data:', err)
    }
  }

  const selectedCost = selectedEvent ? formatCost(selectedEvent) : null

  return (
    <div className="w-full border border-[#104179]/15 bg-white p-4 sm:p-6 lg:p-8">
      {/* header */}
      <header className="border-b border-[#104179]/15 pb-5">
        <h2 className="text-xl font-bold text-[#104179] sm:text-2xl">
          {isDelegateAccount ? 'Individual delegate registration' : 'Delegation registration'}
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[#104179]/70 sm:text-base">
          Choose the event you are registering for. You can register once per event and return later
          to manage delegates.
        </p>
      </header>

      {/* event selection */}
      <section className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <h3 className="text-lg font-semibold text-[#104179]">Select an event</h3>

          {events.length > SEARCH_THRESHOLD && (
            <div className="relative w-full sm:w-72">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#104179]/50"
                aria-hidden="true"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by name or venue"
                aria-label="Search events"
                className="w-full border border-[#104179]/20 bg-white py-2.5 pl-10 pr-3 text-base text-[#104179] outline-none placeholder:text-[#104179]/40 focus:border-[#85c226]"
              />
            </div>
          )}
        </div>

        <div role="radiogroup" aria-label="Select an event" aria-required="true" className="mt-4">
          {events.length === 0 ? (
            <div className="border border-dashed border-[#104179]/25 px-4 py-8 text-center">
              <p className="font-semibold text-[#104179]">No events are open yet</p>
              <p className="mt-1 text-sm text-[#104179]/60">
                Events will appear here when registration opens.
              </p>
            </div>
          ) : filteredEvents.length === 0 ? (
            <div className="border border-dashed border-[#104179]/25 px-4 py-8 text-center">
              <p className="font-semibold text-[#104179] break-words">No events match “{query}”</p>
              <button
                type="button"
                onClick={() => setQuery('')}
                className="mt-2 cursor-pointer text-sm font-semibold text-[#104179] underline underline-offset-4 hover:text-[#4f7512]"
              >
                Clear search
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {filteredEvents.map((event) => (
                <EventOptionCard
                  key={event.id}
                  event={event}
                  selected={String(event.id) === currentEventId}
                  onSelect={() => handleEventSelect(String(event.id))}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* footer: summary + save */}
      <footer className="mt-8 flex flex-col gap-4 border-t border-[#104179]/15 pt-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1" aria-live="polite">
          {selectedEvent ? (
            <>
              <p className="text-sm font-semibold text-[#104179] break-words">
                {selectedEvent.title}
              </p>
              <p className="text-sm text-[#104179]/70">
                {formatLongDate(selectedEvent.date)}
                {selectedEvent.venue ? `, ${selectedEvent.venue}` : ''}
              </p>
              <p className="text-sm font-semibold text-[#4f7512]">
                {selectedCost ?? 'Cost is listed on the event page'}
              </p>
            </>
          ) : (
            <p className="text-sm text-[#104179]/60">Select an event to continue.</p>
          )}
        </div>

        <button
          type="button"
          onClick={onSaveClick}
          disabled={saving || !currentEventId}
          className="flex w-full cursor-pointer items-center justify-center gap-2 bg-[#85c226] px-6 py-3 font-medium text-white transition-colors hover:bg-[#104179] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#104179] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving...' : 'Save & Continue'}
        </button>
      </footer>
    </div>
  )
}
