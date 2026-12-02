/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import React from 'react'
import {
  AlertTriangle,
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  Info,
  Loader2,
  MapPin,
  Plus,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import DelegatesManager from './DelegatesManager'
import { EventOption } from './DelegationFormStep'

/* ---------- types ---------- */

export type UserRegistration = {
  id: string | number
  registrationNumber?: string
  registrationType?: 'individual' | 'institution'
  registrationState?: 'draft' | 'active' | 'completed' | 'cancelled'
  paymentStatus?: string
  batch?: string | number | { id?: string | number }
  event?: {
    id?: number | string
    title?: string
  }
}

export type PortalNotice = {
  type: 'error' | 'info'
  message: string
}

interface DelegationsSectionProps {
  registrations: UserRegistration[]
  events: EventOption[]
  loading: boolean
  activeId: string | number | null
  onSelect: (id: string | number) => void
  onCreate: () => void
  delegates: any[]
  loadingDelegates: boolean
  onDelegateChange: () => void
  onStartPayment: () => void
  paying: boolean
  onViewPayments: () => void
  notice: PortalNotice | null
  onDismissNotice: () => void
}

/* ---------- helpers ---------- */

const STATE_META: Record<string, { label: string; className: string }> = {
  draft: { label: 'Draft', className: 'bg-white/10 text-white/70' },
  active: { label: 'Active', className: 'bg-[#104179]/70 text-white' },
  completed: { label: 'Completed', className: 'bg-[#85c226]/15 text-[#85c226]' },
  cancelled: { label: 'Cancelled', className: 'bg-red-400/15 text-red-300' },
}

function resolveEvent(reg: UserRegistration, events: EventOption[]) {
  const raw: any = reg.event
  const id = raw && typeof raw === 'object' ? raw.id : raw
  const match = events.find((e) => String(e.id) === String(id))
  return {
    title: (raw && typeof raw === 'object' && raw.title) || match?.title || 'Untitled event',
    date: match?.date,
    venue: match?.venue,
  }
}

function formatShortDate(value?: string) {
  if (!value) return null
  const d = new Date(value)
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

function StateBadge({ state }: { state?: string }) {
  const meta = STATE_META[state || 'draft'] || STATE_META.draft
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${meta.className}`}>
      {meta.label}
    </span>
  )
}

function TypeBadge({ type }: { type?: string }) {
  if (!type) return null
  return (
    <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-medium text-white/70">
      {type === 'individual' ? 'Individual' : 'Institution'}
    </span>
  )
}

/* ---------- registration card ---------- */

function RegistrationCard({
  reg,
  events,
  selected,
  onSelect,
}: {
  reg: UserRegistration
  events: EventOption[]
  selected: boolean
  onSelect: () => void
}) {
  const event = resolveEvent(reg, events)
  const date = formatShortDate(event.date)

  return (
    <label className="group relative block cursor-pointer">
      <input
        type="radio"
        name="active-registration"
        checked={selected}
        onChange={onSelect}
        className="peer sr-only"
      />
      <div
        className={`flex h-full flex-col gap-3 rounded-2xl border p-4 transition-all duration-200 peer-focus-visible:ring-4 peer-focus-visible:ring-[#85c226]/30 ${
          selected
            ? 'border-[#85c226]/80 bg-[#85c226]/10'
            : 'border-white/10 bg-white/5 hover:border-white/25 hover:bg-white/[0.07]'
        }`}
      >
        <div className="flex items-start gap-3 pr-8">
          <div
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
              selected ? 'bg-[#85c226] text-black' : 'bg-white/10 text-white/70'
            }`}
            aria-hidden="true"
          >
            <CalendarDays className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="line-clamp-2 text-base font-semibold leading-snug text-white">
              {event.title}
            </p>
            <div className="mt-1.5 space-y-1 text-xs text-white/60">
              {date && (
                <p className="flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 shrink-0" />
                  {date}
                </p>
              )}
              {event.venue && (
                <p className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{event.venue}</span>
                </p>
              )}
            </div>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center gap-2">
          <span className="rounded-md bg-black/30 px-2 py-0.5 font-mono text-xs text-white/70">
            {reg.registrationNumber || `#${reg.id}`}
          </span>
          <StateBadge state={reg.registrationState} />
        </div>

        <span
          className={`absolute right-4 top-4 flex h-6 w-6 items-center justify-center rounded-full border-2 transition-all duration-200 ${
            selected
              ? 'border-[#85c226] bg-[#85c226] text-black'
              : 'border-white/25 text-transparent group-hover:border-white/50'
          }`}
          aria-hidden="true"
        >
          <Check className="h-3.5 w-3.5" strokeWidth={3} />
        </span>
      </div>
    </label>
  )
}

/* ---------- small pieces ---------- */

function StatTile({
  label,
  value,
  highlight,
}: {
  label: string
  value: number
  highlight?: boolean
}) {
  return (
    <div
      className={`rounded-xl border p-4 ${
        highlight ? 'border-yellow-300/30 bg-yellow-400/10' : 'border-white/10 bg-white/5'
      }`}
    >
      <p className={`text-2xl font-bold ${highlight ? 'text-yellow-200' : 'text-white'}`}>
        {value}
      </p>
      <p className="mt-0.5 text-sm text-white/65">{label}</p>
    </div>
  )
}

function NoticeBanner({ notice, onDismiss }: { notice: PortalNotice; onDismiss: () => void }) {
  const isError = notice.type === 'error'
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-2xl border p-4 ${
        isError
          ? 'border-red-400/30 bg-red-400/10 text-red-200'
          : 'border-[#104179] bg-[#104179]/30 text-white'
      }`}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
      ) : (
        <Info className="mt-0.5 h-5 w-5 shrink-0" />
      )}
      <p className="flex-1 text-sm leading-6">{notice.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="-mr-1 -mt-1 cursor-pointer rounded-md p-1 text-white/60 transition-colors hover:bg-white/10 hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

/* ---------- main section ---------- */

export default function DelegationsSection({
  registrations,
  events,
  loading,
  activeId,
  onSelect,
  onCreate,
  delegates,
  loadingDelegates,
  onDelegateChange,
  onStartPayment,
  paying,
  onViewPayments,
  notice,
  onDismissNotice,
}: DelegationsSectionProps) {
  const selected = registrations.find((reg) => String(reg.id) === String(activeId))
  const selectedEvent = selected ? resolveEvent(selected, events) : null
  const selectedDate = formatShortDate(selectedEvent?.date)

  const isCompleted = selected?.registrationState === 'completed'
  const unpaid = delegates.filter((d) => d.delegateState === 'pending')
  const paidCount = delegates.filter((d) => d.delegateState === 'confirmed').length
  const progress = delegates.length ? Math.round((paidCount / delegates.length) * 100) : 0

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3 rounded-2xl border border-white/10 bg-white/5 p-4">
        <div>
          <h3 className="text-lg font-semibold text-white">Delegation management</h3>
          <p className="mt-1 text-sm text-white/70">
            Pick the event you are working on, add its delegates, then continue to payment.
          </p>
        </div>
        {registrations.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={onCreate}
            className="cursor-pointer border-white/20 bg-transparent text-white hover:bg-white/10 hover:text-white"
          >
            <Plus className="h-4 w-4" />
            New registration
          </Button>
        )}
      </div>

      {notice && <NoticeBanner notice={notice} onDismiss={onDismissNotice} />}

      {/* loading */}
      {loading && (
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-32 animate-pulse rounded-2xl border border-white/10 bg-white/5"
            />
          ))}
        </div>
      )}

      {/* empty */}
      {!loading && registrations.length === 0 && (
        <div className="flex flex-col items-center rounded-2xl border-2 border-dashed border-white/15 bg-white/5 px-6 py-12 text-center">
          <ClipboardList className="h-9 w-9 text-white/40" />
          <p className="mt-3 text-base font-semibold text-white">No registrations yet</p>
          <p className="mt-1 max-w-sm text-sm text-white/65">
            Register for an event first, then come back here to add delegates and pay.
          </p>
          <Button
            type="button"
            onClick={onCreate}
            className="mt-5 cursor-pointer bg-[#85c226] text-black hover:bg-[#76ae20]"
          >
            <Plus className="h-4 w-4" />
            Register for an event
          </Button>
        </div>
      )}

      {/* picker (only needed when there is a choice to make) */}
      {!loading && registrations.length > 1 && (
        <section aria-labelledby="picker-heading">
          <div className="mb-3 flex items-baseline justify-between gap-3">
            <h4 id="picker-heading" className="text-sm font-semibold text-white">
              Which event are you working on?
            </h4>
            <p className="text-xs text-white/55">{registrations.length} registrations</p>
          </div>
          <div
            role="radiogroup"
            aria-labelledby="picker-heading"
            className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3"
          >
            {registrations.map((reg) => (
              <RegistrationCard
                key={reg.id}
                reg={reg}
                events={events}
                selected={String(activeId) === String(reg.id)}
                onSelect={() => onSelect(reg.id)}
              />
            ))}
          </div>
        </section>
      )}

      {/* working panel */}
      {!loading && selected && selectedEvent && (
        <div className="space-y-5 rounded-2xl border border-white/10 bg-white/5 p-5">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-sm text-white/60">You are managing delegates for</p>
              <h4 className="mt-1 text-xl font-bold text-white sm:text-2xl">
                {selectedEvent.title}
              </h4>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-black/30 px-2 py-0.5 font-mono text-xs text-white/70">
                  {selected.registrationNumber || `#${selected.id}`}
                </span>
                <TypeBadge type={selected.registrationType} />
                <StateBadge state={selected.registrationState} />
                {selectedDate && (
                  <span className="flex items-center gap-1.5 text-xs text-white/60">
                    <CalendarDays className="h-3.5 w-3.5" />
                    {selectedDate}
                  </span>
                )}
                {selectedEvent.venue && (
                  <span className="flex items-center gap-1.5 text-xs text-white/60">
                    <MapPin className="h-3.5 w-3.5" />
                    {selectedEvent.venue}
                  </span>
                )}
              </div>
            </div>

            {unpaid.length > 0 && (
              <Button
                onClick={onStartPayment}
                disabled={loadingDelegates || paying}
                className="w-full cursor-pointer bg-[#85c226] text-black hover:bg-[#76ae20] sm:w-auto"
              >
                {paying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {paying
                  ? 'Starting payment...'
                  : `Pay for ${unpaid.length} delegate${unpaid.length === 1 ? '' : 's'}`}
              </Button>
            )}
          </div>

          {isCompleted && (
            <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[#85c226]/30 bg-[#85c226]/10 p-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#85c226]" />
                <div>
                  <h4 className="font-semibold text-white">Registration completed</h4>
                  <p className="mt-1 text-sm leading-6 text-white/70">
                    {unpaid.length > 0
                      ? `You have ${unpaid.length} new delegate${unpaid.length === 1 ? '' : 's'} awaiting payment.`
                      : 'You can still add more delegates below; you will only pay for the new ones.'}
                  </p>
                </div>
              </div>
              <Button
                onClick={onViewPayments}
                className="cursor-pointer bg-[#85c226] text-black hover:bg-[#76ae20]"
              >
                View payment history
              </Button>
            </div>
          )}

          {/* progress */}
          <div className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-3">
              <StatTile label="Delegates added" value={loadingDelegates ? 0 : delegates.length} />
              <StatTile label="Paid" value={paidCount} />
              <StatTile
                label="Awaiting payment"
                value={unpaid.length}
                highlight={unpaid.length > 0}
              />
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs text-white/65">
                <span>
                  {loadingDelegates
                    ? 'Loading delegates...'
                    : delegates.length
                      ? `${paidCount} of ${delegates.length} delegates paid`
                      : 'Add your first delegate below'}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-semibold ${
                    unpaid.length
                      ? 'bg-yellow-400/15 text-yellow-200'
                      : 'bg-[#85c226]/15 text-[#85c226]'
                  }`}
                >
                  {unpaid.length
                    ? 'Payment needed'
                    : delegates.length
                      ? 'Up to date'
                      : 'Add delegates'}
                </span>
              </div>
              <div
                className="h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-label="Delegates paid"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div
                  className="h-full rounded-full bg-[#85c226] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>

          <DelegatesManager
            registrationId={selected.id}
            isIndividual={selected.registrationType === 'individual'}
            delegates={delegates}
            loadingDelegates={loadingDelegates}
            onDelegateChange={onDelegateChange}
          />
        </div>
      )}
    </div>
  )
}
