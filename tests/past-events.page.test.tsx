import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, within } from '@testing-library/react'
import PastEventsPage from '@/app/past-events/page'

vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: () => ({ data: null, isPending: false }) } }))
vi.mock('@/app/EventDetails', () => ({ default: ({ event, onClose }: { event: { title: string }; onClose: () => void }) => (
  <div role="dialog" aria-label={event.title}><button onClick={onClose}>Close details</button></div>
) }))
const fetchMock = vi.fn()
beforeEach(() => {
  vi.clearAllMocks()
  vi.stubGlobal('fetch', fetchMock)
})

it('loads past events, opens details and keeps menu navigation available to guests', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => [{ id: 42, title: 'Past Campus Night', start_time: '2026-11-01T02:00:00Z', end_time: null, location: 'Cowell' }] })
  render(<PastEventsPage />)
  expect(screen.getByText('Loading past events...')).toBeInTheDocument()
  fireEvent.click(await screen.findByRole('button', { name: /Past Campus Night/ }))
  const dialog = screen.getByRole('dialog', { name: 'Past Campus Night' })
  fireEvent.click(within(dialog).getByRole('button', { name: 'Close details' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(screen.getByRole('link', { name: 'Past Events' })).toHaveAttribute('href', '/past-events')
  expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute('href', '/')
  expect(screen.getByText(/Oct 31, 2026/)).toBeInTheDocument()
})

it('shows an empty state', async () => {
  fetchMock.mockResolvedValue({ ok: true, json: async () => [] })
  render(<PastEventsPage />)
  expect(await screen.findByText('No past events yet.')).toBeInTheDocument()
})

it('shows a load error and lets the viewer retry', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce({ ok: true, json: async () => [] })
  render(<PastEventsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent('Unable to load past events.')
  fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
  await screen.findByText('No past events yet.')
})

it('cancels a pending request when the viewer navigates away', () => {
  fetchMock.mockImplementationOnce(() => new Promise(() => {}))
  const view = render(<PastEventsPage />)
  const signal = fetchMock.mock.calls[0][1].signal as AbortSignal
  expect(signal.aborted).toBe(false)
  view.unmount()
  expect(signal.aborted).toBe(true)
})
