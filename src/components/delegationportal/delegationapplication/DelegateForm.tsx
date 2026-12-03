/* eslint-disable @typescript-eslint/no-explicit-any */
'use client'
import { useEffect, useMemo, useState } from 'react'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useAuthStore } from '@/app/store/authStore'
import { AlertCircle, Check, Loader2 } from 'lucide-react'
import { DelegateData } from '@/types/registrationTypes'

type Props = {
  open: boolean
  delegate: DelegateData | null
  onClose: () => void
  onSaved: (delegate: DelegateData) => void
  registrationId?: string | number | null
  batchId?: string | number | null
  isIndividual?: boolean
}

type Option = {
  id: string | number
  name: string
  organ?: unknown
  maxCapacity?: number | null
  remainingCapacity?: number | null
}

type Step = 'details' | 'placement'
type FieldKey = 'fullName' | 'email' | 'phoneNumber' | 'gender' | 'gradeLevel'

function relationshipId(value: unknown): string {
  if (typeof value === 'object' && value !== null && 'id' in value) {
    return String(value.id)
  }

  return value == null ? '' : String(value)
}

/* ---------- styling ---------- */

const inputClass =
  'h-12 w-full rounded-none border border-[#104179]/30 bg-white px-3 text-base text-[#104179] placeholder:text-[#104179]/40 focus-visible:border-[#85c226] focus-visible:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85c226] disabled:opacity-60 read-only:bg-[#104179]/5'
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85c226]'
const primaryBtn =
  'h-11 flex-1 cursor-pointer rounded-none bg-[#85c226] px-6 font-semibold text-black hover:bg-[#76ae20] disabled:cursor-not-allowed disabled:opacity-50 sm:flex-none'
const secondaryBtn =
  'h-11 flex-1 cursor-pointer rounded-none border border-[#104179]/30 bg-transparent px-6 font-semibold text-[#104179] hover:bg-[#104179]/5 sm:flex-none'

const GRADES = Array.from({ length: 12 }, (_, i) => `Grade ${i + 1}`)
const SEARCH_THRESHOLD = 8

/* ---------- small pieces ---------- */

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="text-sm font-medium text-[#104179]">
        {label}
      </Label>
      {children}
      {hint && !error && <p className="text-xs text-[#104179]/65">{hint}</p>}
      {error && (
        <p id={`${id}-error`} className="text-sm text-red-700">
          {error}
        </p>
      )}
    </div>
  )
}

type PickerOption = { id: string; label: string; detail?: string; unavailable?: boolean }

/** A list of tappable rows. Replaces a native select for choices that need context. */
function OptionList({
  name,
  legend,
  options,
  value,
  onChange,
  disabled,
  searchLabel,
}: {
  name: string
  legend: string
  options: PickerOption[]
  value: string
  onChange: (id: string) => void
  disabled?: boolean
  searchLabel?: string
}) {
  const [query, setQuery] = useState('')
  const searchable = options.length > SEARCH_THRESHOLD
  const shown = searchable
    ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
    : options

  return (
    <fieldset className="space-y-3">
      <legend className="sr-only">{legend}</legend>

      {searchable && (
        <Input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchLabel || 'Search'}
          aria-label={searchLabel || 'Search'}
          className={inputClass}
        />
      )}

      <div role="radiogroup" aria-label={legend} className="space-y-2">
        {shown.map((o) => {
          const selected = value === o.id
          const blocked = disabled || (o.unavailable && !selected)
          return (
            <label
              key={o.id}
              className={`relative block ${blocked ? 'cursor-not-allowed' : 'cursor-pointer'}`}
            >
              <input
                type="radio"
                name={name}
                value={o.id}
                checked={selected}
                disabled={blocked}
                onChange={() => onChange(o.id)}
                className="peer sr-only"
              />
              <div
                className={`flex min-h-[3.25rem] items-center gap-3 border px-4 py-2.5 transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#85c226] ${
                  selected
                    ? 'border-[#85c226] bg-[#85c226]/10'
                    : blocked
                      ? 'border-[#104179]/15 opacity-60'
                      : 'border-[#104179]/25 hover:border-[#104179]/60'
                }`}
              >
                <div className="min-w-0 flex-1">
                  <p className="break-words text-sm font-semibold text-[#104179]">{o.label}</p>
                  {o.detail && (
                    <p
                      className={`mt-0.5 text-xs ${
                        o.unavailable ? 'text-red-700' : 'text-[#104179]/65'
                      }`}
                    >
                      {o.detail}
                    </p>
                  )}
                </div>
                {selected && (
                  <Check
                    className="h-5 w-5 shrink-0 text-[#4d7a0d]"
                    strokeWidth={3}
                    aria-hidden="true"
                  />
                )}
              </div>
            </label>
          )
        })}

        {shown.length === 0 && (
          <p className="py-3 text-sm text-[#104179]/65">Nothing matches your search.</p>
        )}
      </div>
    </fieldset>
  )
}

function OptionsSkeleton() {
  return (
    <div className="space-y-2" aria-busy="true">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="h-[3.25rem] animate-pulse border border-[#104179]/10 bg-[#104179]/5"
        />
      ))}
    </div>
  )
}

/* ---------- main ---------- */

export default function DelegateForm({
  open,
  delegate,
  onClose,
  onSaved,
  registrationId,
  batchId,
  isIndividual,
}: Props) {
  const { setUser, user } = useAuthStore()
  const [saving, setSaving] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<FieldKey, string>>>({})
  const [step, setStep] = useState<Step>('details')
  const [changingOrgan, setChangingOrgan] = useState(false)

  const [formData, setFormData] = useState({
    fullName: '',
    gender: '',
    gradeLevel: '',
    email: '',
    phoneNumber: '',
    organ: '',
    committee: '',
  })
  const [organs, setOrgans] = useState<Option[]>([])
  // Every available committee for the event. The list shown in the form is
  // filtered from this by the selected organ (see `committees` below).
  const [allCommittees, setAllCommittees] = useState<Option[]>([])
  const [loadingOptions, setLoadingOptions] = useState(false)
  const [optionsError, setOptionsError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const committees = useMemo(
    () => allCommittees.filter((c) => relationshipId(c.organ) === String(formData.organ)),
    [allCommittees, formData.organ],
  )

  // Confirmed (paid) delegates keep their organ and committee.
  const placementLocked = delegate?.delegateState === 'confirmed'
  const hasPlacementStep = !placementLocked

  const selectedOrgan = organs.find((o) => String(o.id) === formData.organ)
  const selectedCommittee = allCommittees.find((c) => String(c.id) === formData.committee)

  useEffect(() => {
    if (open) {
      if (delegate) {
        setFormData({
          fullName: delegate.fullName ?? '',
          gender: delegate.gender ?? '',
          gradeLevel: delegate.gradeLevel ?? '',
          email: delegate.email ?? '',
          phoneNumber: delegate.phoneNumber ?? (delegate as any).phone ?? '',
          organ: relationshipId(delegate.organ),
          committee: relationshipId(delegate.committee),
        })
      } else {
        setFormData({
          fullName: isIndividual ? (user?.fullName ?? '') : '',
          gender: '',
          gradeLevel: '',
          email: isIndividual ? (user?.email ?? '') : '',
          phoneNumber: '',
          organ: '',
          committee: '',
        })
      }
      setFormError(null)
      setFieldErrors({})
      setStep('details')
      setChangingOrgan(false)
    }
  }, [delegate, open, registrationId, isIndividual, user?.fullName, user?.email])

  // Load organs and committees ONCE when the dialog opens. Picking an organ
  // then just filters the committees locally, so there is no second request
  // that can fail, arrive late, or overwrite the list.
  useEffect(() => {
    if (!open) return

    let cancelled = false

    const loadOptions = async () => {
      setLoadingOptions(true)
      setOptionsError(null)
      try {
        const response = await fetch(
          `/api/delegate-options?registrationId=${encodeURIComponent(String(registrationId ?? ''))}&delegateId=${encodeURIComponent(String(delegate?.id ?? ''))}`,
          { cache: 'no-store' },
        )
        const data = await response.json()
        if (!response.ok) throw new Error(data.message || 'Failed to load organ options')
        if (cancelled) return
        setOrgans(data.organs ?? [])
        setAllCommittees(data.committees ?? [])
      } catch (err) {
        if (!cancelled) {
          setOptionsError(err instanceof Error ? err.message : 'Failed to load organ options')
        }
      } finally {
        if (!cancelled) setLoadingOptions(false)
      }
    }

    loadOptions()

    return () => {
      cancelled = true
    }
  }, [delegate, open, registrationId, reloadKey])

  /* ---------- handlers ---------- */

  const setField = (key: keyof typeof formData, value: string) => {
    setFormData((prev) => ({ ...prev, [key]: value }))
    setFormError(null)
    if (key in fieldErrors) setFieldErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) =>
    setField(e.target.name as keyof typeof formData, e.target.value)

  const validateDetails = () => {
    const errs: Partial<Record<FieldKey, string>> = {}
    if (!formData.fullName.trim()) errs.fullName = 'Enter the delegate’s full name.'
    if (!formData.email.trim()) errs.email = 'Enter an email address.'
    else if (!/^\S+@\S+\.\S+$/.test(formData.email.trim()))
      errs.email = 'Enter a valid email address.'
    if (formData.phoneNumber.replace(/\D/g, '').length < 7)
      errs.phoneNumber = 'Enter a valid phone number.'
    if (!formData.gender) errs.gender = 'Choose a gender.'
    if (!formData.gradeLevel) errs.gradeLevel = 'Choose a grade level.'
    return errs
  }

  const validatePlacement = () => {
    if (!hasPlacementStep) return null
    if (!formData.organ) return 'Choose an organ.'
    if (committees.length > 0 && !formData.committee) return 'Choose a committee.'
    return null
  }

  const showDetailErrors = (errs: Partial<Record<FieldKey, string>>) => {
    setFieldErrors(errs)
    setFormError(null)
    setStep('details')
    const first = (['fullName', 'email', 'phoneNumber', 'gender', 'gradeLevel'] as FieldKey[]).find(
      (k) => errs[k],
    )
    if (first) setTimeout(() => document.getElementById(first)?.focus(), 0)
  }

  const goToPlacement = () => {
    const errs = validateDetails()
    if (Object.keys(errs).length > 0) {
      showDetailErrors(errs)
      return
    }
    setFormError(null)
    setStep('placement')
  }

  const save = async () => {
    setFormError(null)

    const errs = validateDetails()
    if (Object.keys(errs).length > 0) {
      showDetailErrors(errs)
      return
    }

    const placementError = validatePlacement()
    if (placementError) {
      setStep('placement')
      setFormError(placementError)
      return
    }

    setSaving(true)

    try {
      const method = delegate?.id ? 'PATCH' : 'POST'
      const url = delegate?.id ? `/api/teacher/delegates/${delegate.id}` : '/api/teacher/delegates'

      if (!delegate?.id && registrationId == null) {
        throw new Error('Registration ID is missing')
      }

      const bodyToSend = {
        ...formData,
        ...(registrationId != null ? { registration: Number(registrationId) } : {}),
        ...(batchId != null ? { batch: Number(batchId) } : {}),
        ...(formData.organ ? { organ: Number(formData.organ) } : { organ: null }),
        ...(formData.committee ? { committee: Number(formData.committee) } : { committee: null }),
      }

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(bodyToSend),
      })

      if (res.status === 401) {
        setUser(null)
        return
      }

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Failed to save delegate')
      }

      onSaved(data)
    } catch (err: any) {
      setFormError(err.message || 'Failed to save delegate')
    } finally {
      setSaving(false)
    }
  }

  // Editing someone who already has a placement can be saved straight from step 1.
  const canSaveFromDetails = !hasPlacementStep || (!!delegate && !!formData.organ)
  const showContinue = step === 'details' && !canSaveFromDetails

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (showContinue) goToPlacement()
    else save()
  }

  const gradeClass = fieldErrors.gradeLevel ? 'border-red-600' : ''

  /* ---------- render ---------- */

  return (
    <Dialog open={open} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="!flex h-[100dvh] max-h-[100dvh] w-full max-w-full flex-col gap-0 overflow-hidden rounded-none border-0 p-0 sm:h-auto sm:max-h-[90vh] sm:max-w-xl sm:border-2 sm:border-[#104179]/20">
        <form onSubmit={handleSubmit} noValidate className="flex min-h-0 flex-1 flex-col">
          {/* header */}
          <div className="shrink-0 border-b-4 border-[#85c226] bg-[#07131f] px-4 py-4 pr-12 sm:px-6">
            <DialogTitle className="text-lg font-semibold text-white sm:text-xl">
              {delegate ? 'Edit delegate' : 'Add delegate'}
            </DialogTitle>
            <DialogDescription className="mt-0.5 text-sm text-white/70">
              {hasPlacementStep
                ? 'Enter their details, then choose where they will sit.'
                : 'Update this delegate’s details.'}
            </DialogDescription>
          </div>

          {/* step tabs */}
          {hasPlacementStep && (
            <div
              role="tablist"
              aria-label="Form steps"
              className="grid shrink-0 grid-cols-2 border-b border-[#104179]/15"
            >
              {(
                [
                  { id: 'details', label: '1. Details' },
                  { id: 'placement', label: '2. Organ and committee' },
                ] as { id: Step; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={step === t.id}
                  onClick={() => (t.id === 'placement' ? goToPlacement() : setStep('details'))}
                  className={`h-12 cursor-pointer px-2 text-sm font-medium transition-colors ${focusRing} ${
                    step === t.id
                      ? 'border-b-2 border-[#85c226] text-[#104179]'
                      : 'border-b-2 border-transparent text-[#104179]/55 hover:text-[#104179]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}

          {/* body */}
          <div className="min-h-0 flex-1 overflow-y-auto px-4 py-5 sm:px-6">
            {step === 'details' && (
              <div className="space-y-5">
                <Field
                  id="fullName"
                  label="Full name"
                  error={fieldErrors.fullName}
                  hint={isIndividual ? 'Taken from your account.' : undefined}
                >
                  <Input
                    id="fullName"
                    name="fullName"
                    value={formData.fullName}
                    readOnly={isIndividual}
                    onChange={handleChange}
                    autoComplete="off"
                    disabled={saving}
                    aria-invalid={!!fieldErrors.fullName}
                    aria-describedby={fieldErrors.fullName ? 'fullName-error' : undefined}
                    className={`${inputClass} ${fieldErrors.fullName ? 'border-red-600' : ''}`}
                  />
                </Field>

                <Field
                  id="email"
                  label="Email address"
                  error={fieldErrors.email}
                  hint={isIndividual ? 'Taken from your account.' : undefined}
                >
                  <Input
                    id="email"
                    name="email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    autoComplete="off"
                    value={formData.email}
                    readOnly={isIndividual}
                    onChange={handleChange}
                    disabled={saving}
                    aria-invalid={!!fieldErrors.email}
                    aria-describedby={fieldErrors.email ? 'email-error' : undefined}
                    className={`${inputClass} ${fieldErrors.email ? 'border-red-600' : ''}`}
                  />
                </Field>

                <Field id="phoneNumber" label="Phone number" error={fieldErrors.phoneNumber}>
                  <Input
                    id="phoneNumber"
                    name="phoneNumber"
                    type="tel"
                    inputMode="tel"
                    autoComplete="off"
                    value={formData.phoneNumber}
                    onChange={handleChange}
                    disabled={saving}
                    aria-invalid={!!fieldErrors.phoneNumber}
                    aria-describedby={fieldErrors.phoneNumber ? 'phoneNumber-error' : undefined}
                    className={`${inputClass} ${fieldErrors.phoneNumber ? 'border-red-600' : ''}`}
                  />
                </Field>

                <div className="space-y-1.5">
                  <p id="gender-label" className="text-sm font-medium text-[#104179]">
                    Gender
                  </p>
                  <div
                    id="gender"
                    role="radiogroup"
                    aria-labelledby="gender-label"
                    tabIndex={-1}
                    className="grid grid-cols-2 gap-2"
                  >
                    {[
                      { value: 'male', label: 'Male' },
                      { value: 'female', label: 'Female' },
                    ].map((g) => {
                      const selected = formData.gender === g.value
                      return (
                        <label key={g.value} className="relative block cursor-pointer">
                          <input
                            type="radio"
                            name="gender"
                            value={g.value}
                            checked={selected}
                            disabled={saving}
                            onChange={() => setField('gender', g.value)}
                            className="peer sr-only"
                          />
                          <div
                            className={`flex h-12 items-center justify-center gap-2 border text-sm font-medium text-[#104179] transition-colors peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#85c226] ${
                              selected
                                ? 'border-[#85c226] bg-[#85c226]/10'
                                : fieldErrors.gender
                                  ? 'border-red-600'
                                  : 'border-[#104179]/30 hover:border-[#104179]/60'
                            }`}
                          >
                            {selected && (
                              <Check
                                className="h-4 w-4 text-[#4d7a0d]"
                                strokeWidth={3}
                                aria-hidden="true"
                              />
                            )}
                            {g.label}
                          </div>
                        </label>
                      )
                    })}
                  </div>
                  {fieldErrors.gender && (
                    <p className="text-sm text-red-700">{fieldErrors.gender}</p>
                  )}
                </div>

                <Field id="gradeLevel" label="Grade level" error={fieldErrors.gradeLevel}>
                  <select
                    id="gradeLevel"
                    name="gradeLevel"
                    value={formData.gradeLevel}
                    onChange={(e) => setField('gradeLevel', e.target.value)}
                    disabled={saving}
                    aria-invalid={!!fieldErrors.gradeLevel}
                    aria-describedby={fieldErrors.gradeLevel ? 'gradeLevel-error' : undefined}
                    className={`${inputClass} ${gradeClass} focus:outline-none`}
                  >
                    <option value="" disabled>
                      Select grade level
                    </option>
                    {GRADES.map((grade) => (
                      <option key={grade} value={grade}>
                        {grade}
                      </option>
                    ))}
                  </select>
                </Field>

                {placementLocked && (
                  <div className="border-l-4 border-[#104179]/40 py-1 pl-4">
                    <p className="text-sm font-medium text-[#104179]">
                      Organ and committee are locked
                    </p>
                    {(selectedOrgan || selectedCommittee) && (
                      <p className="mt-1 break-words text-sm text-[#104179]/80">
                        {[selectedOrgan?.name, selectedCommittee?.name].filter(Boolean).join(', ')}
                      </p>
                    )}
                    <p className="mt-1 text-sm text-[#104179]/65">
                      This delegate is confirmed. Contact the secretariat to change their placement.
                    </p>
                  </div>
                )}
              </div>
            )}

            {step === 'placement' && hasPlacementStep && (
              <div className="space-y-6">
                {formData.fullName.trim() && (
                  <p className="break-words text-sm text-[#104179]/70">
                    Placing{' '}
                    <span className="font-semibold text-[#104179]">{formData.fullName.trim()}</span>
                  </p>
                )}

                {optionsError ? (
                  <div className="space-y-3">
                    <p className="text-sm text-red-700">{optionsError}</p>
                    <Button
                      type="button"
                      onClick={() => setReloadKey((k) => k + 1)}
                      className={`${secondaryBtn} w-full sm:w-auto`}
                    >
                      Try again
                    </Button>
                  </div>
                ) : (
                  <>
                    {/* 1. organ */}
                    <section aria-labelledby="organ-heading" className="space-y-3">
                      <div className="flex items-center justify-between gap-3">
                        <h5 id="organ-heading" className="text-sm font-semibold text-[#104179]">
                          Organ
                        </h5>
                        {selectedOrgan && !changingOrgan && (
                          <button
                            type="button"
                            onClick={() => setChangingOrgan(true)}
                            disabled={saving}
                            className={`-my-2 h-10 cursor-pointer px-1 text-sm font-medium text-[#4d7a0d] underline-offset-4 hover:underline ${focusRing}`}
                          >
                            Change
                          </button>
                        )}
                      </div>

                      {loadingOptions ? (
                        <OptionsSkeleton />
                      ) : selectedOrgan && !changingOrgan ? (
                        <div className="flex min-h-[3.25rem] items-center gap-3 border border-[#85c226] bg-[#85c226]/10 px-4 py-2.5">
                          <p className="min-w-0 flex-1 break-words text-sm font-semibold text-[#104179]">
                            {selectedOrgan.name}
                          </p>
                          <Check
                            className="h-5 w-5 shrink-0 text-[#4d7a0d]"
                            strokeWidth={3}
                            aria-hidden="true"
                          />
                        </div>
                      ) : organs.length === 0 ? (
                        <p className="text-sm text-[#104179]/65">
                          No organs are available for this event yet.
                        </p>
                      ) : (
                        <OptionList
                          name="organ"
                          legend="Organ"
                          searchLabel="Search organs"
                          value={formData.organ}
                          disabled={saving}
                          options={organs.map((o) => ({ id: String(o.id), label: o.name }))}
                          onChange={(organ) => {
                            setFormData((prev) => ({ ...prev, organ, committee: '' }))
                            setFormError(null)
                            setChangingOrgan(false)
                          }}
                        />
                      )}
                    </section>

                    {/* 2. committee: only after an organ is chosen */}
                    {formData.organ && !loadingOptions && (
                      <section aria-labelledby="committee-heading" className="space-y-3">
                        <h5 id="committee-heading" className="text-sm font-semibold text-[#104179]">
                          Committee
                        </h5>

                        {committees.length === 0 ? (
                          <p className="text-sm text-[#104179]/65">
                            This organ has no committees to choose from. You can save without one.
                          </p>
                        ) : (
                          <OptionList
                            name="committee"
                            legend="Committee"
                            searchLabel="Search committees"
                            value={formData.committee}
                            disabled={saving}
                            options={committees.map((c) => {
                              const full = c.maxCapacity != null && (c.remainingCapacity ?? 0) <= 0
                              return {
                                id: String(c.id),
                                label: c.name,
                                unavailable: full,
                                detail: full
                                  ? 'Full'
                                  : c.maxCapacity != null
                                    ? `${c.remainingCapacity} of ${c.maxCapacity} places left`
                                    : 'No capacity limit',
                              }
                            })}
                            onChange={(committee) => setField('committee', committee)}
                          />
                        )}
                      </section>
                    )}
                  </>
                )}
              </div>
            )}
          </div>

          {/* error stays visible above the actions, even when the form is scrolled */}
          {formError && (
            <div
              role="alert"
              className="flex shrink-0 items-start gap-3 border-t border-red-300 border-l-4 border-l-red-600 bg-red-50 px-4 py-3 sm:px-6"
            >
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-700" aria-hidden="true" />
              <p className="min-w-0 flex-1 break-words text-sm text-red-800">{formError}</p>
            </div>
          )}

          {/* actions */}
          <div className="flex shrink-0 gap-3 border-t border-[#104179]/15 bg-white px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] sm:justify-end sm:px-6 sm:pb-3">
            <Button
              type="button"
              onClick={step === 'placement' ? () => setStep('details') : onClose}
              disabled={saving}
              className={secondaryBtn}
            >
              {step === 'placement' ? 'Back' : 'Cancel'}
            </Button>
            <Button
              type="submit"
              disabled={saving || (step === 'placement' && loadingOptions)}
              className={primaryBtn}
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Saving...
                </>
              ) : showContinue ? (
                'Continue'
              ) : delegate ? (
                'Save changes'
              ) : (
                'Add delegate'
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
