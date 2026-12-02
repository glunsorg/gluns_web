import React, { useState } from 'react'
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

export default function DelegatesManager({
  registrationId,
  isIndividual,
  delegates,
  loadingDelegates,
  onDelegateChange,
}: DelegatesManagerProps) {
  const [open, setOpen] = useState(false)
  const [editing, setEditing] = useState<DelegateData | null>(null)

  const canAddDelegate = !isIndividual || delegates.length === 0

  function normalizeDelegate(
    delegate: Partial<DelegateData> & { id?: string | number },
  ): DelegateData {
    return {
      ...delegate,
      id: delegate.id ?? '',
      fullName: delegate.fullName ?? '',
      gender: delegate.gender ?? '',
      gradeLevel: delegate.gradeLevel ?? '',
      email: delegate.email ?? '',
      phoneNumber: delegate.phoneNumber ?? '',
    } as DelegateData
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
    <div>
      <div className="space-y-2">
        {loadingDelegates ? (
          <div className="p-4 text-sm text-white/70">Loading delegates...</div>
        ) : delegates.length === 0 ? (
          <div className="rounded-xl border border-white/15 bg-white/5 p-4 text-sm text-white/70">
            No delegates added yet. Click Add delegate to register your first delegate.
          </div>
        ) : (
          delegates.map((d, index) => (
            <div key={d.id ?? index} className="flex items-center justify-between p-2">
              <div>
                <div className="flex items-center gap-2 text-sm text-white">
                  {d.fullName}
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                      d.delegateState === 'confirmed'
                        ? 'bg-[#85c226]/20 text-[#85c226]'
                        : 'bg-yellow-400/20 text-yellow-300'
                    }`}
                  >
                    {d.delegateState === 'confirmed' ? 'Paid' : 'Awaiting payment'}
                  </span>
                </div>

                <div className="text-xs text-white/70">
                  {[
                    typeof d.institution === 'object' ? d.institution?.name : undefined,
                    d.gradeLevel,
                    d.email,
                    d.phoneNumber,
                  ]
                    .filter(Boolean)
                    .join(' • ')}
                </div>
              </div>

              <div className="flex gap-2">
                <Button
                  variant="secondary"
                  onClick={() => {
                    setEditing(normalizeDelegate(d))
                    setOpen(true)
                  }}
                >
                  Edit
                </Button>
              </div>
            </div>
          ))
        )}
      </div>

      {canAddDelegate && (
        <div className="mt-3">
          <Button
            disabled={loadingDelegates}
            onClick={() => {
              setEditing(null)
              setOpen(true)
            }}
          >
            Add delegate
          </Button>
        </div>
      )}

      {isIndividual && delegates.length > 0 && (
        <p className="mt-3 text-sm text-white/70">
          Individual registration allows only one delegate. You can edit your existing details.
        </p>
      )}

      {!isIndividual && registrationId != null && (
        <div className="mt-5">
          <BulkDelegateImport registrationId={registrationId} onImported={onDelegateChange} />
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
    </div>
  )
}
