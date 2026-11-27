import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { GET } from '@/app/api/past-events/route'

const { from, or, order, range } = vi.hoisted(() => ({ from: vi.fn(), or: vi.fn(), order: vi.fn(), range: vi.fn() }))
vi.mock('@/lib/supabase', () => ({ supabase: { from } }))
afterEach(() => vi.useRealTimers())

beforeEach(() => {
  vi.clearAllMocks()
  range.mockReset()
  vi.useFakeTimers()
  vi.setSystemTime(new Date('2026-11-27T20:00:00.000Z'))
  const query = { select: () => query, or, order, range }
  from.mockReturnValue(query)
  or.mockReturnValue(query)
  order.mockReturnValue(query)
  range.mockResolvedValue({ data: [], count: 0, error: null })
})

it('uses an inclusive end boundary with a start fallback only for events without an end', async () => {
  const res = await GET()
  expect(res.status).toBe(200)
  // This database predicate excludes ongoing events even when they started yesterday.
  expect(or).toHaveBeenCalledWith('end_time.lte.2026-11-27T20:00:00.000Z,and(end_time.is.null,start_time.lte.2026-11-27T20:00:00.000Z)')
  expect(order).toHaveBeenCalledWith('start_time', { ascending: false })
  expect(await res.json()).toEqual([])
  vi.useRealTimers()
})

it('collects subsequent pages instead of truncating at Supabase’s default row limit', async () => {
  const firstPage = Array.from({ length: 1000 }, (_, id) => ({ id }))
  range.mockResolvedValueOnce({ data: firstPage, count: 1001, error: null })
    .mockResolvedValueOnce({ data: [{ id: 1000 }], count: 1001, error: null })
  const res = await GET()
  expect((await res.json()).length).toBe(1001)
  expect(range).toHaveBeenLastCalledWith(1000, 1999)
  vi.useRealTimers()
})

it('continues when the database caps a response below the requested page size', async () => {
  range.mockResolvedValueOnce({ data: [{ id: 3 }, { id: 2 }], count: 3, error: null })
    .mockResolvedValueOnce({ data: [{ id: 1 }], count: 3, error: null })
  expect(await (await GET()).json()).toEqual([{ id: 3 }, { id: 2 }, { id: 1 }])
  expect(range).toHaveBeenLastCalledWith(2, 1001)
})

it('returns an error instead of an empty history when the database fails', async () => {
  range.mockResolvedValue({ data: null, error: { message: 'offline' } })
  expect((await GET()).status).toBe(500)
  vi.useRealTimers()
})
