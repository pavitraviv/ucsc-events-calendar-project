'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/app/PageHeader'
import { authClient } from '@/lib/auth-client'

type EventRequest = {
  id: string
  description: string
  event_type: string
  created_at: string
}

type SortBy = 'created' | 'type'
type Order = 'asc' | 'desc'

export default function PosterRequestsPage() {
  const { data: session, isPending } = authClient.useSession()
  const isPoster = session?.user.role === 'poster'

  const [requests, setRequests] = useState<EventRequest[]>([])
  const [sortBy, setSortBy] = useState<SortBy>('created')
  const [order, setOrder] = useState<Order>('desc')
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading')

  useEffect(() => {
    if (!isPoster) return
    let cancelled = false

    const load = async () => {
      try {
        const res = await fetch(`/api/event-requests?sort=${sortBy}&order=${order}`)
        if (!res.ok) throw new Error('Request failed')
        const data = await res.json()
        if (cancelled) return
        setRequests(data.requests ?? [])
        setStatus('ready')
      } catch {
        if (!cancelled) setStatus('error')
      }
    }

    void load()
    // Ignore stale responses if the sort changes mid-request
    return () => {
      cancelled = true
    }
  }, [isPoster, sortBy, order])

    const formatDate = (iso: string) =>
    new Date(iso).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })

    // First entry is the default direction for the current sort, second is the reverse
    const orderOptions: { value: Order; label: string }[] =
        sortBy === 'created'
    ? [
        { value: 'desc', label: 'Newest first' },
        { value: 'asc', label: 'Oldest first' },
      ]
    : [
        { value: 'asc', label: 'A to Z' },
        { value: 'desc', label: 'Z to A' },
      ]

  return (
    <>
      <PageHeader />
      <main className="mx-auto max-w-3xl w-full p-4 sm:p-8">
        <div className="bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200">
          <h2 className="text-2xl font-bold text-[#101840] mb-1">Event Requests</h2>

          {isPending ? (
            <p className="text-slate-500 py-8 text-center">Loading...</p>
          ) : !isPoster ? (
            <p className="mt-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              Only posters can view event requests.
            </p>
          ) : (
            <>
              <p className="text-sm text-slate-600 mb-6">
                Events that students have asked to see on the calendar.
              </p>

              {/* Sort controls */}
              <div className="flex flex-col sm:flex-row gap-4 mb-6">
                <div className="flex-1">
                  <label htmlFor="sort-by" className="block text-xs font-bold text-slate-700 mb-1.5">
                    SORT BY
                  </label>
                  <select
                    id="sort-by"
                    value={sortBy}
                    onChange={(e) => {
                      const next = e.target.value as SortBy
                      setSortBy(next)
                      // Sensible default direction for each sort
                      setOrder(next === 'created' ? 'desc' : 'asc')
                    }}
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  >
                    <option value="created">Time created</option>
                    <option value="type">Event type</option>
                  </select>
                </div>
                <div className="flex-1">
                  <label htmlFor="order" className="block text-xs font-bold text-slate-700 mb-1.5">
                    ORDER
                  </label>
                  <select
                    id="order"
                    value={order}
                    onChange={(e) => setOrder(e.target.value as Order)}
                    className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                  >
                    {orderOptions.map((o) => (
                        <option key={o.value} value={o.value}>
                        {o.label}
                        </option>
                    ))}
                  </select>
                </div>
              </div>

              {status === 'loading' && (
                <p className="text-slate-500 py-8 text-center">Loading requests...</p>
              )}
              {status === 'error' && (
                <p role="alert" className="rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
                  Couldn&apos;t load requests. Please refresh and try again.
                </p>
              )}
              {status === 'ready' && requests.length === 0 && (
                <p className="rounded-lg bg-slate-100 p-3 text-sm text-slate-700 text-center">
                  No event requests yet.
                </p>
              )}
              {status === 'ready' && requests.length > 0 && (
                <ul className="flex flex-col gap-3">
                  {requests.map((r) => (
                    <li key={r.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50">
                      <div className="flex items-center justify-between gap-3 mb-2">
                        <span className="px-3 py-1 rounded-full bg-[#101840] text-amber-400 text-xs font-bold">
                          {r.event_type}
                        </span>
                        <time dateTime={r.created_at} className="text-xs text-slate-500">
                          {formatDate(r.created_at)}
                        </time>
                      </div>
                      <p className="text-sm text-slate-700 whitespace-pre-wrap break-words">
                        {r.description}
                      </p>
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
