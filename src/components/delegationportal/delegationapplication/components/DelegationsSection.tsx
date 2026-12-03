/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import React, { useState } from 'react'
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  CreditCard,
  Info,
  Loader2,
  Plus,
  X,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import DelegatesManager from './DelegatesManager'
import { EventOption } from './DelegationFormStep'

/* ---------- types (unchanged) ---------- */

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
  draft: { label: 'Draft', className: 'border-white/25 text-white/70' },
  active: { label: 'Active', className: 'border-[#104179] text-white' },
  completed: { label: 'Completed', className: 'border-[#85c226]/60 text-[#85c226]' },
  cancelled: { label: 'Cancelled', className: 'border-red-400/50 text-red-300' },
}

const outlineBtn =
  'cursor-pointer rounded-none border-white/25 bg-transparent text-white hover:bg-white/10 hover:text-white'
const primaryBtn = 'cursor-pointer rounded-none bg-[#85c226] text-black hover:bg-[#76ae20]'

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

function regLabel(reg: UserRegistration) {
  return reg.registrationNumber || `#${reg.id}`
}

function StateBadge({ state }: { state?: string }) {
  const meta = STATE_META[state || 'draft'] || STATE_META.draft
  return (
    <span className={`shrink-0 border px-2 py-0.5 text-xs font-medium ${meta.className}`}>
      {meta.label}
    </span>
  )
}

/* ---------- notice ---------- */

function NoticeBanner({ notice, onDismiss }: { notice: PortalNotice; onDismiss: () => void }) {
  const isError = notice.type === 'error'
  return (
    <div
      role={isError ? 'alert' : 'status'}
      className={`flex items-start gap-3 border-l-4 border-y border-r p-3 sm:p-4 ${
        isError
          ? 'border-red-400 border-y-red-400/20 border-r-red-400/20 bg-red-400/10 text-red-200'
          : 'border-[#104179] border-y-[#104179]/40 border-r-[#104179]/40 bg-[#104179]/30 text-white'
      }`}
    >
      {isError ? (
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      ) : (
        <Info className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
      )}
      <p className="min-w-0 flex-1 break-words text-sm leading-6">{notice.message}</p>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss message"
        className="-m-2 flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center text-white/60 transition-colors hover:text-white"
      >
        <X className="h-4 w-4" />
      </button>
    </div>
  )
}

/* ---------- event switcher ---------- */

function EventSwitcher({
  registrations,
  events,
  activeId,
  onSelect,
}: {
  registrations: UserRegistration[]
  events: EventOption[]
  activeId: string | number | null
  onSelect: (id: string | number) => void
}) {
  const [open, setOpen] = useState(false)
  const selected = registrations.find((r) => String(r.id) === String(activeId))
  // With nothing chosen yet, the list must be visible so the user can pick.
  const expanded = open || !selected
  const selectedEvent = selected ? resolveEvent(selected, events) : null

  return (
    <section aria-label="Choose event">
      {selected && selectedEvent && (
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={expanded}
          aria-controls="registration-list"
          className="flex w-full cursor-pointer items-center gap-3 border border-white/15 px-4 py-3 text-left transition-colors hover:border-white/40 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85c226]"
        >
          <div className="min-w-0 flex-1">
            <p className="text-xs text-white/55">Event</p>
            <p className="truncate text-base font-semibold text-white">{selectedEvent.title}</p>
          </div>
          <span className="flex shrink-0 items-center gap-1 text-sm text-[#85c226]">
            {expanded ? 'Close' : 'Switch'}
            <ChevronDown
              className={`h-4 w-4 transition-transform ${expanded ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </span>
        </button>
      )}

      {expanded && (
        <div id="registration-list" className={selected ? 'mt-2' : ''}>
          {!selected && (
            <p className="mb-3 text-sm font-semibold text-white">Which event are you working on?</p>
          )}
          <div
            role="radiogroup"
            aria-label="Registrations"
            className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3"
          >
            {registrations.map((reg) => {
              const ev = resolveEvent(reg, events)
              const date = formatShortDate(ev.date)
              const isSel = String(activeId) === String(reg.id)
              return (
                <label key={reg.id} className="relative block cursor-pointer">
                  <input
                    type="radio"
                    name="active-registration"
                    checked={isSel}
                    onChange={() => {
                      onSelect(reg.id)
                      setOpen(false)
                    }}
                    className="peer sr-only"
                  />
                  <div
                    className={`flex items-center gap-3 border px-4 py-3 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#85c226] ${
                      isSel
                        ? 'border-[#85c226] bg-[#85c226]/10'
                        : 'border-white/15 hover:border-white/40'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-2 break-words text-sm font-semibold text-white">
                        {ev.title}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-white/60">
                        {[regLabel(reg), date].filter(Boolean).join(', ')}
                      </p>
                    </div>
                    <StateBadge state={reg.registrationState} />
                    <Check
                      className={`h-5 w-5 shrink-0 text-[#85c226] ${isSel ? 'opacity-100' : 'opacity-0'}`}
                      strokeWidth={3}
                      aria-hidden="true"
                    />
                  </div>
                </label>
              )
            })}
          </div>
        </div>
      )}
    </section>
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
  const hasUnpaid = unpaid.length > 0

  const payLabel = paying
    ? 'Starting payment...'
    : `Pay for ${unpaid.length} delegate${unpaid.length === 1 ? '' : 's'}`

  const details = selected
    ? [
        selected.registrationType === 'individual'
          ? 'Individual'
          : selected.registrationType === 'institution'
            ? 'Institution'
            : null,
        selectedDate,
        selectedEvent?.venue,
      ].filter(Boolean)
    : []

  return (
    // Bottom padding on mobile leaves room for the sticky pay bar
    <div className={`space-y-5 ${hasUnpaid && selected && !loading ? 'pb-24 sm:pb-0' : ''}`}>
      {/* header */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-semibold text-white sm:text-xl">Delegates</h3>
          <p className="mt-1 hidden max-w-xl text-sm text-white/70 sm:block">
            Pick the event you are working on, add its delegates, then continue to payment.
          </p>
        </div>
        {registrations.length > 0 && (
          <Button
            type="button"
            variant="outline"
            onClick={onCreate}
            aria-label="New registration"
            className={`shrink-0 ${outlineBtn}`}
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New registration</span>
            <span className="sm:hidden">New</span>
          </Button>
        )}
      </div>

      {notice && <NoticeBanner notice={notice} onDismiss={onDismissNotice} />}

      {/* loading */}
      {loading && (
        <div className="space-y-3" aria-busy="true">
          <div className="h-14 animate-pulse border border-white/10 bg-white/5" />
          <div className="h-32 animate-pulse border border-white/10 bg-white/5" />
        </div>
      )}

      {/* empty */}
      {!loading && registrations.length === 0 && (
        <div className="border border-dashed border-white/20 px-4 py-10 text-center sm:px-6">
          <p className="text-base font-semibold text-white">No registrations yet</p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-white/65">
            Register for an event first, then come back here to add delegates and pay.
          </p>
          <Button
            type="button"
            onClick={onCreate}
            className={`mt-5 w-full sm:w-auto ${primaryBtn}`}
          >
            <Plus className="h-4 w-4" />
            Register for an event
          </Button>
        </div>
      )}

      {/* event switcher (only when there is a choice) */}
      {!loading && registrations.length > 1 && (
        <EventSwitcher
          registrations={registrations}
          events={events}
          activeId={activeId}
          onSelect={onSelect}
        />
      )}

      {/* working area */}
      {!loading && selected && selectedEvent && (
        <div className="space-y-5">
          {/* summary: who/what am I working on, and where do I stand */}
          <div className="space-y-4 border-y border-white/15 py-4 sm:border sm:p-5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                {/* title is already shown in the switcher when there are several registrations */}
                <h4
                  className={`break-words text-lg font-bold text-white sm:text-xl ${
                    registrations.length > 1 ? 'sr-only sm:not-sr-only' : ''
                  }`}
                >
                  {selectedEvent.title}
                </h4>
                <p className="mt-1 break-all text-sm text-white/65">{regLabel(selected)}</p>
              </div>
              <StateBadge state={selected.registrationState} />
            </div>

            {details.length > 0 && (
              <p className="break-words text-sm text-white/60">{details.join(', ')}</p>
            )}

            {/* progress */}
            <div>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="text-white">
                  {loadingDelegates
                    ? 'Loading delegates...'
                    : delegates.length
                      ? `${paidCount} of ${delegates.length} paid`
                      : 'No delegates yet'}
                </span>
                {!loadingDelegates && (
                  <span
                    className={`font-semibold ${
                      hasUnpaid
                        ? 'text-yellow-200'
                        : delegates.length
                          ? 'text-[#85c226]'
                          : 'text-white/60'
                    }`}
                  >
                    {hasUnpaid
                      ? `${unpaid.length} awaiting payment`
                      : delegates.length
                        ? 'Up to date'
                        : 'Add your first below'}
                  </span>
                )}
              </div>
              <div
                className="mt-2 h-1.5 bg-white/10"
                role="progressbar"
                aria-label="Delegates paid"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={progress}
              >
                <div
                  className="h-full bg-[#85c226] transition-all duration-500"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>

            {/* desktop pay button (mobile uses the sticky bar below) */}
            {hasUnpaid && (
              <Button
                onClick={onStartPayment}
                disabled={loadingDelegates || paying}
                className={`hidden sm:inline-flex ${primaryBtn}`}
              >
                {paying ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CreditCard className="h-4 w-4" />
                )}
                {payLabel}
              </Button>
            )}
          </div>

          {/* completed: slim, one line of context plus a quiet link */}
          {isCompleted && (
            <div className="flex items-center gap-3 border-l-4 border-[#85c226] bg-[#85c226]/10 px-3 py-2.5 sm:px-4">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[#85c226]" aria-hidden="true" />
              <p className="min-w-0 flex-1 text-sm text-white/80">
                {hasUnpaid
                  ? 'Registration completed. New delegates need payment.'
                  : 'Registration completed. New delegates are paid for separately.'}
              </p>
              <button
                type="button"
                onClick={onViewPayments}
                className="shrink-0 cursor-pointer py-2 text-sm font-medium text-[#85c226] underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85c226]"
              >
                Payments
              </button>
            </div>
          )}

          <DelegatesManager
            registrationId={selected.id}
            isIndividual={selected.registrationType === 'individual'}
            delegates={delegates}
            loadingDelegates={loadingDelegates}
            onDelegateChange={onDelegateChange}
          />
        </div>
      )}

      {/* mobile sticky pay bar: the one action that matters, always in reach */}
      {!loading && selected && hasUnpaid && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-white/15 bg-[#0b1220]/95 px-4 pt-3 backdrop-blur sm:hidden pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <Button
            onClick={onStartPayment}
            disabled={loadingDelegates || paying}
            className={`h-12 w-full text-base ${primaryBtn}`}
          >
            {paying ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <CreditCard className="h-5 w-5" />
            )}
            {payLabel}
          </Button>
        </div>
      )}
    </div>
  )
}
