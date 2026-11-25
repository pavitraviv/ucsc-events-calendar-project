import { render, screen } from '@testing-library/react'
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

test('page renders the header and the embedded content area', () => {
  signInAs('poster')
  render(<PosterRequestsPage />)
  expect(screen.getByRole('banner', { name: 'Page header' })).toBeInTheDocument()
  expect(screen.getByRole('main')).toBeInTheDocument()
  expect(screen.getByTitle('Temp')).toBeInTheDocument()
})
