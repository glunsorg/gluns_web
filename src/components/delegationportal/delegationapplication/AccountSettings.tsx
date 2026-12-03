'use client'

import * as React from 'react'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import Loading from '@/app/(frontend)/loading'
import { Lock, Shield, User, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react'

/* ---------- styling ---------- */

const labelClass = 'block text-sm font-medium text-[#104179]'
const inputClass =
  'h-12 w-full rounded-none border border-[#104179]/30 bg-white px-3 text-base text-[#104179] placeholder:text-[#104179]/40 focus-visible:border-[#85c226] focus-visible:ring-0 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#85c226]'
const readOnlyInputClass =
  'h-12 w-full cursor-not-allowed rounded-none border border-[#104179]/20 bg-[#104179]/5 px-3 text-base font-medium text-[#104179] disabled:opacity-100'
const primaryBtn =
  'h-12 w-full cursor-pointer rounded-none bg-[#85c226] text-base font-semibold text-black hover:bg-[#76ae20] disabled:cursor-not-allowed disabled:opacity-60'

function CardHeader({ icon: Icon, title }: { icon: React.ElementType; title: string }) {
  return (
    <div className="flex items-center gap-3 bg-[#104179] px-4 py-3 sm:px-6 sm:py-4">
      <Icon className="h-5 w-5 shrink-0 text-[#85c226]" aria-hidden="true" />
      <h2 className="text-lg font-semibold text-white sm:text-xl">{title}</h2>
    </div>
  )
}

/* ---------- component ---------- */

export function AccountSettings() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [user, setUser] = React.useState<any>(null)
  const [loadingUser, setLoadingUser] = React.useState(true)

  const [password, setPassword] = React.useState('')
  const [confirmPassword, setConfirmPassword] = React.useState('')

  const [error, setError] = React.useState<string | null>(null)
  const [success, setSuccess] = React.useState<string | null>(null)
  const [saving, setSaving] = React.useState(false)

  const [confirmOpen, setConfirmOpen] = React.useState(false)

  React.useEffect(() => {
    fetch('/api/users/me', { credentials: 'include' })
      .then((res) => res.json())
      .then((data) => setUser(data.user))
      .catch(() => setUser(null))
      .finally(() => setLoadingUser(false))
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    setSuccess(null)

    if (!user?.id) {
      setError('Not authenticated.')
      return
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.')
      return
    }

    setConfirmOpen(true)
  }

  async function handleConfirmChange() {
    setConfirmOpen(false)
    setSaving(true)

    try {
      const res = await fetch(`/api/users/${user.id}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          password,
          passwordConfirm: confirmPassword,
        }),
      })

      if (!res.ok) {
        const json = await res.json()
        throw new Error(json?.errors?.[0]?.message || 'Update failed')
      }

      setSuccess('Password updated successfully.')
      setPassword('')
      setConfirmPassword('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setSaving(false)
    }
  }

  if (loadingUser) return <Loading />
  if (!user)
    return (
      <div className="flex min-h-[60vh] items-center justify-center px-4">
        <div className="text-center">
          <Lock className="mx-auto mb-4 h-10 w-10 text-[#104179]" aria-hidden="true" />
          <p className="text-lg font-semibold text-[#104179] sm:text-xl">You must be logged in.</p>
        </div>
      </div>
    )

  return (
    <>
      <div className="bg-white px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        <div className="mx-auto max-w-4xl">
          <div className="grid items-start gap-6 md:grid-cols-2 md:gap-8">
            {/* Profile information */}
            <section className="min-w-0 border border-[#104179]/20">
              <CardHeader icon={User} title="Profile information" />
              <div className="space-y-5 p-4 sm:p-6">
                <div className="space-y-1.5">
                  <label htmlFor="profile-email" className={labelClass}>
                    Email address
                  </label>
                  <Input
                    id="profile-email"
                    disabled
                    value={user.email}
                    className={readOnlyInputClass}
                  />
                  <p className="text-xs text-[#104179]/65">Your email address cannot be changed.</p>
                </div>

                {user.name && (
                  <div className="space-y-1.5">
                    <label htmlFor="profile-name" className={labelClass}>
                      Full name
                    </label>
                    <Input
                      id="profile-name"
                      disabled
                      value={user.name}
                      className={readOnlyInputClass}
                    />
                  </div>
                )}

                <div className="flex items-start gap-3 border-l-4 border-[#85c226] bg-[#85c226]/10 px-4 py-3">
                  <CheckCircle2
                    className="mt-0.5 h-5 w-5 shrink-0 text-[#4d7a0d]"
                    aria-hidden="true"
                  />
                  <div>
                    <p className="text-sm font-semibold text-[#104179]">Account active</p>
                    <p className="text-sm text-[#104179]/70">Your account is in good standing.</p>
                  </div>
                </div>
              </div>
            </section>

            {/* Change password */}
            <section className="min-w-0 border border-[#104179]/20">
              <CardHeader icon={Lock} title="Change password" />
              <div className="p-4 sm:p-6">
                <form onSubmit={handleSubmit} className="space-y-5">
                  {error && (
                    <div
                      role="alert"
                      className="flex items-start gap-3 border-l-4 border-red-600 bg-red-50 px-4 py-3"
                    >
                      <AlertCircle
                        className="mt-0.5 h-5 w-5 shrink-0 text-red-700"
                        aria-hidden="true"
                      />
                      <p className="min-w-0 flex-1 break-words text-sm text-red-800">{error}</p>
                    </div>
                  )}

                  {success && (
                    <div
                      role="status"
                      className="flex items-start gap-3 border-l-4 border-[#85c226] bg-[#85c226]/10 px-4 py-3"
                    >
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0 text-[#4d7a0d]"
                        aria-hidden="true"
                      />
                      <p className="min-w-0 flex-1 break-words text-sm text-[#104179]">{success}</p>
                    </div>
                  )}

                  <div className="space-y-1.5">
                    <label htmlFor="new-password" className={labelClass}>
                      New password
                    </label>
                    <Input
                      id="new-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Enter a new password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label htmlFor="confirm-password" className={labelClass}>
                      Confirm new password
                    </label>
                    <Input
                      id="confirm-password"
                      type="password"
                      autoComplete="new-password"
                      placeholder="Confirm the new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      required
                      className={inputClass}
                    />
                  </div>

                  <div className="bg-[#104179]/5 p-4">
                    <p className="text-sm font-semibold text-[#104179]">Password requirements</p>
                    <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-[#104179]/75 marker:text-[#85c226]">
                      <li>At least 8 characters long</li>
                      <li>Include uppercase and lowercase letters</li>
                      <li>Include at least one number</li>
                    </ul>
                  </div>

                  <Button disabled={saving} type="submit" className={primaryBtn}>
                    {saving ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                        Saving...
                      </>
                    ) : (
                      'Change password'
                    )}
                  </Button>
                </form>
              </div>
            </section>
          </div>

          {/* Security tips */}
          <section className="mt-6 border border-[#104179]/20 bg-[#104179]/5 p-4 sm:mt-8 sm:p-6">
            <div className="flex items-start gap-3 sm:gap-4">
              <div className="min-w-0">
                <h3 className="text-base font-semibold text-[#104179] sm:text-lg">Security tips</h3>
                <ul className="mt-2 space-y-2 text-sm text-[#104179]/75">
                  {[
                    'Use a strong, unique password for your account',
                    'Never share your password with anyone',
                    'Change your password regularly to maintain security',
                  ].map((tip) => (
                    <li key={tip} className="flex items-start gap-2">
                      <CheckCircle2
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#4d7a0d]"
                        aria-hidden="true"
                      />
                      {tip}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </section>
        </div>
      </div>

      {/* Confirmation dialog */}
      <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
        <AlertDialogContent className="w-[calc(100%-2rem)] max-w-md rounded-none border-2 border-[#104179]/20 p-5 sm:p-6">
          <AlertDialogHeader>
            <AlertCircle className="mx-auto mb-2 h-8 w-8 text-[#4d7a0d]" aria-hidden="true" />
            <AlertDialogTitle className="text-center text-xl text-[#104179] sm:text-2xl">
              Confirm password change
            </AlertDialogTitle>
            <AlertDialogDescription className="text-center text-base text-[#104179]/75">
              Are you sure you want to change your password? This will immediately update your
              credentials and may log you out of other sessions.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="flex-col gap-3 sm:flex-row">
            <AlertDialogCancel
              disabled={saving}
              className="mt-0 h-11 w-full cursor-pointer rounded-none border border-[#104179]/30 text-[#104179] hover:bg-[#104179]/5 sm:w-auto"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmChange}
              disabled={saving}
              className="h-11 w-full cursor-pointer rounded-none bg-[#85c226] font-semibold text-black hover:bg-[#76ae20] sm:w-auto"
            >
              {saving ? 'Processing...' : 'Yes, change password'}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
