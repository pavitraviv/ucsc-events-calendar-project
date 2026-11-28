import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import EventDetails, { type CalendarEvent } from '@/app/EventDetails'

// Avoid rendering nested child network/UI in modal map tests
vi.mock('@/app/RsvpSection', () => ({
  default: () => <div data-testid="rsvp-section" />,
}))

vi.mock('@/app/EventInterest', () => ({
  default: () => <div data-testid="event-interest" />,
}))

// Capture the destination prop passed to MapView so we can assert pin coordinates
const mapViewSpy = vi.fn()

vi.mock('next/dynamic', () => ({
  default: () => {
    return function MockDynamicMapView(props: {
      destination?: { title: string; location: string; coords: [number, number] | null } | null
    }) {
      mapViewSpy(props.destination)
      return (
        <div
          data-testid="popup-map-view"
          data-dest-title={props.destination?.title ?? ''}
          data-dest-location={props.destination?.location ?? ''}
          data-dest-coords={
            props.destination?.coords ? JSON.stringify(props.destination.coords) : 'null'
          }
        />
      )
    }
  },
}))

const baseEvent: CalendarEvent = {
  id: 'evt-101',
  title: 'Spring Info Session',
  description: 'Come learn about campus programs.',
  location: 'Cowell College',
  start_time: '2026-11-26T18:00:00.000Z',
  end_time: '2026-11-26T19:30:00.000Z',
}

describe('EventDetails map placement and location pin accuracy', () => {
  beforeEach(() => {
    mapViewSpy.mockClear()
    // jsdom does not implement HTMLDialogElement.showModal / close natively
    HTMLDialogElement.prototype.showModal =
      HTMLDialogElement.prototype.showModal ??
      vi.fn(function (this: HTMLDialogElement) {
        this.setAttribute('open', 'true')
      })
    HTMLDialogElement.prototype.close =
      HTMLDialogElement.prototype.close ??
      vi.fn(function (this: HTMLDialogElement) {
        this.removeAttribute('open')
      })
  })

  it('2. renders the map inside the event details pop-up between Copy link and Get Directions', async () => {
    render(
      <EventDetails event={baseEvent} onClose={vi.fn()}/>
    )

    const dialog = screen.getByRole('dialog')
    const copyBtn = screen.getByRole('button', { name: /copy link/i })
    const directionsBtn = screen.getByRole('button', { name: /get directions/i })
    const mapEl = await screen.findByTestId('popup-map-view')

    // Map is inside the pop-up dialog
    expect(dialog).toContainElement(mapEl)

    // Map appears after "Copy link" and before "Get Directions" in DOM order
    expect(
      copyBtn.compareDocumentPosition(mapEl) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
    expect(
      mapEl.compareDocumentPosition(directionsBtn) & Node.DOCUMENT_POSITION_FOLLOWING
    ).toBeTruthy()
  })

  it('3. resolves pin coordinates to match a known campus venue location', async () => {
    render(
      <EventDetails
        event={{ ...baseEvent, location: 'McHenry Library' }}
        onClose={vi.fn()}
      />
    )

    await waitFor(() => {
      const lastCall = mapViewSpy.mock.calls.at(-1)?.[0]
      expect(lastCall).toEqual({
        title: 'Spring Info Session',
        location: 'McHenry Library',
        coords: [36.9962, -122.0584],
      })
    })
  })

  it('3. prefers explicit event latitude and longitude when provided', async () => {
    render(
      <EventDetails
        event={{
          ...baseEvent,
          location: 'Custom Spot',
          latitude: 36.9999,
          longitude: -122.0527,
        }}
        onClose={vi.fn()}
      />
    )

    await waitFor(() => {
      const lastCall = mapViewSpy.mock.calls.at(-1)?.[0]
      expect(lastCall?.coords).toEqual([36.9999, -122.0527])
    })
  })
})