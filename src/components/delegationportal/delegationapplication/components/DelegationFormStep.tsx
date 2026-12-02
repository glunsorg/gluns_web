/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import React, { useMemo, useState } from 'react'
import {
  Save,
  CalendarDays,
  Building2,
  Globe,
  Check,
  MapPin,
  Search,
  Loader2,
  SearchX,
} from 'lucide-react'
import { FaMoneyBill1Wave } from 'react-icons/fa6'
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

function formatLongDate(value?: string) {
  const d = parseDate(value)
  return d
    ? d.toLocaleDateString('en-US', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Date pending'
}

/* ---------- event card ---------- */

function EventCard({
  event,
  selected,
  onSelect,
}: {
  event: EventOption
  selected: boolean
  onSelect: () => void
}) {
  const date = parseDate(event.date)
  const cost = formatCost(event)

  return (
    <label className="group relative block cursor-pointer">
      <input
        type="radio"
        name="event"
        value={String(event.id)}
        checked={selected}
        onChange={onSelect}
        className="peer sr-only"
      />
      <div
        className={`flex h-full gap-4 rounded-2xl border-2 p-4 transition-all duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-[#85c226]/30 ${
          selected
            ? 'border-[#85c226] bg-white shadow-md'
            : 'border-[#104179]/15 bg-white hover:border-[#104179]/40 hover:shadow-sm'
        }`}
      >
        {/* date block */}
        <div
          className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-xl transition-colors duration-200 ${
            selected ? 'bg-[#104179] text-white' : 'bg-[#104179]/10 text-[#104179]'
          }`}
          aria-hidden="true"
        >
          {date ? (
            <>
              <span className="text-xs font-medium leading-none">
                {date.toLocaleDateString('en-US', { month: 'short' })}
              </span>
              <span className="mt-1 text-2xl font-bold leading-none">{date.getDate()}</span>
            </>
          ) : (
            <CalendarDays className="h-6 w-6" />
          )}
        </div>

        {/* details */}
        <div className="min-w-0 flex-1 pr-7">
          <p className="line-clamp-2 text-base font-bold leading-snug text-[#104179]">
            {event.title}
          </p>
          <div className="mt-2 space-y-1 text-sm text-[#104179]/70">
            <p className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{event.venue || 'Location to be announced'}</span>
            </p>
            {date && (
              <p className="flex items-center gap-1.5">
                <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{date.getFullYear()}</span>
              </p>
            )}
          </div>
          {cost && (
            <span
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-lg font-semibold transition-colors ${
                selected ? 'bg-[#85c226] text-white' : 'bg-[#85c226]/15 text-[#4f7512]'
              }`}
            >
              <FaMoneyBill1Wave className="h-3.5 w-3.5" />
              {cost}
            </span>
          )}
        </div>

        {/* check indicator */}
        <span
          className={`absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all duration-200 ${
            selected
              ? 'scale-100 border-[#85c226] bg-[#85c226] text-white'
              : 'border-[#104179]/25 bg-white text-transparent group-hover:border-[#104179]/50'
          }`}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </div>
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

  // Update formData when event changes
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
    <div className="rounded-3xl border border-white/10 bg-white/95 p-6 shadow-[0_20px_50px_rgba(7,19,31,0.18)] sm:p-8">
      <div className="space-y-6 animate-fade-in">
        {/* header */}
        <div className="flex flex-col gap-4 rounded-3xl bg-[#0d0d0d] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.35em] text-white/45">Registration</p>
            <h2 className="mt-2 text-2xl font-semibold sm:text-3xl">
              {isDelegateAccount ? 'Individual delegate registration' : 'Delegation registration'}
            </h2>
            <p className="mt-2 max-w-2xl text-sm text-white/70">
              Choose your event first, then complete the information needed for your portal record,
              payment, and later delegate allocation.
            </p>
          </div>
          <div className="grid gap-2" style={{ minWidth: '240px' }}>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
              <Building2 className="h-4 w-4 text-[#85c226]" />
              {isDelegateAccount ? 'Single delegate journey' : 'Institution / school journey'}
            </div>
            <div className="flex items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white/80">
              <Globe className="h-4 w-4 text-[#85c226]" />
              Event and delegation details in one place
            </div>
          </div>
        </div>

        {/* event selection */}
        <div className="rounded-3xl border border-[#104179]/15 bg-[#104179]/5 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#104179] text-white">
                <CalendarDays className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm font-semibold text-[#104179]/60">Step 1</p>
                <h3 className="text-xl font-bold text-[#104179]">Choose a specific event</h3>
              </div>
            </div>

            {events.length > SEARCH_THRESHOLD && (
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#104179]/50" />
                <input
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search by name or venue"
                  aria-label="Search events"
                  className="w-full rounded-2xl border-2 border-[#104179]/15 bg-white py-2.5 pl-10 pr-4 text-sm text-[#104179] outline-none transition placeholder:text-[#104179]/40 focus:border-[#85c226]"
                />
              </div>
            )}
          </div>

          <p className="mt-4 text-sm text-[#104179]/70">
            You can only register one portal record per event and return later to manage delegates.
          </p>

          <div role="radiogroup" aria-label="Select an event" aria-required="true" className="mt-5">
            {events.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-[#104179]/20 bg-white px-6 py-10 text-center">
                <CalendarDays className="h-8 w-8 text-[#104179]/40" />
                <p className="mt-3 font-semibold text-[#104179]">No events are open yet</p>
                <p className="mt-1 max-w-sm text-sm text-[#104179]/60">
                  Check back soon. Events will appear here as soon as registration opens.
                </p>
              </div>
            ) : filteredEvents.length === 0 ? (
              <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-[#104179]/20 bg-white px-6 py-10 text-center">
                <SearchX className="h-8 w-8 text-[#104179]/40" />
                <p className="mt-3 font-semibold text-[#104179]">No events match “{query}”</p>
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="mt-2 cursor-pointer text-sm font-semibold text-[#85c226] underline-offset-4 hover:text-[#104179] hover:underline"
                >
                  Clear search
                </button>
              </div>
            ) : (
              <div className="grid gap-3 md:grid-cols-2">
                {filteredEvents.map((event) => (
                  <EventCard
                    key={event.id}
                    event={event}
                    selected={String(event.id) === currentEventId}
                    onSelect={() => handleEventSelect(String(event.id))}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* footer: live summary + save */}
      <div className="mt-8 flex flex-col gap-4 border-t border-[#104179]/10 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-h-12 min-w-0 flex-1" aria-live="polite">
          {selectedEvent ? (
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#85c226] text-white">
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-[#104179]">{selectedEvent.title}</p>
                <p className="text-sm text-[#104179]/70">
                  {formatLongDate(selectedEvent.date)}
                  {selectedEvent.venue ? ` at ${selectedEvent.venue}` : ''}
                </p>
                <p className="text-sm font-semibold text-[#85c226]">
                  {selectedCost ?? 'Registration cost available on the event page'}
                </p>
              </div>
            </div>
          ) : (
            <p className="text-sm text-[#104179]/60">
              Select an event above to continue with your registration.
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={onSaveClick}
          disabled={saving || !currentEventId}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-2xl bg-[#85c226] px-6 py-3 font-medium text-white shadow-md transition-colors hover:bg-[#104179] hover:shadow-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#85c226]/30 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
        >
          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
          {saving ? 'Saving...' : 'Save & Continue'}
        </button>
      </div>
    </div>
  )
}
