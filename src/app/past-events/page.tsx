'use client'

import { useEffect, useState } from 'react'
import PageHeader from '@/app/PageHeader'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

function formatEventDate(value: string) {
  return new Date(value).toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'short', day: 'numeric', year: 'numeric',
    hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
  })
}

export default function PastEventsPage() {
  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    async function loadPastEvents() {
      try {
        // The API owns time filtering and ordering; the page only presents it.
        const response = await fetch('/api/past-events', {
          cache: 'no-store', signal: controller.signal,
        })
        if (!response.ok) throw new Error('Unable to load past events.')
        const data: CalendarEvent[] = await response.json()
        if (!controller.signal.aborted) setEvents(data)
      } catch {
        if (!controller.signal.aborted) setError('Unable to load past events.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void loadPastEvents()
    // Navigation cancels the request and prevents a late response changing state.
    return () => controller.abort()
  }, [attempt])

  return (
    <div className="min-h-screen bg-slate-50">
      <PageHeader />
      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <h2 className="text-2xl font-bold text-[#101840]">Past Events</h2>
        <p className="mb-6 mt-2 text-sm text-slate-600">Browse completed campus events, newest first. Times are shown in Pacific time.</p>
        {loading ? (
          <p role="status" className="text-sm text-slate-600">Loading past events...</p>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-white p-5">
            <p role="alert" className="text-sm text-red-700">{error}</p>
            <button type="button" className="mt-3 rounded-full bg-[#101840] px-5 py-2 text-sm font-semibold text-white" onClick={() => {
              setLoading(true)
              setError('')
              setAttempt(value => value + 1)
            }}>Try again</button>
          </div>
        ) : events.length === 0 ? (
          <p className="rounded-xl border border-slate-200 bg-white p-6 text-sm text-slate-600">No past events yet.</p>
        ) : (
          <ul className="space-y-3">
            {events.map(event => (
              <li key={event.id}>
                <button type="button" onClick={() => setSelectedEvent(event)}
                  className="w-full rounded-xl border border-slate-200 bg-white p-5 text-left shadow-sm transition hover:border-slate-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101840]">
                  <span className="block text-base font-bold text-[#101840]">{event.title}</span>
                  <time dateTime={event.start_time} className="mt-2 block text-sm text-slate-600">{formatEventDate(event.start_time)}</time>
                  <span className="mt-1 block text-sm text-slate-500">{event.location?.trim() || 'Location to be announced.'}</span>
                  <span className="mt-3 block text-xs font-semibold text-indigo-700">View event details →</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </main>
      {selectedEvent && <EventDetails key={selectedEvent.id} event={selectedEvent} onClose={() => setSelectedEvent(null)} />}
    </div>
  )
}
