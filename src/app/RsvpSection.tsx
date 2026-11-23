'use client'

import { useState } from 'react'
import { authClient } from '@/lib/auth-client'
import { validateRsvp } from '@/lib/rsvp'

export default function RsvpSection({ eventId }: { eventId: string | number }) {
  const { data: session } = authClient.useSession()
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [studentId, setStudentId] = useState('')
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)
  const [error, setError] = useState('')

  if (!session) {
    return <p className="mt-4 text-sm font-semibold text-slate-600">Sign in to RSVP</p>
  }
  if (done) {
    return <p className="mt-4 text-sm font-bold text-green-700">You&apos;re RSVPed!</p>
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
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
        body: JSON.stringify({ first_name: firstName, last_name: lastName, student_id: studentId }),
      })
      if (res.ok) {
        setDone(true)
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

  return (
    <form onSubmit={handleSubmit} className="mt-6 border-t border-slate-200 pt-4 flex flex-col gap-3">
      <h3 className="text-lg font-bold text-[#101840]">RSVP</h3>
      <div className="flex gap-3">
        <div className="flex-1">
          <label htmlFor="rsvpFirstName" className={labelClass}>First name</label>
          <input id="rsvpFirstName" className={inputClass}
            value={firstName} onChange={(e) => setFirstName(e.target.value)} />
        </div>
        <div className="flex-1">
          <label htmlFor="rsvpLastName" className={labelClass}>Last name</label>
          <input id="rsvpLastName" className={inputClass}
            value={lastName} onChange={(e) => setLastName(e.target.value)} />
        </div>
      </div>
      <div>
        <label htmlFor="rsvpStudentId" className={labelClass}>Student ID</label>
        <input id="rsvpStudentId" inputMode="numeric" className={inputClass}
          value={studentId} onChange={(e) => setStudentId(e.target.value)} />
      </div>
      {error && <p className="text-sm text-red-600">{error}</p>}
      <button type="submit" disabled={saving}
        className="self-start rounded-full bg-[#101840] px-5 py-2 text-sm font-bold text-amber-400 hover:bg-[#1d296b] disabled:opacity-50">
        {saving ? 'Sending...' : 'RSVP'}
      </button>
    </form>
  )
}