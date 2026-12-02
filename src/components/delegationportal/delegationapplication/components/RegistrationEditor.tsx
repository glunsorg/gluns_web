/* eslint-disable @typescript-eslint/no-explicit-any */
import React, { useEffect, useState } from 'react'
import { EventOption, InstitutionOption } from './DelegationFormStep'
import DelegationFormStep from './DelegationFormStep'
import { EMPTY_REGISTRATION } from '@/lib/registration'
import { apiFetch } from '@/app/utils/apiFetch'

interface Props {
  registrationId?: string | number | null
  initialEventId?: string | number | null
  events: EventOption[]
  institutions: InstitutionOption[]
  isDelegateAccount?: boolean
  registeredBy: string
  registrationType: 'individual' | 'institution'
  onSaved: (reg: any) => void
}

type ToastData = {
  type: 'success' | 'error'
  title: string
  message?: string
} | null

const TOAST_DURATION = 4000

function SaveToast({ toast, onClose }: { toast: ToastData; onClose: () => void }) {
  const [visible, setVisible] = useState(false)

  const dismiss = () => {
    setVisible(false)
    setTimeout(onClose, 300) // wait for exit animation
  }

  useEffect(() => {
    if (!toast) return
    const show = requestAnimationFrame(() => setVisible(true))
    const timer = setTimeout(dismiss, TOAST_DURATION)
    return () => {
      cancelAnimationFrame(show)
      clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [toast])

  if (!toast) return null

  const isSuccess = toast.type === 'success'
  const styles = isSuccess
    ? { iconWrap: 'bg-emerald-100 text-emerald-600', bar: 'bg-emerald-500' }
    : { iconWrap: 'bg-red-100 text-red-600', bar: 'bg-red-500' }

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed right-4 top-4 z-50 w-full max-w-sm"
    >
      <div
        role={isSuccess ? 'status' : 'alert'}
        className={`pointer-events-auto relative overflow-hidden rounded-xl border border-gray-200 bg-white shadow-lg ring-1 ring-black/5 transition-all duration-300 ease-out ${
          visible ? 'translate-x-0 opacity-100' : 'translate-x-8 opacity-0'
        }`}
      >
        <div className="flex items-start gap-3 p-4">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${styles.iconWrap}`}
          >
            {isSuccess ? (
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
            ) : (
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.5}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z"
                />
              </svg>
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-gray-900">{toast.title}</p>
            {toast.message && <p className="mt-0.5 text-sm text-gray-600">{toast.message}</p>}
          </div>

          <button
            type="button"
            onClick={dismiss}
            aria-label="Dismiss notification"
            className="-mr-1 -mt-1 rounded-md p-1 text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600"
          >
            <svg
              className="h-4 w-4"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={2}
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* countdown bar */}
        <div className="h-1 w-full bg-gray-100">
          <div
            className={`h-full ${styles.bar} transition-[width] ease-linear`}
            style={{
              width: visible ? '0%' : '100%',
              transitionDuration: visible ? `${TOAST_DURATION}ms` : '0ms',
            }}
          />
        </div>
      </div>
    </div>
  )
}

export default function RegistrationEditor({
  registrationId,
  initialEventId,
  events,
  institutions,
  registeredBy,
  isDelegateAccount,
  registrationType,
  onSaved,
}: Props) {
  const [registration, setRegistration] = useState<any>({
    ...EMPTY_REGISTRATION,
    event: initialEventId ?? '',
  })
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const [loading, setLoading] = useState(false)
  const [saving, setSaving] = useState(false)
  const [toast, setToast] = useState<ToastData>(null)

  useEffect(() => {
    if (!registrationId) {
      setRegistration((current: any) => ({
        ...current,
        event: initialEventId ?? current.event ?? '',
      }))
      return
    }
    setLoading(true)
    apiFetch(`/api/registrations/${registrationId}`)
      .then((res) => res.json())
      .then((data) => setRegistration(data))
      .catch((err) => console.error(err))
      .finally(() => setLoading(false))
  }, [registrationId, initialEventId])

  const handleSave = async () => {
    setSaving(true)
    try {
      const res = await apiFetch(
        `/api/registrations${registrationId ? `/${registrationId}` : ''}`,
        {
          method: registrationId ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(registration),
        },
      )
      if (!res.ok) {
        const err = await res.json().catch(() => ({}))
        throw new Error(err.message || 'Failed to save')
      }

      const data = await res.json()
      setRegistration(data)
      onSaved(data)
      setToast({
        type: 'success',
        title: 'Registration saved',
        message: 'Your changes have been saved successfully.',
      })
    } catch (err: any) {
      console.error(err)
      setToast({
        type: 'error',
        title: 'Could not save registration',
        message: err?.message || 'Something went wrong. Please try again.',
      })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      <SaveToast toast={toast} onClose={() => setToast(null)} />
      <DelegationFormStep
        formData={registration}
        setFormData={setRegistration}
        handleSave={handleSave}
        saving={saving}
        events={events}
        institutions={institutions}
        selectedEventId={String(registration?.event || '')}
        selectedInstitutionId={String(registration?.institution || '')}
        isDelegateAccount={isDelegateAccount}
        registeredBy={registeredBy}
        registrationType={registrationType}
        onEventChange={(id) => setRegistration((r: any) => ({ ...r, event: id }))}
      />
    </div>
  )
}
