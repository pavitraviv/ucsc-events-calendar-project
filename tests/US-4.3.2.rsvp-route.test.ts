import { it, expect, vi, beforeEach } from 'vitest'

const state = vi.hoisted(() => ({
  event: null as null | { id: number; rsvp_enabled: boolean; rsvp_limit: number | null },
  count: 0,
  inserted: [] as unknown[],
}))

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth', () => ({
  auth: { api: { getSession: async () => ({ user: { id: 'user-1' } }) } },
}))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      if (table === 'events') {
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.event, error: null }) }) }),
        }
      }
      return {
        select: () => ({ eq: async () => ({ count: state.count, error: null }) }),
        insert: async (row: unknown) => {
          state.inserted.push(row)
          return { error: null }
        },
      }
    },
  },
}))

import { POST } from '@/app/api/events/[id]/rsvp/route'

const sendRsvp = () =>
  POST(
    new Request('http://localhost/api/events/1/rsvp', {
      method: 'POST',
      body: JSON.stringify({ first_name: 'Sammy', last_name: 'Slug', student_id: '1234567' }),
    }),
    { params: Promise.resolve({ id: '1' }) },
  )

beforeEach(() => {
  state.event = { id: 1, rsvp_enabled: true, rsvp_limit: 2 }
  state.count = 0
  state.inserted = []
})

it('US-4.3.2 rejects an RSVP when the event is full', async () => {
  state.count = 2
  const res = await sendRsvp()
  expect(res.status).toBe(409)
  expect(await res.json()).toEqual({ error: 'This event is full.' })
  expect(state.inserted).toHaveLength(0)
})

it('US-4.3.2 accepts an RSVP when there is still room', async () => {
  state.count = 1
  const res = await sendRsvp()
  expect(res.status).toBe(201)
  expect(state.inserted).toHaveLength(1)
})

it('US-4.3.2 does not block RSVPs when there is no limit', async () => {
  state.event = { id: 1, rsvp_enabled: true, rsvp_limit: null }
  state.count = 1000
  const res = await sendRsvp()
  expect(res.status).toBe(201)
})