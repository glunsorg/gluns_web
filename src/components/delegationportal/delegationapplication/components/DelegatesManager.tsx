import React, { useMemo, useState } from 'react'
import { Check, ChevronDown, Pencil, Plus } from 'lucide-react'
import DelegateForm from '../DelegateForm'
import { Button } from '@/components/ui/button'
import { DelegateData } from '@/types/registrationTypes'
import BulkDelegateImport from './BulkDelegateImport'

interface DelegatesManagerProps {
  registrationId?: string | number
  isIndividual?: boolean
  delegates: DelegateData[]
  loadingDelegates: boolean
  onDelegateChange: () => void
}

/** How many delegates to show before collapsing the rest. */
const VISIBLE_LIMIT = 5

const primaryBtn = 'cursor-pointer rounded-none bg-[#85c226] text-black hover:bg-[#76ae20]'
const focusRing =
  'focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#85c226]'

function normalizeDelegate(
  delegate: Partial<DelegateData> & { id?: string | number; phone?: string },
): DelegateData {
  return {
    ...delegate,
    id: delegate.id ?? '',
    fullName: delegate.fullName ?? '',
    gender: delegate.gender ?? '',
    gradeLevel: delegate.gradeLevel ?? '',
    email: delegate.email ?? '',
    phoneNumber: delegate.phoneNumber ?? delegate.phone ?? '',
  } as DelegateData
}

function PaymentStatus({ paid }: { paid: boolean }) {
  return paid ? (
    <span className="inline-flex items-center gap-1 text-sm font-medium text-[#85c226]">
      <Check className="h-4 w-4" strokeWidth={3} aria-hidden="true" />
      Paid
    </span>
  ) : (
    <span className="text-sm font-medium text-yellow-200">Awaiting payment</span>
  )
}

function DelegateRow({ delegate, onEdit }: { delegate: DelegateData; onEdit: () => void }) {
  const paid = delegate.delegateState === 'confirmed'
  const org = typeof delegate.institution === 'object' ? delegate.institution?.name : undefined
  const subtitle = [org, delegate.gradeLevel].filter(Boolean).join(', ')

  return (
    <li className="flex items-start justify-between gap-3 py-4">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-0.5">
          <p className="break-words text-base font-semibold text-white">{delegate.fullName}</p>
          <PaymentStatus paid={paid} />
          {delegate.importNeedsReview && (
            <span className="inline-flex items-center rounded-sm border border-amber-300/40 bg-amber-300/10 px-2 py-0.5 text-xs font-medium text-amber-200">
              Needs attention
            </span>
          )}
        </div>
        {delegate.importNeedsReview && delegate.importIssues ? (
          <p className="mt-1 whitespace-pre-line text-xs text-amber-200">{delegate.importIssues}</p>
        ) : null}

        {subtitle && <p className="mt-1 break-words text-sm text-white/70">{subtitle}</p>}

        {(delegate.email || delegate.phoneNumber) && (
          <div className="mt-1 flex flex-wrap gap-x-4 gap-y-0.5 text-sm text-white/60">
            {delegate.email && <span className="break-all">{delegate.email}</span>}
            {delegate.phoneNumber && <span className="break-all">{delegate.phoneNumber}</span>}
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={onEdit}
        aria-label={`Edit ${delegate.fullName || 'delegate'}`}
        className={`-my-1 -mr-2 flex h-11 shrink-0 cursor-pointer items-center gap-1.5 px-2 text-sm text-white/70 transition-colors hover:text-white ${focusRing}`}
      >
        <Pencil className="h-4 w-4" aria-hidden="true" />
        Edit
      </button>
    </li>
  )
}

export default function DelegatesManager({
  registrationId,
  isIndividual,
  delegates,
  loadingDelegates,
  onDelegateChange,
}: DelegatesManagerProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DelegateData | null>(null)
  const [showAll, setShowAll] = useState(false)
  const [importOpen, setImportOpen] = useState(false)

  const canAddDelegate = !isIndividual || delegates.length === 0
  const canImport = !isIndividual && registrationId != null

  // Unpaid delegates first: they are the ones that need attention.
  const sorted = useMemo(() => {
    const unpaid = delegates.filter((d) => d.delegateState !== 'confirmed')
    const paid = delegates.filter((d) => d.delegateState === 'confirmed')
    return [...unpaid, ...paid]
  }, [delegates])

  const visible = showAll ? sorted : sorted.slice(0, VISIBLE_LIMIT)
  const hiddenCount = sorted.length - visible.length

  const openAdd = () => {
    setEditing(null)
    setOpen(true)
  }

  const openEdit = (d: DelegateData) => {
    setEditing(normalizeDelegate(d))
    setOpen(true)
  }

  const handleClose = () => {
    setOpen(false)
    setEditing(null)
  }

  const handleSaved = async () => {
    handleClose()
    // Refresh the delegate list owned by the parent.
    await onDelegateChange()
  }

  return (
    <section aria-labelledby="delegates-heading">
      {/* heading + the one primary action */}
      <div className="flex items-center justify-between gap-3">
        <h4 id="delegates-heading" className="text-base font-semibold text-white">
          Delegates
          {!loadingDelegates && delegates.length > 0 && (
            <span className="ml-2 font-normal text-white/60">{delegates.length}</span>
          )}
        </h4>

        {canAddDelegate && delegates.length > 0 && (
          <Button
            type="button"
            disabled={loadingDelegates}
            onClick={openAdd}
            className={primaryBtn}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add delegate
          </Button>
        )}
      </div>

      {/* list states */}
      <div className="mt-3">
        {loadingDelegates ? (
          <div className="divide-y divide-white/15 border-y border-white/15" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="space-y-2 py-4">
                <div className="h-4 w-2/5 animate-pulse bg-white/10" />
                <div className="h-3 w-3/5 animate-pulse bg-white/5" />
              </div>
            ))}
          </div>
        ) : delegates.length === 0 ? (
          <div className="border border-dashed border-white/20 px-4 py-8 text-center">
            <p className="text-base font-semibold text-white">No delegates yet</p>
            <p className="mx-auto mt-1 max-w-sm text-sm text-white/65">
              Add a delegate to include them in this registration.
            </p>
            {canAddDelegate && (
              <Button
                type="button"
                onClick={openAdd}
                className={`mt-5 w-full sm:w-auto ${primaryBtn}`}
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Add delegate
              </Button>
            )}
          </div>
        ) : (
          <>
            <ul className="divide-y divide-white/15 border-y border-white/15">
              {visible.map((d, index) => (
                <DelegateRow key={d.id ?? index} delegate={d} onEdit={() => openEdit(d)} />
              ))}
            </ul>

            {sorted.length > VISIBLE_LIMIT && (
              <button
                type="button"
                onClick={() => setShowAll((v) => !v)}
                aria-expanded={showAll}
                className={`mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-1.5 text-sm font-medium text-[#85c226] hover:underline underline-offset-4 ${focusRing}`}
              >
                {showAll ? 'Show fewer' : `Show ${hiddenCount} more`}
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${showAll ? 'rotate-180' : ''}`}
                  aria-hidden="true"
                />
              </button>
            )}
          </>
        )}
      </div>

      {isIndividual && delegates.length > 0 && (
        <p className="mt-3 text-sm text-white/65">
          Individual registrations include one delegate. You can edit their details.
        </p>
      )}

      {/* bulk import: out of the way until asked for */}
      {canImport && !loadingDelegates && (
        <div className="mt-5 border-t border-white/15">
          <button
            type="button"
            onClick={() => setImportOpen((v) => !v)}
            aria-expanded={importOpen}
            aria-controls="bulk-import-panel"
            className={`flex h-12 w-full cursor-pointer items-center justify-between gap-3 text-left text-sm font-medium text-white ${focusRing}`}
          >
            <span>Adding many delegates? Import from a file</span>
            <ChevronDown
              className={`h-4 w-4 shrink-0 text-white/60 transition-transform ${
                importOpen ? 'rotate-180' : ''
              }`}
              aria-hidden="true"
            />
          </button>
          {importOpen && (
            <div id="bulk-import-panel" className="pb-2">
              <BulkDelegateImport registrationId={registrationId} onImported={onDelegateChange} />
            </div>
          )}
        </div>
      )}

      <DelegateForm
        open={open}
        delegate={editing}
        onClose={handleClose}
        onSaved={handleSaved}
        registrationId={registrationId}
        isIndividual={isIndividual}
      />
    </section>
  )
}
