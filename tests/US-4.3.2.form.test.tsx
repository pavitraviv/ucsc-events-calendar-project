import { it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import EventForm, { type NewEvent } from '@/app/EventForm'

const savedEvent: NewEvent = {
  title: 'Game Night', date: '2026-12-01', startTime: '18:00', endTime: '20:00',
  location: 'Stevenson Event Center', college: 'Stevenson', eventType: 'Social',
  description: '', food: false, flyer: null, rsvpEnabled: true, rsvpLimit: '25',
}

it('US-4.3.2 shows the RSVP limit box only when Require RSVP is checked', () => {
  render(<EventForm onClose={() => {}} onSubmit={vi.fn()} />)
  expect(screen.queryByLabelText('RSVP limit')).toBeNull()
  fireEvent.click(screen.getByLabelText(/Require RSVP/))
  expect(screen.getByLabelText('RSVP limit')).toBeTruthy()
})

it('US-4.3.2 shows an error and does not save an invalid limit', async () => {
  const onSubmit = vi.fn()
  render(<EventForm onClose={() => {}} onSubmit={onSubmit} initialEvent={{ ...savedEvent, rsvpLimit: '0' }} />)
  fireEvent.submit(screen.getByLabelText('RSVP limit').closest('form')!)
  expect(await screen.findByText('RSVP limit must be a whole number of at least 1.')).toBeTruthy()
  expect(onSubmit).not.toHaveBeenCalled()
})

it('US-4.3.2 pre-fills the saved RSVP limit in edit mode', () => {
  render(<EventForm onClose={() => {}} onSubmit={vi.fn()} initialEvent={savedEvent} />)
  expect((screen.getByLabelText('RSVP limit') as HTMLInputElement).value).toBe('25')
})