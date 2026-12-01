'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/app/PageHeader'
import { authClient } from '@/lib/auth-client'
import { isPostingAdmin } from '@/lib/posting-admins'

type Organization = {
  id: number
  name: string
  status?: string
}

export default function RequestPostingPage() {
  const { data: session, isPending } = authClient.useSession()
  const userId = session?.user?.id
  const userEmail = session?.user?.email
  const isPoster = session?.user?.role === 'poster'
  const isAdmin = isPostingAdmin(userEmail)
  const hasPostingAccess = isPoster || isAdmin

  const [organizations, setOrganizations] = useState<Organization[]>([])
  const [loadingOrgs, setLoadingOrgs] = useState(true)
  const [organizationId, setOrganizationId] = useState('')
  const [roleTitle, setRoleTitle] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [reason, setReason] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    if (userEmail && !contactEmail) {
      setContactEmail(userEmail)
    }
  }, [userEmail, contactEmail])

  useEffect(() => {
    if (isPending || !userId || hasPostingAccess) {
      return
    }

    let cancelled = false
    const loadOrgs = async () => {
      try {
        const res = await fetch('/api/posting-requests')
        if (!res.ok) throw new Error('Failed to load organizations')
        const data = await res.json()
        if (!cancelled) {
          setOrganizations(data.organizations ?? [])
          setLoadingOrgs(false)
        }
      } catch (err) {
        if (!cancelled) {
          setLoadingOrgs(false)
          setErrorMessage('Could not load UCSC organizations.')
          setStatus('error')
        }
      }
    }
    void loadOrgs()
    return () => {
      cancelled = true
    }
  }, [isPending, userId, hasPostingAccess])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setErrorMessage('')

    try {
      const res = await fetch('/api/posting-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_id: Number(organizationId),
          role_title: roleTitle,
          contact_email: contactEmail,
          reason,
        }),
      })

      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        throw new Error(data.error ?? 'Something went wrong. Please try again.')
      }

      setOrganizationId('')
      setRoleTitle('')
      setReason('')
      setStatus('success')
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'Something went wrong.')
      setStatus('error')
    }
  }

  return (
    <>
      <PageHeader />
      <main className="mx-auto max-w-3xl w-full p-4 sm:p-8">
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-2xl font-bold text-[#101840] mb-1">Request Posting Access</h2>
          <p className="text-sm text-slate-600 mb-6">
            Select your UCSC student organization and tell us your role so we can verify your account to post events.
          </p>

          {isPending ? (
            <p className="text-slate-500 py-8 text-center">Loading...</p>
          ) : !session ? (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              Please sign in with your <strong>@ucsc.edu</strong> account to request posting access.
            </p>
          ) : hasPostingAccess ? (
            <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              Your account already has posting access on the UCSC Events Calendar.
            </p>
          ) : (
            <>
              {status === 'success' && (
                <p role="status" className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-800">
                  Your posting access request has been submitted and is pending review.
                </p>
              )}
              {status === 'error' && (
                <p role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                  {errorMessage}
                </p>
              )}

              <form onSubmit={handleSubmit}>
                <div className="mb-4">
                  <label htmlFor="organization" className="block text-xs font-bold text-slate-700 mb-1.5">
                    STUDENT ORGANIZATION
                  </label>
                  <select
                    id="organization"
                    value={organizationId}
                    onChange={(e) => setOrganizationId(e.target.value)}
                    disabled={loadingOrgs}
                    required
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  >
                    <option value="" disabled>
                      {loadingOrgs ? 'Loading organizations...' : 'Select an organization...'}
                    </option>
                    {organizations.map((org) => (
                      <option key={org.id} value={org.id}>
                        {org.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="mb-4">
                  <label htmlFor="role-title" className="block text-xs font-bold text-slate-700 mb-1.5">
                    ROLE / OFFICER TITLE
                  </label>
                  <input
                    id="role-title"
                    type="text"
                    value={roleTitle}
                    onChange={(e) => setRoleTitle(e.target.value)}
                    required
                    placeholder="e.g., President, Events Coordinator, Treasurer"
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  />
                </div>

                <div className="mb-4">
                  <label htmlFor="contact-email" className="block text-xs font-bold text-slate-700 mb-1.5">
                    UCSC EMAIL
                  </label>
                  <input
                    id="contact-email"
                    type="email"
                    value={contactEmail}
                    onChange={(e) => setContactEmail(e.target.value)}
                    required
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-slate-50 text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  />
                </div>

                <div className="mb-6">
                  <label htmlFor="reason" className="block text-xs font-bold text-slate-700 mb-1.5">
                    REASON FOR REQUESTING ACCESS
                  </label>
                  <textarea
                    id="reason"
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    required
                    rows={4}
                    placeholder="Briefly explain what events you plan to post for your organization."
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={status === 'submitting' || !organizationId || !roleTitle.trim() || !reason.trim()}
                  className="w-full py-2.5 bg-[#101840] text-white rounded-xl text-xs font-bold tracking-wider hover:bg-[#1d296b] transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {status === 'submitting' ? 'SUBMITTING...' : 'REQUEST POSTING ACCESS'}
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </>
  )
}