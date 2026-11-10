'use client'

import { useState, useRef, useEffect } from 'react'
import dynamic from 'next/dynamic'
import dayGridPlugin from '@fullcalendar/react/daygrid'
import classicThemePlugin from '@fullcalendar/react/themes/classic'
import ProfileButton from '@/app/ProfileButton'
import { authClient } from '@/lib/auth-client'
import RoleChooser from '@/app/RoleChooser'
import EventForm, { type NewEvent } from '@/app/EventForm'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

// FullCalendar v7 CSS imports
import '@fullcalendar/react/skeleton.css'
import '@fullcalendar/react/themes/classic/theme.css'
import '@fullcalendar/react/themes/classic/palette.css'

// Leaflet Map import
import "leaflet/dist/leaflet.css";
import type { MapDestination } from './map/mapView'
import { findVenue } from '@/lib/venues'

// Dynamically import FullCalendar to prevent SSR hydration errors
const FullCalendar = dynamic(() => import('@fullcalendar/react'), {
  ssr: false,
  loading: () => <p className="text-slate-500 text-center py-12">Loading calendar...</p>,
})

const testEvent: CalendarEvent = {
  id: 'local-test-event',
  title: 'Test Event: Campus Game Night',
  description: 'This is a test event for checking the details popup. Join other UCSC students for board games and snacks!',
  location: 'Stevenson Event Center',
  start_time: '2026-11-06T18:00:00-08:00',
  end_time: '2026-11-06T20:00:00-08:00',
}
// Turns a database event into the shape the form uses
const toFormEvent = (event: CalendarEvent): NewEvent => {
  const pad = (n: number) => String(n).padStart(2, '0')
  const start = new Date(event.start_time)
  const end = event.end_time ? new Date(event.end_time) : start
  const time = (d: Date) => `${pad(d.getHours())}:${pad(d.getMinutes())}`
  return {
    title: event.title,
    date: `${start.getFullYear()}-${pad(start.getMonth() + 1)}-${pad(start.getDate())}`,
    startTime: time(start),
    endTime: time(end),
    location: event.location ?? '',
    college: event.college ?? '',
    eventType: event.event_type ?? '',
    description: event.description ?? '',
    food: event.food ?? false,
    flyer: null,
  }
}

// Turns the form's data into what the API expects
const toApiBody = (event: NewEvent) => ({
  title: event.title,
  description: event.description,
  location: event.location,
  college: event.college,
  event_type: event.eventType,
  food: event.food,
  start_time: new Date(`${event.date}T${event.startTime}`).toISOString(),
  end_time: new Date(`${event.date}T${event.endTime}`).toISOString(),
})

// Dynamically import Leaflet map
const MapView = dynamic(() => import("./map/mapView"), {
   ssr: false,
   loading: () => <p className="text-slate-500 text-center py-12">Loading map...</p>
})

export default function Home() {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const calendarRef = useRef<any>(null)
  const [currentTitle, setCurrentTitle] = useState('October 2026')
  const [currentView, setCurrentView] = useState('dayGridMonth')

  const { data: session } = authClient.useSession()
  const [mode, setMode] = useState<'viewing' | 'posting'>('viewing')

  // Restore the saved mode after the page loads
  useEffect(() => {
    try {
      const saved = localStorage.getItem('calendarMode')
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (saved === 'posting' || saved === 'viewing') setMode(saved)
    } catch {}
  }, [])

  const changeMode = (m: 'viewing' | 'posting') => {
    setMode(m)
    try {
      localStorage.setItem('calendarMode', m)
    } catch {}
  }

  const isPoster = session?.user.role === 'poster'
  const isPosting = isPoster && mode === 'posting'
  const [showForm, setShowForm] = useState(false)

  const [events, setEvents] = useState<CalendarEvent[]>([])
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null)  
  const [editingEvent, setEditingEvent] = useState<CalendarEvent | null>(null)
  const [sharedEventMessage, setSharedEventMessage] = useState('')
  // Keep the pending lookup available so closing the popup can cancel it.
  const sharedEventRequest = useRef<AbortController | null>(null)

  useEffect(() => {
    // A link such as /?event=42 opens that event when the page first loads.
    // Without this parameter, leave the normal calendar behavior alone.
    const eventId = new URLSearchParams(window.location.search).get('event')
    if (eventId === null) return

    const controller = new AbortController()
    sharedEventRequest.current = controller
    const loadSharedEvent = async () => {
      if (!eventId) {
        setSharedEventMessage('Event not found')
        return
      }
      setSharedEventMessage('Loading event...')
      try {
        // Fetch by ID so filters and the displayed calendar month cannot hide it.
        const response = await fetch(`/api/events/${encodeURIComponent(eventId)}`, {
          signal: controller.signal,
        })
        // Ignore results if the visitor already closed the details or left the page.
        if (controller.signal.aborted) return
        if (!response.ok) {
          setSharedEventMessage(response.status === 404
            ? 'Event not found'
            : 'Unable to load event. Please try again.')
          return
        }
        const event: CalendarEvent = await response.json()
        // Reading the response also takes time, so check for cancellation again.
        if (controller.signal.aborted) return
        setSelectedEvent(event)
        setSharedEventMessage('')
      } catch {
        // Cancelling a lookup is expected and should not display a loading error.
        if (!controller.signal.aborted) {
          setSharedEventMessage('Unable to load event. Please try again.')
        }
      }
    }

    void loadSharedEvent()
    // Stop the lookup when this page unmounts, including during navigation.
    return () => controller.abort()
  }, [])

  const closeEventDetails = () => {
    // Prevent a slow response from reopening details after they were dismissed.
    sharedEventRequest.current?.abort()
    setSharedEventMessage('')
    setSelectedEvent(null)
    const url = new URL(window.location.href)
    if (url.searchParams.has('event')) {
      // Remove only the event ID so refreshing does not reopen the closed popup.
      // Keep other URL parameters and update the address without reloading the page.
      url.searchParams.delete('event')
      window.history.replaceState(window.history.state, '', url)
    }
  }
  
  // Filter States
  const [searchQuery, setSearchQuery] = useState<string>('')
  const [collegeFilter, setCollegeFilter] = useState<string>('')
  const [eventTypeFilter, setEventTypeFilter] = useState<string>('')
  const [foodFilter, setFoodFilter] = useState<string>('')

  const [appliedSearch, setAppliedSearch] = useState<string>('')
  const [appliedCollege, setAppliedCollege] = useState<string>('')
  const [appliedEventType, setAppliedEventType] = useState<string>('')
  const [appliedFood, setAppliedFood] = useState<string>('')

  const [isFilterOpen, setIsFilterOpen] = useState(false)
  const filterRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (filterRef.current && !filterRef.current.contains(event.target as Node)) {
        setIsFilterOpen(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const calendarEvents = process.env.NODE_ENV === 'development' ? [...events, testEvent] : events

  const loadEvents = async () => {
    const params = new URLSearchParams()
    if (searchQuery) params.append('search', searchQuery)
    if (collegeFilter) params.append('college', collegeFilter)
    if (eventTypeFilter) params.append('event_type', eventTypeFilter)
    if (foodFilter) params.append('food', foodFilter)

    const res = await fetch(`/api/events?${params.toString()}`)
    if (res.ok) setEvents(await res.json())
  }

  useEffect(() => {
    loadEvents()
  }, [searchQuery, collegeFilter, eventTypeFilter, foodFilter])

  const handleSubmitEvent = async (event: NewEvent) => {
    const res = await fetch('/api/events', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toApiBody(event)),
    })
    if (!res.ok) throw new Error('Failed to save event')
    await loadEvents()
  }

  const handleSaveEdit = async (event: NewEvent) => {
    if (!editingEvent) return
    const res = await fetch(`/api/events/${editingEvent.id}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(toApiBody(event)),
    })
    if (!res.ok) throw new Error('Failed to update event')
    await loadEvents()
  }

  const handleDeleteEvent = async () => {
    if (!editingEvent) return
    const res = await fetch(`/api/events/${editingEvent.id}`, { method: 'DELETE' })
    if (!res.ok) throw new Error('Failed to delete event')
    await loadEvents()
  }

  // Handlers to control the calendar programmatically from your custom buttons
  const handlePrev = () => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi()
      calendarApi.prev()
      setCurrentTitle(calendarApi.view.title)
    }
  }

  const handleNext = () => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi()
      calendarApi.next()
      setCurrentTitle(calendarApi.view.title)
    }
  }

  const handleViewChange = (viewName: string) => {
    if (calendarRef.current) {
      const calendarApi = calendarRef.current.getApi()
      calendarApi.changeView(viewName)
      setCurrentView(viewName)
      setCurrentTitle(calendarApi.view.title)
    }
  }


  // Handler for getting directions and displaying on the map
  const [destination, setDestination] = useState<MapDestination | null>(null)
  const mapSectionRef = useRef<HTMLDivElement>(null)

  const handleGetDirections = (event: CalendarEvent) => {
    if (!event.location) return
    const coords =
      event.latitude != null && event.longitude != null
        ? ([event.latitude, event.longitude] as [number, number])
        : findVenue(event.location)
    setDestination({ title: event.title, location: event.location, coords })
    setTimeout(() => {
      mapSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
    }, 100)
  }

  return (
    <div className="min-h-screen bg-slate-100 flex flex-col">
      <RoleChooser />
      {/* Top Navigation Bar (UCSC Navy & Gold) */}
      <header className="bg-[#101840] text-white px-6 py-4 flex justify-between items-center shadow-md">
        <button className="text-amber-400 hover:opacity-80 focus:outline-none">
          <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>

        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-wide text-amber-400 font-sans">
          UCSC Events Calendar
        </h1>

        <ProfileButton />
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-8 flex justify-center items-start">
        <div className="w-full max-w-6xl bg-white p-6 sm:p-8 rounded-2xl shadow-sm border border-slate-200 relative overflow-visible mb-16 mt-4">
          
          {/* Custom Header Toolbar: Left side (Prev/Next & Title) | Right side (Search & View Toggle) */}
          <div className="flex flex-col md:flex-row justify-between items-center mb-6 gap-4">
            
            {/* Left Side: Custom Navigation Controls (< > and Month Title) */}
            <div className="flex items-center gap-3 w-full md:w-auto justify-start">
              <div className="flex bg-[#101840] rounded-full overflow-hidden shadow">
                <button 
                  onClick={handlePrev} 
                  className="px-3.5 py-1.5 text-white hover:bg-[#1d296b] transition font-bold"
                  aria-label="Previous Month"
                >
                  &lt;
                </button>
                <button 
                  onClick={handleNext} 
                  className="px-3.5 py-1.5 text-white hover:bg-[#1d296b] transition border-l border-indigo-950 font-bold"
                  aria-label="Next Month"
                >
                  &gt;
                </button>
              </div>
              <h2 className="text-2xl font-bold text-[#101840] ml-1">{currentTitle}</h2>
            </div>

            {/* Right Side: Search Bar + Month/Week Toggle Pill */}
              <div className="flex flex-col sm:flex-row items-center gap-3 w-full md:w-auto justify-end">
                {isPoster && (
                  <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full w-full sm:w-auto justify-center">
                    <button
                      onClick={() => changeMode('viewing')}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${mode === 'viewing' ? 'bg-[#101840] text-amber-400 shadow' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                      Viewing
                    </button>
                    <button
                      onClick={() => changeMode('posting')}
                      className={`px-4 py-1.5 rounded-full text-xs font-bold transition ${mode === 'posting' ? 'bg-[#101840] text-amber-400 shadow' : 'text-slate-600 hover:text-slate-900'}`}
                    >
                      Posting
                    </button>
                  </div>
                )}

              {/* Search Bar */}
              <div className="relative w-full sm:w-56">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </span>
                <input
                  type="text"
                  placeholder="Search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 bg-slate-100 rounded-full text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
                />
              </div>
              {/* View Toggle Pill */}
              <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-full w-full sm:w-auto justify-center">
                <button 
                  onClick={() => handleViewChange('dayGridMonth')}
                  className={`px-5 py-1.5 rounded-full text-xs font-bold transition ${currentView === 'dayGridMonth' ? 'bg-[#101840] text-amber-400 shadow' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Month
                </button>
                <button 
                  onClick={() => handleViewChange('dayGridWeek')}
                  className={`px-5 py-1.5 rounded-full text-xs font-bold transition ${currentView === 'dayGridWeek' ? 'bg-[#101840] text-amber-400 shadow' : 'text-slate-600 hover:text-slate-900'}`}
                >
                  Week
                </button>
              </div>
            </div>

          </div>

          {sharedEventMessage && (
            <p role="status" className="mb-4 rounded-lg bg-slate-100 p-3 text-sm text-slate-700">
              {sharedEventMessage}
            </p>
          )}

          {/* FullCalendar Component */}
          <FullCalendar
            ref={calendarRef}
            plugins={[dayGridPlugin, classicThemePlugin]}
            initialView="dayGridMonth"
            headerToolbar={false}
            height="auto"
            eventClick={(info) => {
              info.jsEvent.preventDefault()
              const event = calendarEvents.find((e) => String(e.id) === info.event.id)
              if (!event) return
              const isMine = !!session && event.created_by === session.user.id
              if (isPosting && isMine) setEditingEvent(event)
              else setSelectedEvent(event)
            }}
            events={calendarEvents.map((event) => ({
              id: String(event.id),
              title: event.title,
              start: event.start_time,
              end: event.end_time ?? undefined,
              extendedProps: {
                description: event.description,
                location: event.location,
                flyerUrl: event.flyer_url,
                college: event.college, 
                event_type: event.event_type,
                food: event.food,
              },
            }))}
            datesSet={(dateInfo) => {
              setCurrentTitle(dateInfo.view.title)
            }}
          />

          {/* Floating Action Button (+) */}
          {isPosting && (
            <button onClick={() => setShowForm(true)} aria-label="Add event" className="absolute -bottom-7 -right-7 bg-[#101840] text-amber-400 w-16 h-16 rounded-full flex items-center justify-center shadow-2xl hover:bg-indigo-950 transition text-3xl font-bold border-4 border-slate-100 z-50">
              +
            </button>
          )}
          {isPoster && showForm && (
            <EventForm onClose={() => setShowForm(false)} onSubmit={handleSubmitEvent} />
          )}
          {isPosting && editingEvent && (
            <EventForm
              key={editingEvent.id}
              initialEvent={toFormEvent(editingEvent)}
              existingFlyerUrl={editingEvent.flyer_url ?? undefined}
              onClose={() => setEditingEvent(null)}
              onSubmit={handleSaveEdit}
              onDelete={handleDeleteEvent}
            />
          )}
          {selectedEvent && (
            <EventDetails
              key={selectedEvent.id}
              event={selectedEvent}
              onClose={closeEventDetails}
              onGetDirections={handleGetDirections}
            />
          )}

          {/* Filter Bar Controls */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
            {/* College Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">College</label>
              <select
                value={collegeFilter}
                onChange={(e) => setCollegeFilter(e.target.value)}
                className="w-full p-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
              >
                <option value="Not college-specific">Not college-specific</option>
                <option value="Cowell">Cowell</option>
                <option value="Stevenson">Stevenson</option>
                <option value="Crown">Crown</option>
                <option value="Merrill">Merrill</option>
                <option value="Porter">Porter</option>
                <option value="Kresge">Kresge</option>
                <option value="Oakes">Oakes</option>
                <option value="Rachel Carson">Rachel Carson</option>
                <option value="College Nine">College Nine</option>
                <option value="John R. Lewis">John R. Lewis</option>
              </select>
            </div>

            {/* Event Type Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Event Type</label>
              <select
                value={eventTypeFilter}
                onChange={(e) => setEventTypeFilter(e.target.value)}
                className="w-full p-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
              >
                <option value="Social">Social</option>
                <option value="Academic">Academic</option>
                <option value="Career">Career</option>
                <option value="Club">Club</option>
                <option value="Arts">Arts</option>
                <option value="Sports">Sports</option>
                <option value="Other">Other</option>
              </select>
            </div>

            {/* Food Filter */}
            <div>
              <label className="block text-xs font-semibold uppercase text-slate-600 mb-1">Food</label>
              <select
                value={foodFilter}
                onChange={(e) => setFoodFilter(e.target.value)}
                className="w-full p-2 text-sm border border-slate-300 rounded-md bg-white text-slate-700 focus:outline-none focus:ring-2 focus:ring-[#101840]"
              >
                <option value="true">Free Food Provided</option>
                <option value="false">No Food</option>
              </select>
            </div>
          </div>

          {/* Clear Filters Button */}
          {(searchQuery || collegeFilter || eventTypeFilter || foodFilter) && (
            <button
              onClick={() => {
                setSearchQuery('')
                setCollegeFilter('')
                setEventTypeFilter('')
                setFoodFilter('')
              }}
              className="mt-2 text-xs text-indigo-600 underline font-semibold hover:text-indigo-800"
            >
              Clear All Filters
            </button>
          )}
        </div>
      </main>
    </div>
  )
}
