'use client'

import { useEffect, useRef, useState } from 'react'
import RsvpSection from '@/app/RsvpSection'
import EventInterest from '@/app/EventInterest'
import dynamic from 'next/dynamic'
import { findVenue, type LatLng } from '@/lib/venues'
import type { MapDestination } from '@/app/map/mapView'

const MapView = dynamic(() => import('@/app/map/mapView'), {
  ssr: false,
  loading: () => (
    <div className="mt-4 h-48 w-full animate-pulse rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">
      Loading map...
    </div>
  ),
})

export type CalendarEvent = {
  id: string | number
  title: string
  description: string | null
  location: string | null
  start_time: string
  end_time: string | null
  flyer_url?: string | null
  college?: string | null
  event_type?: string | null
  food?: boolean | null
  rsvp_enabled?: boolean | null
  rsvp_limit?: number | null
  created_by?: string | null
  latitude?: number | null
  longitude?: number | null
}

type Props = {
  event: CalendarEvent
  onClose: () => void
  onInterestChange?: (eventId: string | number, interested: boolean) => void
}

function formatDateTime(value: string | null) {
  if (!value) return 'Not provided.'

  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return 'Not provided.'

  return date.toLocaleString('en-US', {
    timeZone: 'America/Los_Angeles',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    timeZoneName: 'short',
  })
}

function getEventDestination(event: CalendarEvent, fallbackCoords: LatLng | null): MapDestination {
  const hasExplicitCoords =
    typeof event.latitude === 'number' &&
    typeof event.longitude === 'number' &&
    !Number.isNaN(event.latitude) &&
    !Number.isNaN(event.longitude)

  const coords: LatLng | null = hasExplicitCoords
    ? [event.latitude as number, event.longitude as number]
    : (event.location ? findVenue(event.location) : null) ?? fallbackCoords

  return {
    title: event.title,
    location: event.location?.trim() || 'UC Santa Cruz',
    coords,
  }
}

export default function EventDetails({ event, onClose, onInterestChange }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // Track copy progress so the popup can show success or a manual-copy option.
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')
  const [shareUrl, setShareUrl] = useState('')
  const [geocodedCoords, setGeocodedCoords] = useState<LatLng | null>(null)
  const [directionsUrl, setDirectionsUrl] = useState('')
  const [directionsStatus, setDirectionsStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  useEffect(() => {
    setGeocodedCoords(null)

    const hasExplicitCoords =
      typeof event.latitude === 'number' &&
      typeof event.longitude === 'number' &&
      !Number.isNaN(event.latitude) &&
      !Number.isNaN(event.longitude)

    if (hasExplicitCoords) return

    const trimmed = event.location?.trim()
    if (!trimmed || findVenue(trimmed)) return

    const controller = new AbortController()
    const query = encodeURIComponent(`${trimmed}, Santa Cruz, CA`)

    fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${query}&limit=1`, {
      signal: controller.signal,
    })
      .then((res) => res.json())
      .then((results) => {
        if (Array.isArray(results) && results.length > 0) {
          setGeocodedCoords([parseFloat(results[0].lat), parseFloat(results[0].lon)])
        }
      })
      .catch(() => {})

    return () => controller.abort()
  }, [event.id, event.location, event.latitude, event.longitude])

  const destination = getEventDestination(event, geocodedCoords)
  const handleDirections = async () => {
    const target = destination.coords
      ? `${destination.coords[0]},${destination.coords[1]}`
      : `${destination.location}, Santa Cruz, CA`

    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(target)}`
    setDirectionsUrl(url)

    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url)
      setDirectionsStatus('copied')
    } catch {
      setDirectionsStatus('failed')
    }
  }

  const copyLink = async () => {
    // Share only the site address and event ID, leaving out filters and login data.
    // Encoding keeps special characters in an ID from changing the URL's meaning.
    const url = `${window.location.origin}/?event=${encodeURIComponent(String(event.id))}`
    setShareUrl(url)
    setCopyStatus('copying')
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable')
      await navigator.clipboard.writeText(url)
      // Report success only after the browser finishes writing to the clipboard.
      setCopyStatus('copied')
    } catch {
      // Some browsers block clipboard access; let the visitor copy the URL manually.
      setCopyStatus('manual')
    }
  }

  useEffect(() => {
    const dialog = dialogRef.current
    const previousOverflow = document.body.style.overflow
    dialog?.showModal()
    document.body.style.overflow = 'hidden'

    return () => {
      dialog?.close()
      document.body.style.overflow = previousOverflow
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="event-details-title"
      onClose={(closeEvent) => {
        if (!closeEvent.currentTarget.open) onClose()
      }}
      onClick={(clickEvent) => {
        if (clickEvent.target === clickEvent.currentTarget) {
          clickEvent.currentTarget.close()
        }
      }}
      className="m-auto max-h-[90dvh] w-[calc(100%_-_2rem)] max-w-lg overflow-y-auto rounded-2xl border-0 bg-white p-0 text-slate-700 shadow-2xl backdrop:bg-black/50"
    >
      <div className="p-6 sm:p-8">
        <div className="mb-6 flex items-start justify-between gap-4">
          <div className="min-w-0 flex-1">
            <h2 id="event-details-title" className="min-w-0 break-words text-2xl font-bold text-[#101840] mb-2">
              {event.title}
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              {event.event_type && (
                <span className="px-3 py-1 bg-rose-200 text-rose-800 rounded-full text-xs font-semibold">
                  {event.event_type}
                </span>
              )}
              {event.college && (
                <span className="px-3 py-1 bg-emerald-700 text-white rounded-full text-xs font-semibold">
                  {event.college}
                </span>
              )}
              {event.food && (
                <span className="px-3 py-1 bg-blue-600 text-white rounded-full text-xs font-semibold">
                  Free Food
                </span>
              )}
            </div>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => dialogRef.current?.close()}
            aria-label="Close event details"
            className="shrink-0 rounded-full px-3 py-1 text-xl text-slate-500 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#101840]"
          >
            ×
          </button>
        </div>

        {event.flyer_url && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={event.flyer_url}
            alt={`Flyer for ${event.title}`}
            className="mb-6 max-h-96 w-full rounded-lg border border-slate-200 object-contain"
          />
        )}   
        
        <dl className="space-y-5 text-sm">
          <div>
            <dt className="mb-1 font-bold text-[#101840]">Description</dt>
            <dd className="whitespace-pre-wrap break-words">{event.description?.trim() || 'No description provided.'}</dd>
          </div>
          <div>
            <dt className="mb-1 font-bold text-[#101840]">Location</dt>
            <dd className="break-words">{event.location?.trim() || 'Location to be announced.'}</dd>
          </div>
          <div>
            <dt className="mb-1 font-bold text-[#101840]">Starts (Pacific)</dt>
            <dd>{formatDateTime(event.start_time)}</dd>
          </div>
          <div>
            <dt className="mb-1 font-bold text-[#101840]">Ends (Pacific)</dt>
            <dd>{formatDateTime(event.end_time)}</dd>
          </div>
        </dl>
        {/* Interest is an account bookmark; RSVP remains a separate action. */}
        <EventInterest
          eventId={event.id}
          onChange={(value) => onInterestChange?.(event.id, value)}
        />
        {event.rsvp_enabled && (
          <RsvpSection
            eventId={event.id}
            rsvpLimit={event.rsvp_limit ?? null}
            createdBy={event.created_by ?? null}
          />
        )}
        <div className="mt-6 border-t border-slate-200 pt-5">
          <button
            type="button"
            onClick={copyLink}
            disabled={copyStatus === 'copying'}
            className="rounded-full bg-[#101840] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1d296b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101840] disabled:opacity-60"
          >
            Copy link
          </button>
          {/* The status role lets screen readers announce the copy result. */}
          <p role="status" className="mt-2 text-sm text-slate-600">
            {copyStatus === 'copied' ? 'Link copied!' : copyStatus === 'manual' ? 'Copy this link manually.' : ''}
          </p>
          {copyStatus === 'manual' && (
            <label className="mt-3 block text-sm font-semibold text-[#101840]">
              Event link
              <input
                type="text"
                readOnly
                value={shareUrl}
                onFocus={(e) => e.currentTarget.select()}
                className="mt-1 w-full rounded-md border border-slate-300 p-2 text-sm font-normal text-slate-700"
              />
            </label>
          )}
        </div>

        {/* Map view between Copy link and Get Directions */}
        {event.location?.trim() && (
          <div className="mt-4">
            <MapView destination={destination} />
          </div>
        )}

        {event.location?.trim() && (
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={handleDirections}
              className="w-full rounded-full bg-[#101840] px-4 py-2.5 text-sm font-bold text-amber-400 transition hover:bg-[#1d296b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101840]"
            >
              Get Directions
            </button>

            {directionsStatus !== 'idle' && (
              <div role="status" className="flex flex-col gap-2">
                <p className="text-center text-sm text-slate-600">
                  {directionsStatus === 'copied'
                    ? 'Google Maps link copied!'
                    : 'Copy this link manually.'}
                </p>

                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block w-full rounded-full border-2 border-[#101840] bg-white px-4 py-2.5 text-center text-sm font-bold text-[#101840] transition hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#101840]"
                >
                  Open in Google Maps
                </a>

                {directionsStatus === 'failed' && (
                  <input
                    type="text"
                    readOnly
                    value={directionsUrl}
                    onFocus={(e) => e.currentTarget.select()}
                    className="w-full rounded-md border border-slate-300 p-2 text-sm text-slate-700"
                  />
                )}
              </div>
            )}
          </div>
        )}

      </div>
    </dialog>
  )
}

//want edits from US-3.3.1 to show up in PR
