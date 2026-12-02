'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'

import DelegationHeader from './DelegationHeader'
import RegistrationsList from './components/RegistrationsList'
import RegistrationEditor from './components/RegistrationEditor'
import Loading from '@/app/(frontend)/loading'
import { apiFetch } from '@/app/utils/apiFetch'

// hooks
import { useAuthGate } from '../hooks/useAuthGate'
import { useEvents } from '../hooks/useEvents'
import { useInstitutions } from '../hooks/useInstitutions'
import { useDelegates } from '../hooks/useDelegates'

// components import
import { Sidebar } from './Sidebar'
import DashboardSection from './components/DashboardSection'
import { useUserRegistrations } from '../hooks/useUserRegistrations'
import PaymentHistory from './components/PaymentHistory'
import { AccountSettings } from './AccountSettings'
import DelegationsSection, { PortalNotice, UserRegistration } from './components/DelegationsSection'

export default function DelegationPortal({ initialEventSlug = '' }: { initialEventSlug?: string }) {
  const router = useRouter()

  // states
  const { user, checkingAuth, loggingOut, handleLogout } = useAuthGate()
  const { events } = useEvents()
  const { institutions } = useInstitutions()
  const { registrations, loading: regsLoading, refetch } = useUserRegistrations(user?.id)

  const [activeDelegationRegistrationId, setActiveDelegationRegistrationId] = useState<
    string | number | null
  >(null)

  const { delegates, loadingDelegates, refetchDelegates } = useDelegates(
    activeDelegationRegistrationId ?? undefined,
  )

  const [activeSection, setActiveSection] = useState('dashboard')
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [paying, setPaying] = useState(false)
  const [notice, setNotice] = useState<PortalNotice | null>(null)

  const isDelegateAccount = !!user?.roles?.includes('delegate')
  const [editingRegistrationId, setEditingRegistrationId] = useState<string | number | null>(null)

  const startPaymentForRegistration = async () => {
    setNotice(null)
    try {
      if (!activeDelegationRegistrationId) {
        setNotice({ type: 'error', message: 'Select a registration before starting payment.' })
        return
      }

      const registrationId = Number(activeDelegationRegistrationId)

      if (!Number.isInteger(registrationId) || registrationId <= 0) {
        setNotice({ type: 'error', message: 'Invalid registration selected for payment.' })
        return
      }

      if (delegates.filter((d) => d.delegateState === 'pending').length <= 0) {
        setNotice({ type: 'info', message: 'There are no unpaid delegates to pay for.' })
        return
      }

      setPaying(true)

      const res = await apiFetch('/api/paystack/initiate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          registrationId,
        }),
      })

      const data = await res.json()

      if (!res.ok) {
        console.error('Payment initiation failed:', data)
        throw new Error(data?.message || 'Failed to start payment')
      }

      if (data?.authorization_url) {
        // keep the button in its loading state while the browser navigates away
        window.location.href = data.authorization_url
      } else {
        throw new Error('Paystack authorization URL was not returned')
      }
    } catch (err) {
      console.error('Payment initiation error:', err)
      setNotice({
        type: 'error',
        message: err instanceof Error ? err.message : 'Failed to start payment',
      })
      setPaying(false)
    }
  }

  useEffect(() => {
    if (!checkingAuth && !user) {
      router.replace('/registration')
    }
  }, [checkingAuth, user, router])

  useEffect(() => {
    if (!initialEventSlug || events.length === 0) return
    const requestedEvent = events.find((event) => event.slug === initialEventSlug)
    if (!requestedEvent) return
    setEditingRegistrationId(null)
    setActiveSection('register')
  }, [initialEventSlug, events])

  useEffect(() => {
    if (activeSection !== 'delegations') return
    if (activeDelegationRegistrationId) return

    const availableRegistrations = registrations as UserRegistration[]

    if (availableRegistrations.length > 0) {
      setActiveDelegationRegistrationId(availableRegistrations[0].id)
    }
  }, [activeSection, activeDelegationRegistrationId, registrations])

  if (checkingAuth) {
    return <Loading />
  }

  if (!user) {
    return <Loading />
  }

  return (
    <div className="min-h-screen bg-[#0d0d0d] text-white">
      <div className="flex min-h-screen bg-[#07131f]">
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          activeSection={activeSection}
          onSectionChange={setActiveSection}
          isDelegateAccount={isDelegateAccount}
          userName={user?.fullName || user?.email || 'User'}
        />

        <div className="flex-1 overflow-x-hidden px-4 py-4 sm:px-6 lg:px-8 lg:py-6">
          <div className="mx-auto max-w-7xl">
            <DelegationHeader
              activeSection={activeSection}
              loggingOut={loggingOut}
              onLogout={handleLogout}
              onOpenSidebar={() => setSidebarOpen(true)}
              isDelegateAccount={isDelegateAccount}
            />

            {activeSection === 'dashboard' && (
              <div>
                <DashboardSection
                  isDelegateAccount={isDelegateAccount}
                  onSectionChange={setActiveSection}
                />

                <div className="mt-6">
                  <div className="mt-4">
                    <RegistrationsList
                      registrations={registrations}
                      onCreate={() => {
                        setEditingRegistrationId(null)
                        setActiveSection('register')
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* registration form */}
            {activeSection === 'register' && (
              <div className="space-y-6">
                <RegistrationEditor
                  registrationId={editingRegistrationId}
                  initialEventId={events.find((event) => event.slug === initialEventSlug)?.id}
                  events={events}
                  institutions={institutions}
                  registeredBy={user?.id || ''}
                  registrationType={isDelegateAccount ? 'individual' : 'institution'}
                  isDelegateAccount={isDelegateAccount}
                  onSaved={(savedRegistration) => {
                    refetch()
                    if (savedRegistration?.id) {
                      setActiveDelegationRegistrationId(savedRegistration.id)
                      setActiveSection('delegations')
                    } else {
                      setActiveSection('dashboard')
                    }
                  }}
                />
              </div>
            )}

            {activeSection === 'delegations' && (
              <DelegationsSection
                registrations={registrations as UserRegistration[]}
                events={events}
                loading={regsLoading}
                activeId={activeDelegationRegistrationId}
                onSelect={(id) => {
                  setNotice(null)
                  setActiveDelegationRegistrationId(id)
                }}
                onCreate={() => {
                  setEditingRegistrationId(null)
                  setActiveSection('register')
                }}
                delegates={delegates}
                loadingDelegates={loadingDelegates}
                onDelegateChange={refetchDelegates}
                onStartPayment={startPaymentForRegistration}
                paying={paying}
                onViewPayments={() => setActiveSection('payments')}
                notice={notice}
                onDismissNotice={() => setNotice(null)}
              />
            )}

            {activeSection === 'payments' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-lg font-semibold text-white">Payments & Receipts</h3>
                  <p className="mt-1 text-sm text-white/70">
                    View your payment history and download receipts.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">
                  <PaymentHistory />
                </div>
              </div>
            )}

            {/* account settings */}
            {activeSection === 'account' && (
              <div className="space-y-6">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <h3 className="text-lg font-semibold text-white">Account Settings</h3>
                  <p className="mt-1 text-sm text-white/70">
                    Manage your account details and security settings.
                  </p>
                </div>

                <div className="rounded-2xl border border-white/10 bg-white/5 p-4 text-sm text-white/70">
                  <AccountSettings />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
