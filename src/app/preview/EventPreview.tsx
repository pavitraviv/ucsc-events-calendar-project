'use client'

import { useState } from 'react'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

const sampleEvent: CalendarEvent = {
  id: 'preview',
  title: 'Campus Game Night',
  description: 'Join other UCSC students for board games, snacks, and a chance to meet new friends. Everyone is welcome!',
  location: 'Stevenson Event Center',
  start_time: '2026-11-06T18:00:00-08:00',
  end_time: '2026-11-06T20:00:00-08:00',
}

export default function EventPreview() {
  const [showDetails, setShowDetails] = useState(false)

  return (
    <main className="min-h-screen bg-slate-100 p-6 sm:p-12">
      <div className="mx-auto max-w-lg rounded-2xl bg-white p-8 shadow-sm">
        <h1 className="mb-3 text-2xl font-bold text-[#101840]">Event popup preview</h1>
        <p className="mb-6 text-sm text-slate-600">
          This is a sample event. Click it to preview the details popup.
        </p>
        <button
          type="button"
          onClick={() => setShowDetails(true)}
          className="w-full rounded-lg bg-[#101840] p-4 text-left font-bold text-amber-400 hover:bg-[#1d296b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101840]"
        >
          {sampleEvent.title}
        </button>
      </div>

      {showDetails && (
        <EventDetails event={sampleEvent} onClose={() => setShowDetails(false)} />
      )}
    </main>
  )
}
