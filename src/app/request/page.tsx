'use client'

import { useState } from 'react'
import PageHeader from '@/app/PageHeader'
import { REQUEST_EVENT_TYPES, MAX_DESCRIPTION_LENGTH } from '@/lib/requests'

export default function RequestPage() {
  const [description, setDescription] = useState('')
  const [eventType, setEventType] = useState('')
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle')
  const [errorMessage, setErrorMessage] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setStatus('submitting')
    setErrorMessage('')
    try {
      const res = await fetch('/api/event-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ description, event_type: eventType }),
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        throw new Error(data.error ?? 'Something went wrong. Please try again.')
      }
      setDescription('')
      setEventType('')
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
          <h2 className="text-2xl font-bold text-[#101840] mb-1">Request an Event</h2>
          <p className="text-sm text-slate-600 mb-6">
            Tell us about an event you&apos;d like to see on the calendar.
          </p>

          {status === 'success' && (
            <p role="status" className="mb-4 rounded-lg bg-green-50 border border-green-200 p-3 text-sm text-green-800">
              Thanks! Your request has been submitted.
            </p>
          )}
          {status === 'error' && (
            <p role="alert" className="mb-4 rounded-lg bg-red-50 border border-red-200 p-3 text-sm text-red-800">
              {errorMessage}
            </p>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-4">
              <label htmlFor="event-type" className="block text-xs font-bold text-slate-700 mb-1.5">
                EVENT TYPE
              </label>
              <select
                id="event-type"
                value={eventType}
                onChange={(e) => setEventType(e.target.value)}
                required
                className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
              >
                <option value="" disabled>Select a type...</option>
                {REQUEST_EVENT_TYPES.map((type) => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>

            <div className="mb-6">
              <label htmlFor="description" className="block text-xs font-bold text-slate-700 mb-1.5">
                DESCRIBE THE EVENT
              </label>
              <textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                rows={6}
                maxLength={MAX_DESCRIPTION_LENGTH}
                placeholder="What would you like to see? Include ideas for timing, location, or who it's for."
                className="w-full p-2.5 text-sm border border-slate-300 rounded-lg bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
              />
              <p className="mt-1 text-right text-xs text-slate-400">
                {description.length}/{MAX_DESCRIPTION_LENGTH}
              </p>
            </div>

            <button
              type="submit"
              disabled={status === 'submitting' || !description.trim() || !eventType}
              className="w-full py-2.5 bg-[#101840] text-white rounded-xl text-xs font-bold tracking-wider hover:bg-[#1d296b] transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {status === 'submitting' ? 'SUBMITTING...' : 'SUBMIT REQUEST'}
            </button>
          </form>
        </div>
      </main>
    </>
  )
}
