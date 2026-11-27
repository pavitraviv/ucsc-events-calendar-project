'use client'

import { useEffect, useState } from 'react'
import { authClient } from '@/lib/auth-client'
import SideMenu from '@/app/SideMenu'
import ProfileButton from '@/app/ProfileButton'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

function formatEventDate(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function YourEventsPage() {
  const { data: session, isPending } = authClient.useSession()
  const [menuOpen, setMenuOpen] = useState(false)
  const [rsvpedEvents, setRsvpedEvents] = useState<CalendarEvent[]>([])
  const [createdEvents, setCreatedEvents] = useState<CalendarEvent[]>([])
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (isPending) return
    if (!session) {
      setLoading(false)
      return
    }

    let cancelled = false
    async function loadYourEvents() {
      try {
        const res = await fetch('/api/your-events', { cache: 'no-store' })
        const data = await res.json()
        if (!res.ok) {
          if (!cancelled) setError(data.error ?? 'Failed to load events.')
          return
        }
        if (!cancelled) {
          setRsvpedEvents(data.rsvpedEvents ?? [])
          setCreatedEvents(data.createdEvents ?? [])
        }
      } catch {
        if (!cancelled) setError('Failed to load events.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    loadYourEvents()
    return () => {
      cancelled = true
    }
  }, [session, isPending])

  const isPoster =
    Boolean(session?.user) &&
    ((session?.user as { role?: string } | undefined)?.role === 'poster' ||
      createdEvents.length > 0)

  return (
    <div className="min-h-screen bg-white">
      <SideMenu
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        isPoster={isPoster}
      />

      <header className="bg-[#101840] text-white px-6 py-4 flex justify-between items-center shadow-md">
        <button
          onClick={() => setMenuOpen(true)}
          aria-label="Open menu"
          className="text-amber-400 hover:opacity-80 focus:outline-none"
        >
          <svg
            className="w-8 h-8"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2.5}
              d="M4 6h16M4 12h16M4 18h16"
            />
          </svg>
        </button>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-400 font-sans">
          UCSC Events Calendar
        </h1>

        <ProfileButton />
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="mx-auto max-w-md">
          <h2 className="mb-6 text-xl font-bold text-[#101840]">
            Your Upcoming Events
          </h2>

          {isPending || loading ? (
            <p className="text-sm text-slate-600">Loading your events...</p>
          ) : !session ? (
            <div className="rounded-xl border border-slate-200 bg-white p-6">
              <p className="text-sm font-semibold text-slate-700">
                Sign in to view events you&apos;ve RSVPed to or created.
              </p>
            </div>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : (
            <div className="flex flex-col gap-7">
              {/* Viewer Section: Future events RSVP'd to */}
              <section>
                <h3 className="mb-3 text-sm font-bold text-[#101840]">
                  Events You&apos;ve RSVPed To ({rsvpedEvents.length})
                </h3>
                {rsvpedEvents.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                    You haven&apos;t RSVPed to any upcoming events yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {rsvpedEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="w-full text-left rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm hover:border-slate-300 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#101840]">
                            {ev.title}
                          </span>
                          <span className="rounded-full bg-green-100 px-2.5 py-0.5 text-[11px] font-semibold text-green-800">
                            RSVPed
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatEventDate(ev.start_time)}
                          {ev.location ? ` • ${ev.location}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </section>

              {/* Poster Section: Future events created */}
              <section>
                <h3 className="mb-3 text-sm font-bold text-[#101840]">
                  Events You Created ({createdEvents.length})
                </h3>
                {createdEvents.length === 0 ? (
                  <p className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-500">
                    You haven&apos;t created any upcoming events yet.
                  </p>
                ) : (
                  <div className="flex flex-col gap-3">
                    {createdEvents.map((ev) => (
                      <button
                        key={ev.id}
                        type="button"
                        onClick={() => setSelectedEvent(ev)}
                        className="w-full text-left rounded-xl border border-slate-200 bg-white px-4 py-3 shadow-sm hover:border-slate-300 hover:bg-slate-50 transition cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-[#101840]">
                            {ev.title}
                          </span>
                          <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                            Host
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatEventDate(ev.start_time)}
                          {ev.location ? ` • ${ev.location}` : ''}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>
          )}
        </div>
      </main>

      {selectedEvent && (
        <EventDetails
          key={selectedEvent.id}
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}
    </div>
  )
}