'use client'

import { useState } from 'react'
import { VENUE_NAMES, findVenue } from '@/lib/venues'
import { validateRsvpLimit } from '@/lib/rsvp'

export type NewEvent = {
  title: string
  date: string
  startTime: string
  endTime: string
  location: string
  college: string
  eventType: string
  description: string
  food: boolean
  rsvpEnabled: boolean
  rsvpLimit: string
  flyer: File | null
  removeFlyer?: boolean //remove flyer
}

const emptyEvent: NewEvent = {
  title: '', date: '', startTime: '', endTime: '', location: '',
  college: '', eventType: '', description: '', food: false, flyer: null, rsvpEnabled: false, rsvpLimit: '',
}

const colleges = ['Not college-specific', 'Cowell', 'Stevenson', 'Crown', 'Merrill', 'Porter',
  'Kresge', 'Oakes', 'Rachel Carson', 'College Nine', 'John R. Lewis']
const eventTypes = ['Social', 'Academic', 'Career', 'Club', 'Arts', 'Sports', 'Other']

type Props = {
    onClose: () => void
    onSubmit: (event: NewEvent) => Promise<void>
    initialEvent?: NewEvent
    existingFlyerUrl?: string
    onDelete?: () => Promise<void>
  }
  
  export default function EventForm({ onClose, onSubmit, initialEvent, existingFlyerUrl, onDelete }: Props) {
    const [form, setForm] = useState<NewEvent>(initialEvent ?? emptyEvent)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState('')
    const [changed, setChanged] = useState(false)
    const isEditing = !!initialEvent

    const update = (field: keyof NewEvent, value: string | boolean | File | null) => {
        setForm({ ...form, [field]: value })
        setChanged(true)
    }

  const [preview, setPreview] = useState<string | null>(existingFlyerUrl ?? null)
  const handleFlyer = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null
    if (file && file.size > 4 * 1024 * 1024) { //flyer must be smaller than 5MB
      setError('The flyer has to be smaller than 5 MB.')
      e.target.value = ''
      return
    }
    setError('')
    setForm({ ...form, flyer: file, removeFlyer: false }) //flyer can be removed
    setChanged(true) 
    setPreview(file ? URL.createObjectURL(file) : null)
  }

    const handleRemoveFlyer = () => { //removeflyer function
      setForm({ ...form, flyer: null, removeFlyer: true })
      setChanged(true)
      setPreview(null)
      const input = document.getElementById('flyer') as HTMLInputElement | null
      if (input) input.value = ''
    }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (form.endTime <= form.startTime) {
      setError('End time has to be after the start time.')
      return
    }
    const limitError = form.rsvpEnabled ? validateRsvpLimit(form.rsvpLimit) : null
    if (limitError) {
      setError(limitError)
      return
    }
    setSaving(true)
    setError('')
    try {
      await onSubmit(form)
      onClose()
    } catch {
      setError('Something went wrong saving the event. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const handleDelete = async () => {
    if (!onDelete) return
    if (!window.confirm('Delete this event? This cannot be undone.')) return
    setSaving(true)
    setError('')
    try {
      await onDelete()
      onClose()
    } catch {
      setError('Something went wrong deleting the event. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const inputClass =
    'w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#101840]'
  const labelClass = 'block text-sm font-semibold text-[#101840] mb-1'

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-8 shadow-2xl">
        <h2 className="text-2xl font-bold text-[#101840] mb-6">
          {isEditing ? 'Edit Event' : 'Post an Event'}
        </h2>

        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <div>
            <label htmlFor="title" className={labelClass}>Event name</label>
            <input id="title" required className={inputClass}
              value={form.title} onChange={(e) => update('title', e.target.value)} />
          </div>

          <div>
            <label htmlFor="date" className={labelClass}>Date</label>
            <input id="date" type="date" required className={inputClass}
              value={form.date} onChange={(e) => update('date', e.target.value)} />
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="startTime" className={labelClass}>Start time</label>
              <input id="startTime" type="time" required className={inputClass}
                value={form.startTime} onChange={(e) => update('startTime', e.target.value)} />
            </div>
            <div className="flex-1">
              <label htmlFor="endTime" className={labelClass}>End time</label>
              <input id="endTime" type="time" required className={inputClass}
                value={form.endTime} onChange={(e) => update('endTime', e.target.value)} />
            </div>
          </div>

          <div>
            <label htmlFor="location" className={labelClass}>Location</label>
            <input id="location" required list="venue-options"
              placeholder="e.g. Stevenson Event Center" className={inputClass}
              value={form.location} onChange={(e) => update('location', e.target.value)} />
            <datalist id="venue-options">
              {VENUE_NAMES.map((v) => <option key={v} value={v} />)}
            </datalist>
            {form.location.trim() && !findVenue(form.location) && (
              <p className="mt-1 text-xs text-slate-500">
                Not a recognized campus venue, so the map pin will be approximate. Pick a suggestion for an exact pin.
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <div className="flex-1">
              <label htmlFor="college" className={labelClass}>College</label>
              <select id="college" required className={inputClass}
                value={form.college} onChange={(e) => update('college', e.target.value)}>
                <option value="">Choose one</option>
                {colleges.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="flex-1">
              <label htmlFor="eventType" className={labelClass}>Event type</label>
              <select id="eventType" required className={inputClass}
                value={form.eventType} onChange={(e) => update('eventType', e.target.value)}>
                <option value="">Choose one</option>
                {eventTypes.map((t) => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="description" className={labelClass}>Description</label>
            <textarea id="description" rows={4} className={inputClass}
              value={form.description} onChange={(e) => update('description', e.target.value)} />
          </div>
          <div>
            <label htmlFor="flyer" className={labelClass}>Flyer (optional)</label>
            <input id="flyer" type="file" accept="image/*" onChange={handleFlyer}
              className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-full file:border-0 file:bg-[#101840] file:px-4 file:py-2 file:text-sm file:font-bold file:text-amber-400 hover:file:bg-[#1d296b]" />
            {preview && (
              <div className="mt-3"> {/*added new element*/}
                {/* eslint-disable-next-line @next/next/no-img-element */} 
                <img src={preview} alt="Flyer preview"
                  className="max-h-64 rounded-lg border border-slate-200" />
                <button type="button" onClick={handleRemoveFlyer}
                  className="mt-2 text-sm font-bold text-red-600 hover:underline">
                  Remove flyer
                </button>
              </div>
            )}
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.food}
              onChange={(e) => update('food', e.target.checked)} />
            Food will be provided
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={form.rsvpEnabled}
              onChange={(e) => update('rsvpEnabled', e.target.checked)} />
            Require RSVP (students enter their name and student ID)
          </label>
          {error && <p className="text-sm text-red-600">{error}</p>}
          {form.rsvpEnabled && (
            <div>
              <label htmlFor="rsvpLimit" className={labelClass}>RSVP limit</label>
              <input id="rsvpLimit" inputMode="numeric" placeholder="Leave blank for no limit"
                className={inputClass}
                value={form.rsvpLimit} onChange={(e) => update('rsvpLimit', e.target.value)} />
            </div>
          )}
          <div className="flex items-center justify-between gap-3 pt-2">
            {isEditing && onDelete ? (
              <button type="button" onClick={handleDelete} disabled={saving}
                className="rounded-full px-5 py-2 text-sm font-bold text-red-600 hover:bg-red-50 disabled:opacity-50">
                Delete event
              </button>
            ) : <span />}

            <div className="flex gap-3">
              <button type="button" onClick={onClose}
                className="rounded-full px-5 py-2 text-sm font-bold text-slate-600 hover:text-slate-900">
                Cancel
              </button>
              <button type="submit" disabled={saving || (isEditing && !changed)}
                className="rounded-full bg-[#101840] px-5 py-2 text-sm font-bold text-amber-400 hover:bg-[#1d296b] disabled:opacity-50">
                {saving ? 'Saving...' : isEditing ? 'Save changes' : 'Post event'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  )
}

//want edits to show up in PR for US-3.3.1