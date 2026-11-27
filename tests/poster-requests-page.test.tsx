import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

// Authentication, the calendar, and unrelated UI are external to this feature.
// vi.hoisted lets each test change the session before rendering.
const mocks = vi.hoisted(() => ({
  session: { data: null, isPending: false } as {
    data: { user: { id: string; role?: string } } | null
    isPending: boolean
  },
}))

vi.mock('next/dynamic', () => ({
  default: () => function Stub() {
    return <div />
  },
}))
vi.mock('@/lib/auth-client', () => ({
  authClient: { useSession: () => mocks.session },
}))
vi.mock('@/app/PageHeader', () => ({
  default: () => <header aria-label="Page header" />,
}))
vi.mock('@/app/ProfileButton', () => ({ default: () => <div /> }))
vi.mock('@/app/RoleChooser', () => ({ default: () => null }))

import SideMenu from '@/app/SideMenu'
import PosterRequestsPage from '@/app/posterRequests/page'
import Home from '@/app/page'

const signInAs = (role?: string) => {
  mocks.session = { data: { user: { id: 'u1', role } }, isPending: false }
}

const sampleRequests = [
  {
    id: '1',
    description: 'A board game night in the dorms',
    event_type: 'Social',
    created_at: '2026-11-20T18:00:00.000Z',
  },
  {
    id: '2',
    description: 'Resume review session',
    event_type: 'Career',
    created_at: '2026-11-18T09:30:00.000Z',
  },
]

// A fresh Response per call, because a body can only be read once and sorting re-fetches
const mockRequests = (requests: unknown[] = sampleRequests) =>
  vi.mocked(fetch).mockImplementation(async () => Response.json({ requests }))

const getSortBy = () => screen.getByRole('combobox', { name: /sort by/i })
const getOrder = () => screen.getByRole('combobox', { name: /^order$/i })
const optionLabels = (select: HTMLElement) =>
  within(select).getAllByRole('option').map((o) => o.textContent)

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json([])))
  vi.stubGlobal('localStorage', window.localStorage)
  window.history.replaceState(null, '', '/')
  mocks.session = { data: null, isPending: false }
})

// ---------- SideMenu ----------

test('menu shows Event Requests to posters and links to /posterRequests', () => {
  render(<SideMenu open onClose={() => {}} isPoster />)
  expect(screen.getByRole('link', { name: 'Event Requests' })).toHaveAttribute('href', '/posterRequests')
})

test('menu hides Event Requests from non-posters', () => {
  render(<SideMenu open onClose={() => {}} isPoster={false} />)
  expect(screen.queryByRole('link', { name: 'Event Requests' })).not.toBeInTheDocument()
})

test('menu hides Event Requests when isPoster is not provided', () => {
  render(<SideMenu open onClose={() => {}} />)
  expect(screen.queryByRole('link', { name: 'Event Requests' })).not.toBeInTheDocument()
})

test('menu keeps the existing links for everyone', () => {
  render(<SideMenu open onClose={() => {}} />)
  expect(screen.getByRole('link', { name: 'Calendar' })).toHaveAttribute('href', '/')
  expect(screen.getByRole('link', { name: 'Request an Event' })).toHaveAttribute('href', '/request')
  expect(screen.getByRole('link', { name: 'Feedback' })).toHaveAttribute('href', '/feedback')
})

test('menu closes when the Event Requests link is clicked', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(<SideMenu open onClose={onClose} isPoster />)
  await user.click(screen.getByRole('link', { name: 'Event Requests' }))
  expect(onClose).toHaveBeenCalled()
})

test('menu closes with the Escape key', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  render(<SideMenu open onClose={onClose} isPoster />)
  await user.keyboard('{Escape}')
  expect(onClose).toHaveBeenCalled()
})

test('menu closes when the backdrop is clicked', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const { container } = render(<SideMenu open onClose={onClose} isPoster />)
  await user.click(container.firstElementChild as HTMLElement)
  expect(onClose).toHaveBeenCalled()
})

// ---------- Home passes the right flag to the menu ----------

test('Home menu shows Event Requests for a poster', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  render(<Home />)
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(screen.getByRole('link', { name: 'Event Requests' })).toHaveAttribute('href', '/posterRequests')
})

test('Home menu hides Event Requests for an attendee', async () => {
  const user = userEvent.setup()
  signInAs('attendee')
  render(<Home />)
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(screen.queryByRole('link', { name: 'Event Requests', hidden: true })).not.toBeInTheDocument()
})

test('Home menu hides Event Requests for a signed-out visitor', async () => {
  const user = userEvent.setup()
  render(<Home />)
  await user.click(screen.getByRole('button', { name: 'Open menu' }))
  expect(screen.queryByRole('link', { name: 'Event Requests', hidden: true })).not.toBeInTheDocument()
})

// ---------- /posterRequests page ----------

test('page renders the header and main area for a poster', async () => {
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  expect(screen.getByRole('banner', { name: 'Page header' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(await screen.findByText('A board game night in the dorms')).toBeInTheDocument()
})

test('page shows a loading state while the session is pending and does not fetch', () => {
  mocks.session = { data: null, isPending: true }
  render(<PosterRequestsPage />)
  expect(screen.getByText('Loading...')).toBeInTheDocument()
  expect(fetch).not.toHaveBeenCalled()
})

test('page tells signed-out visitors that only posters can view requests', () => {
  render(<PosterRequestsPage />)
  expect(screen.getByText(/only posters can view event requests/i)).toBeInTheDocument()
  expect(fetch).not.toHaveBeenCalled()
})

test('page hides requests and sort controls from non-posters', () => {
  signInAs('attendee')
  render(<PosterRequestsPage />)
  expect(screen.getByText(/only posters can view event requests/i)).toBeInTheDocument()
  expect(screen.queryByRole('combobox', { name: /sort by/i })).not.toBeInTheDocument()
  expect(fetch).not.toHaveBeenCalled()
})

test('page fetches newest first by default', async () => {
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  expect(fetch).toHaveBeenCalledTimes(1)
  expect(fetch).toHaveBeenCalledWith('/api/event-requests?sort=created&order=desc')
  expect(getSortBy()).toHaveValue('created')
  expect(optionLabels(getOrder())).toEqual(['Newest first', 'Oldest first'])
})

test('page shows each request with its type, description, and timestamp', async () => {
  signInAs('poster')
  mockRequests()
  const { container } = render(<PosterRequestsPage />)
  expect(await screen.findByText('Social')).toBeInTheDocument()
  expect(screen.getByText('Career')).toBeInTheDocument()
  expect(screen.getByText('Resume review session')).toBeInTheDocument()
  const times = container.querySelectorAll('time')
  expect(times).toHaveLength(2)
  expect(times[0]).toHaveAttribute('datetime', sampleRequests[0].created_at)
})

test('page keeps the order the API returned', async () => {
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  const items = await screen.findAllByRole('listitem')
  expect(items[0]).toHaveTextContent('Social')
  expect(items[1]).toHaveTextContent('Career')
})

test('page shows an empty state when there are no requests', async () => {
  signInAs('poster')
  mockRequests([])
  render(<PosterRequestsPage />)
  expect(await screen.findByText('No event requests yet.')).toBeInTheDocument()
  expect(screen.queryByRole('list')).not.toBeInTheDocument()
})

test('page shows an error when the API responds with a failure', async () => {
  signInAs('poster')
  vi.mocked(fetch).mockResolvedValue(Response.json({ error: 'Forbidden' }, { status: 403 }))
  render(<PosterRequestsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't load requests/i)
})

test('page shows an error when the network request fails', async () => {
  signInAs('poster')
  vi.mocked(fetch).mockRejectedValue(new Error('Network down'))
  render(<PosterRequestsPage />)
  expect(await screen.findByRole('alert')).toHaveTextContent(/couldn't load requests/i)
})

test('choosing Oldest first re-fetches in ascending order', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  await user.selectOptions(getOrder(), 'asc')
  await waitFor(() =>
    expect(fetch).toHaveBeenLastCalledWith('/api/event-requests?sort=created&order=asc')
  )
})

test('sorting by event type defaults to A to Z', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  await user.selectOptions(getSortBy(), 'type')
  await waitFor(() =>
    expect(fetch).toHaveBeenLastCalledWith('/api/event-requests?sort=type&order=asc')
  )
  expect(getOrder()).toHaveValue('asc')
  expect(optionLabels(getOrder())).toEqual(['A to Z', 'Z to A'])
})

test('type sort pairs each order label with the correct value', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  await user.selectOptions(getSortBy(), 'type')
  const options = within(getOrder()).getAllByRole('option') as HTMLOptionElement[]
  expect(options.map((o) => [o.textContent, o.value])).toEqual([
    ['A to Z', 'asc'],
    ['Z to A', 'desc'],
  ])
})

test('reversing the type sort re-fetches Z to A', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  await user.selectOptions(getSortBy(), 'type')
  await user.selectOptions(getOrder(), 'desc')
  await waitFor(() =>
    expect(fetch).toHaveBeenLastCalledWith('/api/event-requests?sort=type&order=desc')
  )
})

test('switching back to time created resets to newest first', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  await user.selectOptions(getSortBy(), 'type')
  await user.selectOptions(getOrder(), 'desc')
  await user.selectOptions(getSortBy(), 'created')
  await waitFor(() =>
    expect(fetch).toHaveBeenLastCalledWith('/api/event-requests?sort=created&order=desc')
  )
  expect(getOrder()).toHaveValue('desc')
  expect(optionLabels(getOrder())).toEqual(['Newest first', 'Oldest first'])
})

test('page shows the rows returned for the new sort', async () => {
  const user = userEvent.setup()
  signInAs('poster')
  mockRequests()
  render(<PosterRequestsPage />)
  await screen.findByText('Social')
  mockRequests([sampleRequests[1], sampleRequests[0]]) // Career now comes first
  await user.selectOptions(getSortBy(), 'type')
  await waitFor(() => {
    const items = screen.getAllByRole('listitem')
    expect(items[0]).toHaveTextContent('Career')
    expect(items[1]).toHaveTextContent('Social')
  })
})
