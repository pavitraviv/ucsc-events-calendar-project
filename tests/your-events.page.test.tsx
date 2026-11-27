import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import YourEventsPage from '@/app/your-events/page'
import SideMenu from '@/app/SideMenu'

const mockUseSession = vi.fn()
vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => mockUseSession(),
  },
}))

vi.mock('next/link', () => ({
  default: ({
    href,
    children,
    onClick,
    className,
  }: {
    href: string
    children: React.ReactNode
    onClick?: () => void
    className?: string
  }) => (
    <a
      href={href}
      onClick={(e) => {
        e.preventDefault()
        onClick?.()
      }}
      className={className}
    >
      {children}
    </a>
  ),
}))

vi.mock('@/app/ProfileButton', () => ({
  default: () => <div data-testid="profile-button">Profile</div>,
}))

vi.mock('@/app/EventDetails', () => ({
  default: ({ event, onClose }: { event: { title: string }; onClose: () => void }) => (
    <div role="dialog">
      <span>{event.title}</span>
      <button onClick={onClose}>Close</button>
    </div>
  ),
}))

describe('Your Events page & menu integration', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockUseSession.mockReturnValue({
      data: { user: { id: 'user-1', name: 'Test User' } },
      isPending: false,
    })
  })

  it('2 & 3. links /your-events in SideMenu options', () => {
    render(<SideMenu open={true} onClose={vi.fn()} isPoster={false} />)
    const yourEventsLink = screen.getByRole('link', { name: /your events/i })
    expect(yourEventsLink).toBeInTheDocument()
    expect(yourEventsLink).toHaveAttribute('href', '/your-events')
  })

  it('4 & 5. renders header, menu button, and lets user open menu and navigate to Calendar and other links', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ rsvpedEvents: [], createdEvents: [] }),
    }) as unknown as typeof fetch

    render(<YourEventsPage />)

    expect(screen.getByRole('banner')).toBeInTheDocument()
    expect(screen.getByRole('heading', { name: /ucsc events calendar/i })).toBeInTheDocument()
    const openMenuBtn = screen.getByRole('button', { name: /open menu/i })
    expect(openMenuBtn).toBeInTheDocument()

    fireEvent.click(openMenuBtn)

    expect(screen.getByRole('link', { name: /^calendar$/i })).toHaveAttribute('href', '/')
    expect(screen.getByRole('link', { name: /request an event/i })).toHaveAttribute(
      'href',
      '/request'
    )
    expect(screen.getByRole('link', { name: /^feedback$/i })).toHaveAttribute(
      'href',
      '/feedback'
    )
  })

  it('1 & 6. shows distinct UI sections and badges for viewer (RSVPed) vs poster (Created) future events', async () => {
    const futureDate = '2026-12-05T18:30:00.000Z'

    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rsvpedEvents: [
          {
            id: 'ev-rsvp-1',
            title: 'Viewer Future Workshop',
            description: null,
            location: 'Kresge College',
            start_time: futureDate,
            end_time: null,
          },
        ],
        createdEvents: [
          {
            id: 'ev-host-1',
            title: 'Poster Future Meetup',
            description: null,
            location: 'Science Hill',
            start_time: futureDate,
            end_time: null,
          },
        ],
      }),
    }) as unknown as typeof fetch

    render(<YourEventsPage />)

    await waitFor(() => {
      expect(screen.getByText(/events you've rsvped to \(1\)/i)).toBeInTheDocument()
      expect(screen.getByText(/events you created \(1\)/i)).toBeInTheDocument()
    })

    expect(screen.getByText('RSVPed')).toBeInTheDocument()
    expect(screen.getByText('Host')).toBeInTheDocument()
    expect(screen.getByText('Viewer Future Workshop')).toBeInTheDocument()
    expect(screen.getByText('Poster Future Meetup')).toBeInTheDocument()
  })

  it('6. shows poster-only menu link ("Event Requests") when user is a poster', async () => {
    global.fetch = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        rsvpedEvents: [],
        createdEvents: [
          {
            id: 'ev-host-1',
            title: 'Hosted Event',
            description: null,
            location: 'Cowell',
            start_time: '2026-12-10T18:00:00.000Z',
            end_time: null,
          },
        ],
      }),
    }) as unknown as typeof fetch

    render(<YourEventsPage />)

    await waitFor(() => {
      expect(screen.getByText('Hosted Event')).toBeInTheDocument()
    })

    fireEvent.click(screen.getByRole('button', { name: /open menu/i }))
    expect(screen.getByRole('link', { name: /event requests/i })).toHaveAttribute(
      'href',
      '/posterRequests'
    )
  })
})
