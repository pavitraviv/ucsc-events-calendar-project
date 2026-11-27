'use client'

import { useCallback, useEffect, useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { isEventFull, validateRsvp } from '@/lib/rsvp'

type Guest = {
  id: string | number
  first_name: string
  last_name: string
  student_id: string
  created_at?: string
}

type RsvpSectionProps = {
  eventId: string | number
  rsvpLimit?: number | null
  createdBy?: string | null
}

export default function RsvpSection({
  eventId,
  rsvpLimit = null,
  createdBy = null,
}: RsvpSectionProps) {
  const { data: session } = authClient.useSession()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  const [count, setCount] = useState<number>(0)
  const [limit, setLimit] = useState<number | null>(rsvpLimit)
  const [guests, setGuests] = useState<Guest[] | null>(null)

  const currentUserId = session?.user?.id ?? null
  const isPoster = Boolean(currentUserId && createdBy && String(currentUserId) === String(createdBy))
  const full = isEventFull(count, limit)

  const loadRsvpSummary = useCallback(async () => {
    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, { cache: 'no-store' })
      if (!res.ok) return
      const data = await res.json()
      if (typeof data.count === 'number') setCount(data.count)
      setLimit(data.rsvpLimit ?? rsvpLimit ?? null)
      setGuests(Array.isArray(data.guests) ? data.guests : null)
    } catch {
      // Ignore transient fetch errors on initial load
    }
  }, [eventId, rsvpLimit])

  useEffect(() => {
    loadRsvpSummary()
  }, [loadRsvpSummary, currentUserId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (full) {
      setError('This event is full.')
      return
    }
    const problem = validateRsvp({ firstName, lastName, studentId })
    if (problem) {
      setError(problem)
      return
    }
    setSaving(true)
    setError('')
    try {
      const res = await fetch(`/api/events/${eventId}/rsvp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          first_name: firstName,
          last_name: lastName,
          student_id: studentId,
        }),
      })
      if (res.ok) {
        setDone(true)
        await loadRsvpSummary()
        return
      }
      const data = await res.json().catch(() => ({}))
      setError(data.error ?? 'Something went wrong. Please try again.')
    } catch {
      setError('Something went wrong. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#101840]'
  const labelClass = 'block text-sm font-semibold text-[#101840] mb-1'

  const capacityLabel =
    limit != null ? `${count} / ${limit} RSVPs` : `${count} ${count === 1 ? 'RSVP' : 'RSVPs'}`

  return (
    <div className="mt-6 border-t border-slate-200 pt-4 flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-lg font-bold text-[#101840]">RSVP</h3>
        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-[#101840]">
          {capacityLabel}
        </span>
      </div>

      {!session ? (
        <p className="text-sm font-semibold text-slate-600">Sign in to RSVP</p>
      ) : done ? (
        <p className="text-sm font-bold text-green-700">You&apos;re RSVPed!</p>
      ) : full ? (
        <p className="text-sm font-semibold text-amber-700">This event has reached its RSVP limit.</p>
      ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-3">
          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="rsvpFirstName" className={labelClass}>
                First name
              </label>
              <input
                id="rsvpFirstName"
                className={inputClass}
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
              />
            </div>
            <div className="flex-1">
              <label htmlFor="rsvpLastName" className={labelClass}>
                Last name
              </label>
              <input
                id="rsvpLastName"
                className={inputClass}
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
              />
            </div>
          </div>
          <div>
            <label htmlFor="rsvpStudentId" className={labelClass}>
              Student ID
            </label>
            <input
              id="rsvpStudentId"
              inputMode="numeric"
              className={inputClass}
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
            />
          </div>
          {error && <p className="text-sm text-red-600">{error}</p>}
          <button
            type="submit"
            disabled={saving || full}
            className="self-start rounded-full bg-[#101840] px-5 py-2 text-sm font-bold text-amber-400 hover:bg-[#1d296b] disabled:opacity-50"
          >
            {saving ? 'Sending...' : 'RSVP'}
          </button>
        </form>
      )}

      {isPoster && guests !== null && (
        <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
          <h4 className="text-sm font-bold text-[#101840]">Guestlist ({guests.length})</h4>
          {guests.length === 0 ? (
            <p className="mt-1 text-xs text-slate-500">No RSVPs yet.</p>
          ) : (
            <ul className="mt-2 divide-y divide-slate-200 text-sm text-slate-700">
              {guests.map((guest) => (
                <li key={guest.id} className="py-1.5 flex items-center justify-between gap-2">
                  <span className="font-medium text-[#101840]">
                    {guest.first_name} {guest.last_name}
                  </span>
                  <span className="font-mono text-xs text-slate-500">{guest.student_id}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}