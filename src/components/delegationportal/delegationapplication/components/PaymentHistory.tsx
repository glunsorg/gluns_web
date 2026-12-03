'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronRight, Download, X } from 'lucide-react'

type Delegate = {
  id: string
  fullName: string
  email?: string | null
  delegateState: string
}

type Receipt = {
  id: string
  receiptNumber: string
  amount: number
  currency: string
  paymentMethod: string
  transactionReference?: string | null
  issuedAt: string
  registration: {
    id: string
    registrationNumber: string
    event: {
      id: string
      name?: string | null
      title?: string | null
    } | null
  } | null
  delegates: Delegate[]
  pdfUrl: string | null
}

function formatAmount(receipt: Receipt) {
  try {
    return new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency: receipt.currency,
    }).format(receipt.amount)
  } catch {
    return `${receipt.currency} ${receipt.amount.toFixed(2)}`
  }
}

function formatDate(date: string) {
  return new Date(date).toLocaleDateString(undefined, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
}

function getEventName(receipt: Receipt) {
  return receipt.registration?.event?.title || receipt.registration?.event?.name || 'Event'
}

function delegateStateColor(state: string) {
  if (state === 'confirmed') return 'text-green-700'
  if (state === 'cancelled') return 'text-red-700'
  return 'text-yellow-700'
}

export default function PaymentHistory() {
  const [receipts, setReceipts] = useState<Receipt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null)

  const lastTriggerRef = useRef<HTMLElement | null>(null)
  const closeButtonRef = useRef<HTMLButtonElement | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    async function loadReceipts() {
      try {
        const response = await fetch('/api/receipts', {
          credentials: 'include',
          cache: 'no-store',
          signal: controller.signal,
        })

        if (!response.ok) {
          throw new Error(
            response.status === 401
              ? 'Please sign in to view your payment history.'
              : 'Unable to load payment history.',
          )
        }

        const data = await response.json()
        setReceipts(data.docs ?? [])
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return
        }

        setError(err instanceof Error ? err.message : 'Something went wrong.')
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    void loadReceipts()

    return () => controller.abort()
  }, [])

  // While the panel is open: close on Escape, lock page scroll, move focus in.
  useEffect(() => {
    if (!selectedReceipt) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setSelectedReceipt(null)
      }
    }

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKeyDown)
    closeButtonRef.current?.focus()

    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleKeyDown)
      lastTriggerRef.current?.focus()
    }
  }, [selectedReceipt])

  function openReceipt(receipt: Receipt, trigger: HTMLElement) {
    lastTriggerRef.current = trigger
    setSelectedReceipt(receipt)
  }

  if (loading) {
    return (
      <div className="px-4 py-16 text-center text-sm text-gray-500">Loading payment history...</div>
    )
  }

  if (error) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div role="alert" className="border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      </div>
    )
  }

  return (
    <section className="min-h-screen bg-gray-50">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        <header className="mb-6 sm:mb-8">
          <h1 className="text-2xl font-bold uppercase text-gray-900 sm:text-3xl">
            Payment History
          </h1>
          <p className="mt-1 text-sm text-gray-600">
            {receipts.length === 0
              ? 'Your receipts will appear here.'
              : `${receipts.length} ${receipts.length === 1 ? 'receipt' : 'receipts'}`}
          </p>
        </header>

        {receipts.length === 0 ? (
          <div className="border border-gray-200 bg-white px-6 py-16 text-center">
            <h2 className="text-base font-semibold text-gray-900">No receipts yet</h2>
            <p className="mx-auto mt-2 max-w-sm text-sm text-gray-500">
              Receipts are issued once your payment has been processed.
            </p>
          </div>
        ) : (
          <div className="border border-gray-200 bg-white">
            {/* Column headings: desktop only */}
            <div className="hidden grid-cols-[7rem_9rem_1fr_9rem_1rem] gap-4 border-b border-gray-200 px-5 py-3 text-xs font-medium text-gray-500 md:grid">
              <span>Date</span>
              <span>Receipt</span>
              <span>Event</span>
              <span className="text-right">Amount</span>
              <span />
            </div>

            <ul className="divide-y divide-gray-200">
              {receipts.map((receipt) => (
                <li key={receipt.id}>
                  <button
                    type="button"
                    onClick={(event) => openReceipt(receipt, event.currentTarget)}
                    aria-label={`View receipt ${receipt.receiptNumber}`}
                    className="block w-full px-4 py-4 cursor-pointer text-left transition-colors hover:bg-gray-50 focus-visible:bg-gray-50 focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#104179] sm:px-5"
                  >
                    {/* Mobile / tablet */}
                    <div className="flex flex-col gap-3 md:hidden">
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-semibold text-gray-900">
                          {getEventName(receipt)}
                        </p>
                        <p className="mt-0.5 truncate text-sm text-gray-500">
                          {receipt.receiptNumber}
                        </p>
                        <p className="mt-0.5 text-sm text-gray-500">
                          {formatDate(receipt.issuedAt)}
                        </p>
                      </div>
                      <div className="flex justify-between items-center">
                        <p className="shrink-0 font-semibold text-gray-900">
                          {formatAmount(receipt)}
                        </p>
                        <ChevronRight
                          className="h-4 w-4 shrink-0 text-gray-400"
                          aria-hidden="true"
                        />
                      </div>
                    </div>

                    {/* Desktop */}
                    <div className="hidden grid-cols-[7rem_9rem_1fr_9rem_1rem] items-center gap-4 text-sm md:grid">
                      <span className="text-gray-600">{formatDate(receipt.issuedAt)}</span>
                      <span className="truncate font-medium text-gray-900">
                        {receipt.receiptNumber}
                      </span>
                      <span className="truncate text-gray-700">{getEventName(receipt)}</span>
                      <span className="text-right font-semibold text-gray-900">
                        {formatAmount(receipt)}
                      </span>
                      <ChevronRight className="h-4 w-4 text-gray-400" aria-hidden="true" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      {/* Receipt details panel */}
      {selectedReceipt && (
        <div className="fixed inset-0 z-50">
          <div
            className="absolute inset-0 bg-black/50"
            onMouseDown={() => setSelectedReceipt(null)}
            aria-hidden="true"
          />

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="receipt-panel-title"
            className="absolute inset-y-0 right-0 flex h-[100dvh] w-full flex-col bg-white sm:max-w-md sm:border-l sm:border-gray-200"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 px-4 py-4 sm:px-6">
              <div className="min-w-0">
                <h2 id="receipt-panel-title" className="truncate text-lg font-bold text-gray-900">
                  {selectedReceipt.receiptNumber}
                </h2>
                <p className="mt-0.5 truncate text-sm text-gray-500">
                  {getEventName(selectedReceipt)}
                </p>
              </div>

              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setSelectedReceipt(null)}
                aria-label="Close receipt details"
                className="-mr-2 -mt-1 cursor-pointer flex h-11 w-11 shrink-0 items-center justify-center text-gray-500 hover:text-gray-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#104179]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto">
              <section className="px-4 py-5 sm:px-6">
                <h3 className="text-sm font-semibold text-gray-900">Payment</h3>
                <dl className="mt-3 divide-y divide-gray-100 text-sm">
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-gray-500">Amount</dt>
                    <dd className="font-semibold text-gray-900">{formatAmount(selectedReceipt)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-gray-500">Date</dt>
                    <dd className="text-gray-900">{formatDate(selectedReceipt.issuedAt)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="text-gray-500">Method</dt>
                    <dd className="text-right text-gray-900">{selectedReceipt.paymentMethod}</dd>
                  </div>
                  {selectedReceipt.transactionReference && (
                    <div className="flex justify-between gap-4 py-2.5">
                      <dt className="shrink-0 text-gray-500">Reference</dt>
                      <dd className="break-all text-right text-gray-900">
                        {selectedReceipt.transactionReference}
                      </dd>
                    </div>
                  )}
                  <div className="flex justify-between gap-4 py-2.5">
                    <dt className="shrink-0 text-gray-500">Registration</dt>
                    <dd className="break-all text-right text-gray-900">
                      {selectedReceipt.registration?.registrationNumber || '—'}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="border-t border-gray-200 px-4 py-5 sm:px-6">
                <h3 className="text-sm font-semibold text-gray-900">
                  Delegates ({selectedReceipt.delegates.length})
                </h3>

                {selectedReceipt.delegates.length === 0 ? (
                  <p className="mt-3 text-sm text-gray-500">
                    No delegates are linked to this registration.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-gray-100">
                    {selectedReceipt.delegates.map((delegate) => (
                      <li key={delegate.id} className="flex items-start justify-between gap-4 py-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-gray-900">{delegate.fullName}</p>
                          {delegate.email && (
                            <p className="mt-0.5 break-all text-sm text-gray-500">
                              {delegate.email}
                            </p>
                          )}
                        </div>
                        <span
                          className={`shrink-0 text-sm capitalize ${delegateStateColor(delegate.delegateState)}`}
                        >
                          {delegate.delegateState}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            <div className="border-t border-gray-200 px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">
              {selectedReceipt.pdfUrl ? (
                <a
                  href={`/api/receipts/${encodeURIComponent(selectedReceipt.id)}/download`}
                  className="flex w-full items-center justify-center gap-2 bg-[#104179] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#0d3159] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#104179]"
                >
                  <Download className="h-4 w-4" />
                  Download receipt
                </a>
              ) : (
                <p className="text-center text-sm text-gray-500">
                  PDF not available for this receipt.
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
