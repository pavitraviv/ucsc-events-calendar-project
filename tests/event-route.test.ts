// @vitest-environment node
import { beforeEach, expect, test, vi } from 'vitest'

const { maybeSingle, select, eq, getSession } = vi.hoisted(() => ({
  maybeSingle: vi.fn(), select: vi.fn(), eq: vi.fn(), getSession: vi.fn(),
}))
vi.mock('@/lib/supabase', () => ({
  supabase: { from: () => ({ select, update: () => ({ eq }), delete: () => ({ eq }) }) },
}))
vi.mock('@/lib/auth', () => ({ auth: { api: { getSession } } }))
vi.mock('next/headers', () => ({ headers: async () => new Headers() }))
import * as route from '@/app/api/events/[id]/route'

const event = {
  id: 42, title: 'Campus gathering', description: 'Meet other students',
  location: 'Cowell', start_time: '2026-12-01T18:00:00Z', end_time: null,
  flyer_url: null, college: 'Cowell', event_type: 'Social', food: false,
}
const request = new Request('http://localhost:3000/api/events/42')
const context = (id = '42') => ({ params: Promise.resolve({ id }) })

beforeEach(() => {
  vi.clearAllMocks()
  select.mockReturnValue({ eq })
  eq.mockReturnValue({ eq, select, maybeSingle })
  getSession.mockResolvedValue(null)
})

test('US-3.2.1 returns public event details without signing in (AC4)', async () => {
  maybeSingle.mockResolvedValue({ data: event, error: null })
  expect(route).toHaveProperty('GET')
  const response = await route.GET(request, context())
  expect(response.status).toBe(200)
  expect(await response.json()).toEqual(event)
  expect(eq).toHaveBeenCalledWith('id', '42')
  expect(select.mock.calls[0][0]).not.toContain('*')
  expect(select.mock.calls[0][0]).not.toContain('created_by')
  expect(getSession).not.toHaveBeenCalled()
})

test('US-3.2.1 returns 404 for a deleted event (AC4)', async () => {
  maybeSingle.mockResolvedValue({ data: null, error: null })
  const response = await route.GET(request, context())
  expect(response.status).toBe(404)
  expect(await response.json()).toEqual({ error: 'Event not found' })
})

test.each(['', 'bad/id', 'not-an-id'])('US-3.2.1 rejects invalid ID %j with 404 (AC4)', async id => {
  const response = await route.GET(request, context(id))
  expect(response.status).toBe(404)
  expect(await response.json()).toEqual({ error: 'Event not found' })
})

test.each(['22P02', '22003'])('US-3.2.1 treats database ID format error %s as 404 (AC4)', async code => {
  maybeSingle.mockResolvedValue({ data: null, error: { code, message: 'internal detail' } })
  const response = await route.GET(request, context())
  expect(response.status).toBe(404)
  expect(await response.json()).toEqual({ error: 'Event not found' })
})

test.each(['returned', 'thrown'])('US-3.2.1 handles %s database failures without leaking details (AC4)', async failure => {
  if (failure === 'returned') maybeSingle.mockResolvedValue({ data: null, error: { message: 'private database detail' } })
  else maybeSingle.mockRejectedValue(new Error('private database detail'))
  const response = await route.GET(request, context())
  expect(response.status).toBe(500)
  expect(await response.json()).toEqual({ error: 'Unable to load event' })
})

test('US-3.2.1 preserves signed-out edit and delete restrictions', async () => {
  expect((await route.PATCH(request, context())).status).toBe(403)
  expect((await route.DELETE(request, context())).status).toBe(403)
})
