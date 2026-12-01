import { it, expect, vi, beforeEach } from 'vitest'

type Row = { event_id: number; user_id: string; first_name: string; student_id: string }

const state = vi.hoisted(() => ({
  session: { user: { id: 'user-1' } } as null | { user: { id: string } },
  event: null as null | { id: number; rsvp_enabled: boolean; rsvp_limit: number | null },
  rows: [] as Row[],
}))

vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession: async () => state.session } } }))
vi.mock('@/lib/supabase', () => ({
  supabase: {
    from: (table: string) => {
      if (table === 'events') {
        return {
          select: () => ({ eq: () => ({ maybeSingle: async () => ({ data: state.event, error: null }) }) }),
        }
      }
      return {
        select: () => ({ eq: async () => ({ count: state.rows.length, error: null }) }),
        insert: async (row: Row) => {
          const duplicate = state.rows.some((r) => r.event_id === row.event_id && r.user_id === row.user_id)
          if (duplicate) return { error: { code: '23505', message: 'duplicate' } }
          state.rows.push(row)
          return { error: null }
        },
      }
    },
  },
}))

import { POST } from '@/app/api/events/[id]/rsvp/route'

const sendRsvp = (body: Record<string, string> = {}) =>
  POST(
    new Request('http://localhost/api/events/1/rsvp', {
      method: 'POST',
      body: JSON.stringify({ first_name: 'Sammy', last_name: 'Slug', student_id: '1234567', ...body }),
    }),
    { params: Promise.resolve({ id: '1' }) },
  )

beforeEach(() => {
  state.session = { user: { id: 'user-1' } }
  state.event = { id: 1, rsvp_enabled: true, rsvp_limit: null }
  state.rows = []
})

it('US-4.3.1 saves a valid RSVP', async () => {
  const res = await sendRsvp()
  expect(res.status).toBe(201)
  expect(await res.json()).toEqual({ rsvped: true })
  expect(state.rows).toHaveLength(1)
  expect(state.rows[0]).toMatchObject({ first_name: 'Sammy', student_id: '1234567' })
})

it('US-4.3.1 rejects an empty name and saves nothing', async () => {
  const res = await sendRsvp({ first_name: '' })
  expect(res.status).toBe(400)
  expect(await res.json()).toEqual({ error: 'Enter your first and last name.' })
  expect(state.rows).toHaveLength(0)
})

it('US-4.3.1 rejects a student ID that is not 7 digits and saves nothing', async () => {
  const res = await sendRsvp({ student_id: '123456' })
  expect(res.status).toBe(400)
  expect(await res.json()).toEqual({ error: 'Enter a valid 7-digit student ID.' })
  expect(state.rows).toHaveLength(0)
})

it('US-4.3.1 rejects an RSVP to an event that does not take RSVPs', async () => {
  state.event = { id: 1, rsvp_enabled: false, rsvp_limit: null }
  const res = await sendRsvp()
  expect(res.status).toBe(400)
  expect(state.rows).toHaveLength(0)
})

it('US-4.3.1 does not save a second RSVP from the same user', async () => {
  await sendRsvp()
  const res = await sendRsvp()
  expect(res.status).toBe(409)
  expect(state.rows).toHaveLength(1)
})

it('US-4.3.1 requires the user to be signed in', async () => {
  state.session = null
  const res = await sendRsvp()
  expect(res.status).toBe(401)
  expect(state.rows).toHaveLength(0)
})