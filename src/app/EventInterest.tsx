'use client'

import { useEffect, useRef, useState } from 'react'
import { authClient } from '@/lib/auth-client'

export default function EventInterest({
  eventId,
  onChange,
}: {
  eventId: string | number
  onChange?: (interested: boolean) => void
}) {
  const { data: session, isPending } = authClient.useSession()
  if (isPending) return <p className="mt-5 text-sm text-slate-500">Checking sign-in...</p>
  if (!session?.user?.id) {
    return <p className="mt-5 text-sm text-slate-600">Sign in using your profile to mark this event as interested.</p>
  }

  // Remount on account/event changes so one account's heart never carries over.
  return (
    <InterestToggle
      key={`${session.user.id}:${eventId}`}
      eventId={eventId}
      onChange={onChange}
    />
  )
}

function InterestToggle({
  eventId,
  onChange,
}: {
  eventId: string | number
  onChange?: (interested: boolean) => void
}) {
  const [interested, setInterested] = useState<boolean | null>(null)
  const [busy, setBusy] = useState(true)
  const [error, setError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const requestController = useRef<AbortController | null>(null)
  const endpoint = `/api/events/${encodeURIComponent(String(eventId))}/interest`

  useEffect(() => {
    const controller = new AbortController()
    requestController.current = controller
    async function loadInterest() {
      try {
        const response = await fetch(endpoint, { cache: 'no-store', signal: controller.signal })
        if (!response.ok) throw new Error('Unable to load interest. Please retry.')
        const data: { interested: boolean } = await response.json()
        if (!controller.signal.aborted) {
          setInterested(data.interested)
          onChange?.(data.interested)
        }
      } catch {
        if (!controller.signal.aborted) setError('Unable to load interest. Please retry.')
      } finally {
        if (!controller.signal.aborted) setBusy(false)
      }
    }
    void loadInterest()
    // Ignore late responses after closing details, changing events, or signing out.
    return () => controller.abort()
  }, [endpoint, attempt])

  async function toggleInterest() {
    if (busy || interested === null) return
    const controller = requestController.current
    if (!controller || controller.signal.aborted) return
    setBusy(true)
    setError('')
    try {
      const response = await fetch(endpoint, {
        method: interested ? 'DELETE' : 'PUT',
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Unable to update interest.')
      const data: { interested: boolean } = await response.json()
      // Update the heart only when the database confirms the change.
      if (!controller.signal.aborted) {
        setInterested(data.interested)
        onChange?.(data.interested)
      }
    } catch {
      if (!controller.signal.aborted) setError('Unable to update interest. Please try again.')
    } finally {
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <div className="mt-6 border-t border-slate-200 pt-5">
      <button
        type="button"
        onClick={toggleInterest}
        disabled={busy || interested === null}
        aria-label={interested ? 'Remove interest' : 'Mark as interested'}
        aria-pressed={interested === true}
        className={`rounded-full border px-5 py-2 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-rose-700 disabled:opacity-60 ${interested ? 'border-rose-300 bg-rose-50 text-rose-700' : 'border-slate-300 text-[#101840] hover:bg-slate-50'}`}
      >
        <span aria-hidden="true" className="mr-2">{interested ? '♥' : '♡'}</span>
        {busy ? 'Loading...' : interested ? 'Interested' : 'Interested?'}
      </button>
      <p className="mt-2 text-xs text-slate-500">Save your interest. This does not reserve an RSVP spot.</p>
      {error && <p role="alert" className="mt-2 text-sm text-red-700">{error}</p>}
      {error && interested === null && !busy && (
        <button type="button" className="mt-2 text-sm font-semibold text-[#101840] underline" onClick={() => {
          setBusy(true)
          setError('')
          setAttempt(value => value + 1)
        }}>Retry interest</button>
      )}
    </div>
  )
}
