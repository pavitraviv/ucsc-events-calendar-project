'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/app/PageHeader'
import { authClient } from '@/lib/auth-client'
import { isPostingAdmin } from '@/lib/posting-admins'

type PostingRequest = {
  id: number
  user_id: string
  user_email: string
  organization_id: number
  organization_name: string
  role_title: string
  reason: string
  status: 'pending' | 'approved' | 'rejected'
  created_at: string
}

export default function PostingRequestsReviewPage() {
  const { data: session, isPending } = authClient.useSession()
  const isAdmin = isPostingAdmin(session?.user?.email)

  const [requests, setRequests] = useState<PostingRequest[]>([])
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')
  const [updatingId, setUpdatingId] = useState<number | null>(null)

  useEffect(() => {
    if (!isAdmin) return
    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch('/api/posting-requests?includeRequests=true')
        if (!res.ok) throw new Error('Failed to load posting requests')
        const data = await res.json()
        if (!cancelled) {
          setRequests(data.requests ?? [])
          setStatus('ready')
        }
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [isAdmin])

  const handleDecision = async (id: number, action: 'approve' | 'reject') => {
    setUpdatingId(id)
    try {
      const res = await fetch(`/api/posting-requests/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action }),
      })
      if (!res.ok) throw new Error('Failed to update request')
      const data = await res.json()
      setRequests((prev) =>
        prev.map((r) => (r.id === id ? { ...r, status: data.request.status } : r))
      )
    } catch {
      setStatus('error')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <>
      <PageHeader />
      <main className="mx-auto max-w-3xl w-full p-4 sm:p-8">
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-2xl font-bold text-[#101840] mb-1">Posting Access Requests</h2>

          {isPending ? (
            <p className="text-slate-500 py-8 text-center">Loading...</p>
          ) : !isAdmin ? (
            <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              Only authorized reviewers can view posting access requests.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600 mb-6">
                Approve or reject student organization posting access requests.
              </p>

              {status === 'loading' && (
                <p className="text-slate-500 py-8 text-center">Loading requests...</p>
              )}
              {status === 'error' && (
                <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                  Something went wrong. Please refresh and try again.
                </p>
              )}
              {status === 'ready' && requests.length === 0 && (
                <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700 text-center">
                  No posting access requests yet.
                </p>
              )}
              {status === 'ready' && requests.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {requests.map((r) => (
                    <li key={r.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50">
                      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                        <div>
                          <span className="font-bold text-[#101840] text-sm">
                            {r.organization_name}
                          </span>
                          <span className="ml-2 text-xs text-slate-600">
                            ({r.role_title})
                          </span>
                        </div>
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                            r.status === 'approved'
                              ? 'bg-green-100 text-green-800'
                              : r.status === 'rejected'
                              ? 'bg-red-100 text-red-800'
                              : 'bg-amber-100 text-amber-900'
                          }`}
                        >
                          {r.status}
                        </span>
                      </div>

                      <p className="text-xs text-slate-500 mb-2">
                        Requested by <span className="font-medium text-slate-700">{r.user_email}</span>
                      </p>

                      <p className="text-sm text-slate-700 whitespace-pre-wrap break-words mb-3">
                        {r.reason}
                      </p>

                      {r.status === 'pending' && (
                        <div className="flex gap-2">
                          <button
                            type="button"
                            disabled={updatingId === r.id}
                            onClick={() => handleDecision(r.id, 'approve')}
                            className="px-4 py-1.5 rounded-lg bg-[#101840] text-amber-400 text-xs font-bold hover:bg-[#1d296b] transition disabled:opacity-50"
                          >
                            Approve
                          </button>
                          <button
                            type="button"
                            disabled={updatingId === r.id}
                            onClick={() => handleDecision(r.id, 'reject')}
                            className="px-4 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-700 text-xs font-bold hover:bg-slate-100 transition disabled:opacity-50"
                          >
                            Reject
                          </button>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </>
          )}
        </div>
      </main>
    </>
  )
}