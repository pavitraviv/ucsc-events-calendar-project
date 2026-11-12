import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

// Calendar rendering and authentication are external to shared-link resolution.
vi.mock('next/dynamic', () => ({
  default: () => function Calendar({ events = [], eventClick }: {
    events?: { id: string; title: string }[]
    eventClick: (info: { event: { id: string }; jsEvent: { preventDefault: () => void } }) => void
  }) {
    return <div aria-label="Calendar">{events.map(event => (
      <button key={event.id} onClick={() => eventClick({ event, jsEvent: { preventDefault() {} } })}>
        {event.title}
      </button>
    ))}</div>
  },
}))
vi.mock('@/lib/auth-client', () => ({ authClient: { useSession: () => ({ data: null }) } }))
import Home from '@/app/page'

const event = {
  id: 42, title: 'Future campus gathering', description: 'Meet other students',
  location: 'Cowell', start_time: '2028-12-01T18:00:00Z', end_time: null,
}
const fetchMock = vi.fn()

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock)
  vi.stubGlobal('localStorage', window.localStorage)
  fetchMock.mockReset()
})

function respondToEvent(response: () => Promise<Response>) {
  fetchMock.mockImplementation((url: string) => url.startsWith('/api/events/')
    ? response()
    : Promise.resolve(Response.json([])))
}

test('US-3.2.1 opens a shared event for a signed-out visitor on load and refresh (AC3)', async () => {
  window.history.replaceState(null, '', '/?event=42&search=other')
  respondToEvent(async () => Response.json(event))
  const first = render(<Home />)
  expect(await screen.findByRole('dialog', { name: event.title })).toBeInTheDocument()
  expect(screen.getByText('Cowell')).toBeInTheDocument()
  expect(screen.getByText('Meet other students')).toBeInTheDocument()
  expect(screen.getByText(/2028/)).toBeInTheDocument()
  expect(fetchMock).toHaveBeenCalledWith('/api/events/42', expect.objectContaining({ signal: expect.any(AbortSignal) }))
  first.unmount()
  render(<Home />)
  expect(await screen.findByRole('dialog', { name: event.title })).toBeInTheDocument()
})

test('US-3.2.1 displays loading until the selected event arrives (AC5)', async () => {
  window.history.replaceState(null, '', '/?event=42')
  let finish!: (response: Response) => void
  respondToEvent(() => new Promise(resolve => { finish = resolve }))
  render(<Home />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading event...')
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  await act(async () => finish(Response.json(event)))
  expect(await screen.findByRole('dialog', { name: event.title })).toBeInTheDocument()
  expect(screen.queryByText('Loading event...')).not.toBeInTheDocument()
})

test.each([404, 500, 'network'])('US-3.2.1 reports %s without opening an unrelated event (AC5)', async failure => {
  window.history.replaceState(null, '', '/?event=42')
  respondToEvent(async () => {
    if (failure === 'network') throw new Error('Offline')
    return Response.json({ error: 'Failure' }, { status: failure as number })
  })
  render(<Home />)
  const message = failure === 404 ? 'Event not found' : 'Unable to load event. Please try again.'
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(message))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('US-3.2.1 leaves the normal calendar alone without an event query (AC5)', async () => {
  respondToEvent(async () => Response.json(event))
  render(<Home />)
  expect(screen.getByRole('heading', { name: 'UCSC Events Calendar' })).toBeInTheDocument()
  await waitFor(() => expect(fetchMock).toHaveBeenCalled())
  expect(fetchMock.mock.calls.some(([url]) => url.startsWith('/api/events/'))).toBe(false)
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByText('Loading event...')).not.toBeInTheDocument()
})

test('US-3.2.1 treats an empty event query as a missing event (AC5)', async () => {
  window.history.replaceState(null, '', '/?event=')
  respondToEvent(async () => Response.json(event))
  render(<Home />)
  expect(await screen.findByText('Event not found')).toBeInTheDocument()
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('US-3.2.1 clears only the event parameter when closing shared details', async () => {
  const user = userEvent.setup()
  window.history.replaceState(null, '', '/?event=42&search=other#calendar')
  respondToEvent(async () => Response.json(event))
  render(<Home />)
  await screen.findByRole('dialog', { name: event.title })
  await user.click(screen.getByRole('button', { name: 'Close event details' }))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(window.location.search).toBe('?search=other')
  expect(window.location.hash).toBe('#calendar')
})

test('US-3.2.1 ignores an event request that resolves after unmounting', async () => {
  window.history.replaceState(null, '', '/?event=42')
  let finish!: (response: Response) => void
  respondToEvent(() => new Promise(resolve => { finish = resolve }))
  const first = render(<Home />)
  expect(screen.getByRole('status')).toHaveTextContent('Loading event...')
  first.unmount()
  window.history.replaceState(null, '', '/')
  render(<Home />)
  await act(async () => finish(Response.json(event)))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
})

test('US-3.2.1 does not reopen shared details after the visitor dismisses an event', async () => {
  const user = userEvent.setup()
  window.history.replaceState(null, '', '/?event=77')
  let finish!: (response: Response) => void
  fetchMock.mockImplementation((url: string) => url.startsWith('/api/events/')
    ? new Promise(resolve => { finish = resolve })
    : Promise.resolve(Response.json([event])))
  render(<Home />)
  await user.click(await screen.findByRole('button', { name: event.title }))
  await screen.findByRole('dialog', { name: event.title })
  await user.click(screen.getByRole('button', { name: 'Close event details' }))
  await act(async () => finish(Response.json({ ...event, id: 77, title: 'Delayed shared event' })))
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  expect(screen.queryByText('Loading event...')).not.toBeInTheDocument()
  expect(window.location.search).toBe('')
})
