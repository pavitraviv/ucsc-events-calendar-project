import { beforeEach, describe, expect, it, vi } from 'vitest'
import { GET, PUT, DELETE } from '@/app/api/events/[id]/interest/route'

const { getSession, from } = vi.hoisted(() => ({ getSession: vi.fn(), from: vi.fn() }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession } } }))
vi.mock('@/lib/supabase', () => ({ supabase: { from } }))

// This small database stand-in checks results for two users, including isolation.
const interests = new Set<string>()
let eventExists = true
let databaseError = false
let interestError = false
const context = () => ({ params: Promise.resolve({ id: '42' }) })
const request = new Request('http://localhost/api/events/42/interest')

beforeEach(() => {
  vi.clearAllMocks()
  interests.clear()
  eventExists = true
  databaseError = false
  interestError = false
  getSession.mockResolvedValue({ user: { id: 'alice' } })
  from.mockImplementation((table: string) => {
    const filters: Record<string, string> = {}
    let removing = false
    const query = {
      select: () => query,
      eq: (column: string, value: string) => { filters[column] = value; return query },
      delete: () => { removing = true; return query },
      upsert: async (row: { user_id: string; event_id: string }) => {
        if (!interestError) interests.add(`${row.user_id}:${row.event_id}`)
        return { error: interestError ? { message: 'offline' } : null }
      },
      maybeSingle: async () => ({
        data: table === 'events'
          ? eventExists ? { id: '42' } : null
          : interests.has(`${filters.user_id}:${filters.event_id}`) ? { event_id: '42' } : null,
        error: (table === 'events' ? databaseError : interestError) ? { message: 'offline' } : null,
      }),
      then: (resolve: (value: unknown) => unknown) => {
        if (removing && !interestError) interests.delete(`${filters.user_id}:${filters.event_id}`)
        return Promise.resolve({ error: interestError ? { message: 'offline' } : null }).then(resolve)
      },
    }
    return query
  })
})

describe('event interest endpoint', () => {
  it.each([GET, PUT, DELETE])('requires sign-in before reading the database', async handler => {
    getSession.mockResolvedValue(null)
    expect((await handler(request, context())).status).toBe(401)
    expect(from).not.toHaveBeenCalled()
  })

  it('persists interest, restores it, and keeps repeated saves harmless', async () => {
    expect(await (await GET(request, context())).json()).toEqual({ interested: false })
    await PUT(request, context())
    await PUT(request, context())
    expect(interests.size).toBe(1)
    expect(await (await GET(request, context())).json()).toEqual({ interested: true })
  })

  it('never reads or removes another user’s interest', async () => {
    interests.add('bob:42')
    // A forged client user ID cannot override the authenticated identity.
    const forged = new Request(request.url, { method: 'PUT', body: JSON.stringify({ user_id: 'bob' }) })
    await PUT(forged, context())
    await DELETE(request, context())
    await DELETE(request, context())
    expect([...interests]).toEqual(['bob:42'])
    expect(await (await GET(request, context())).json()).toEqual({ interested: false })
  })

  it.each([GET, PUT, DELETE])('returns 404 for a missing event', async handler => {
    eventExists = false
    expect((await handler(request, context())).status).toBe(404)
    expect(interests.size).toBe(0)
  })

  it.each([GET, PUT, DELETE])('reports database errors without claiming success', async handler => {
    databaseError = true
    expect((await handler(request, context())).status).toBe(500)
  })

  it.each([GET, PUT, DELETE])('reports failures in the interest table after a successful event lookup', async handler => {
    interestError = true
    interests.add('alice:42')
    expect((await handler(request, context())).status).toBe(500)
    expect([...interests]).toEqual(['alice:42'])
  })
})
