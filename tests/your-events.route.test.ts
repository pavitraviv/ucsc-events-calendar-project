import { describe, it, expect, vi, beforeEach } from 'vitest'
import { GET } from '@/app/api/your-events/route'

const mockGetSession = vi.fn()
const mockFrom = vi.fn()

vi.mock('next/headers', () => ({
  headers: vi.fn(async () => new Headers()),
}))

vi.mock('@/lib/auth', () => ({
  auth: {
    api: {
      getSession: (...args: unknown[]) => mockGetSession(...args),
    },
  },
}))

vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (...args: unknown[]) => mockFrom(...args),
  },
}))

describe('GET /api/your-events', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockGetSession.mockResolvedValue({ user: { id: 'user-123' } })
  })

  it('1. queries only future events (start_time >= now) for both created and RSVP events', async () => {
    const futureEvent = {
      id: 'future-1',
      title: 'Upcoming Event',
      start_time: '2099-01-01T18:00:00.000Z',
      created_by: 'user-123',
    }

    const gteCreatedSpy = vi.fn().mockReturnThis()
    const orderCreatedSpy = vi.fn().mockResolvedValue({ data: [futureEvent], error: null })

    const gteRsvpedSpy = vi.fn().mockReturnThis()
    const orderRsvpedSpy = vi.fn().mockResolvedValue({ data: [futureEvent], error: null })

    mockFrom.mockImplementation((table: string) => {
      if (table === 'events') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn(() => ({
              gte: gteCreatedSpy,
              order: orderCreatedSpy,
            })),
            in: vi.fn(() => ({
              gte: gteRsvpedSpy,
              order: orderRsvpedSpy,
            })),
          })),
        }
      }

      if (table === 'rsvps') {
        return {
          select: vi.fn(() => ({
            eq: vi.fn().mockResolvedValue({
              data: [{ event_id: 'past-1' }, { event_id: 'future-1' }],
              error: null,
            }),
          })),
        }
      }

      throw new Error(`Unexpected table ${table}`)
    })

    const res = await GET()
    const body = await res.json()

    expect(res.status).toBe(200)
    expect(gteCreatedSpy).toHaveBeenCalledWith('start_time', expect.any(String))
    expect(gteRsvpedSpy).toHaveBeenCalledWith('start_time', expect.any(String))
    expect(body.createdEvents).toEqual([futureEvent])
    expect(body.rsvpedEvents).toEqual([futureEvent])
  })

  it('returns 401 when unauthenticated', async () => {
    mockGetSession.mockResolvedValue(null)
    const res = await GET()
    expect(res.status).toBe(401)
  })
})