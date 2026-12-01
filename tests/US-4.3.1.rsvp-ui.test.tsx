import { it, expect, vi, beforeAll, beforeEach } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'

const state = vi.hoisted(() => ({ session: null as null | { user: { id: string } } }))

vi.mock('@/lib/auth-client', () => ({
  authClient: { useSession: () => ({ data: state.session }) },
}))

import EventForm from '@/app/EventForm'
import RsvpSection from '@/app/RsvpSection'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

const event: CalendarEvent = {
  id: 1, title: 'Game Night', description: 'Board games', location: 'Stevenson Event Center',
  start_time: '2026-12-01T18:00:00-08:00', end_time: '2026-12-01T20:00:00-08:00',
  rsvp_enabled: true,
}

beforeAll(() => {
    // The test browser doesn't support popups, so fake opening and closing them
    HTMLDialogElement.prototype.showModal = function (this: HTMLDialogElement) {
      this.setAttribute('open', '')
    }
    HTMLDialogElement.prototype.close = function (this: HTMLDialogElement) {
      this.removeAttribute('open')
    }
  })

beforeEach(() => {
  state.session = { user: { id: 'user-1' } }
  vi.unstubAllGlobals()
})

it('US-4.3.1 shows the Require RSVP checkbox unchecked for a new event', () => {
  render(<EventForm onClose={() => {}} onSubmit={vi.fn()} />)
  expect((screen.getByLabelText(/Require RSVP/) as HTMLInputElement).checked).toBe(false)
})

it('US-4.3.1 shows the RSVP boxes on an event with RSVP turned on', () => {
  render(<EventDetails event={event} onClose={() => {}} />)
  expect(screen.getByLabelText('First name')).toBeTruthy()
  expect(screen.getByLabelText('Last name')).toBeTruthy()
  expect(screen.getByLabelText('Student ID')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'RSVP' })).toBeTruthy()
})

it('US-4.3.1 shows no RSVP section on an event with RSVP turned off', () => {
  render(<EventDetails event={{ ...event, rsvp_enabled: false }} onClose={() => {}} />)
  expect(screen.queryByLabelText('Student ID')).toBeNull()
})

it('US-4.3.1 asks signed-out users to sign in', () => {
  state.session = null
  render(<RsvpSection eventId={1} />)
  expect(screen.getByText('Sign in to RSVP')).toBeTruthy()
  expect(screen.queryByLabelText('Student ID')).toBeNull()
})

it('US-4.3.1 shows a confirmation after a valid RSVP', async () => {
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ rsvped: true }), { status: 201 })))
  render(<RsvpSection eventId={1} />)
  fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Sammy' } })
  fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Slug' } })
  fireEvent.change(screen.getByLabelText('Student ID'), { target: { value: '1234567' } })
  fireEvent.click(screen.getByRole('button', { name: 'RSVP' }))
  expect(await screen.findByText("You're RSVPed!")).toBeTruthy()
})

it('US-4.3.1 shows an error and does not send an invalid student ID', async () => {
    const fetchMock = vi.fn(async () => new Response(JSON.stringify({}), { status: 200 }))
    vi.stubGlobal('fetch', fetchMock)
    render(<RsvpSection eventId={1} />)
    fireEvent.change(screen.getByLabelText('First name'), { target: { value: 'Sammy' } })
    fireEvent.change(screen.getByLabelText('Last name'), { target: { value: 'Slug' } })
    fireEvent.change(screen.getByLabelText('Student ID'), { target: { value: '123' } })
    fireEvent.click(screen.getByRole('button', { name: 'RSVP' }))
    expect(await screen.findByText('Enter a valid 7-digit student ID.')).toBeTruthy()
    const postCalls = fetchMock.mock.calls.filter(
      (call) => (call as unknown[])[1] && ((call as unknown[])[1] as RequestInit).method === 'POST',
    )
    expect(postCalls).toHaveLength(0)
  })