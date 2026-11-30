// @vitest-environment jsdom
import { describe, test, expect, vi, beforeEach, beforeAll, afterAll } from 'vitest'
import { existsSync } from 'node:fs'
import { render, screen, waitFor, cleanup } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createClient } from '@supabase/supabase-js'
import { Pool } from 'pg'

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local')
}

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const adminClient = createClient(supabaseUrl, serviceKey)
const publicClient = createClient(supabaseUrl, anonKey)

const mockGetSession = vi.fn()
const mockUseSession = vi.fn()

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

vi.mock('@/lib/auth-client', () => ({
  authClient: {
    useSession: () => mockUseSession(),
  },
}))

vi.mock('@/app/PageHeader', () => ({
  default: () => <div data-testid="page-header" />,
}))

import SideMenu from '@/app/SideMenu'
import RequestPostingPage from '@/app/request-posting/page'
import { GET as getPostingRequests, POST as postPostingRequest } from '@/app/api/posting-requests/route'
import { PATCH as patchPostingRequest } from '@/app/api/posting-requests/[id]/route'

const TEST_USER_ID = 'test-us-4-1-2-viewer'
const TEST_USER_EMAIL = 'testviewer412@ucsc.edu'
const ADMIN_USER_ID = 'test-us-4-1-2-admin'
const ADMIN_USER_EMAIL = 'amanigqu@ucsc.edu'

const createdRequestIds: number[] = []

const realFetch = globalThis.fetch.bind(globalThis)

function mockApiFetch() {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const rawUrl =
      typeof input === 'string' ? input : input instanceof Request ? input.url : input.toString()

    const isOwnApiCall =
      rawUrl.startsWith('/api/posting-requests') ||
      rawUrl.startsWith('http://localhost:3000/api/posting-requests')

    if (!isOwnApiCall) {
      return realFetch(input, init)
    }

    const fullUrl = rawUrl.startsWith('http') ? rawUrl : `http://localhost:3000${rawUrl}`
    const method = (init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase()

    const handlerRes =
      method === 'POST'
        ? await postPostingRequest(
            new Request(fullUrl, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                ...(init?.headers ?? {}),
              },
              body:
                init?.body ?? (input instanceof Request ? await input.clone().text() : undefined),
            })
          )
        : await getPostingRequests(new Request(fullUrl))

    const text = await handlerRes.text()
    if (!handlerRes.ok) {
      console.error('[mockApiFetch non-OK]', method, fullUrl, handlerRes.status, text)
    }

    return new Response(text, {
      status: handlerRes.status,
      statusText: handlerRes.statusText,
      headers: { 'Content-Type': 'application/json' },
    })
  })
}

describe('US-4.1.2: Request and Review Posting Access', () => {
  beforeEach(() => {
    cleanup()
    vi.clearAllMocks()
    mockUseSession.mockReturnValue({ data: null, isPending: false })
  })

  beforeAll(async () => {
    await adminClient.from('poster_requests').delete().eq('user_id', TEST_USER_ID)
  })

  afterAll(async () => {
    await adminClient.from('poster_requests').delete().eq('user_id', TEST_USER_ID)
    if (createdRequestIds.length > 0) {
      await adminClient.from('poster_requests').delete().in('id', createdRequestIds)
    }
    if (process.env.DATABASE_URL) {
      const pool = new Pool({ connectionString: process.env.DATABASE_URL })
      try {
        await pool.query('DELETE FROM "user" WHERE id = $1', [TEST_USER_ID])
      } finally {
        await pool.end()
      }
    }
  })

  test('US-4.1.2 AC1: only signed-in viewers see Request Posting Access in SideMenu; posters & admins see their respective review links', () => {
    const { unmount: unmountSignedOut } = render(<SideMenu open={true} onClose={() => {}} />)
    expect(screen.queryByRole('link', { name: 'Request Posting Access' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Event Requests' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Review Post Requests' })).toBeNull()
    unmountSignedOut()

    mockUseSession.mockReturnValue({
      data: { user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'attendee' } },
      isPending: false,
    })
    const { unmount: unmountViewer } = render(<SideMenu open={true} onClose={() => {}} />)
    const link = screen.getByRole('link', { name: 'Request Posting Access' })
    expect(link).toBeTruthy()
    expect(link.getAttribute('href')).toBe('/request-posting')
    expect(screen.queryByRole('link', { name: 'Event Requests' })).toBeNull()
    expect(screen.queryByRole('link', { name: 'Review Post Requests' })).toBeNull()
    unmountViewer()

    mockUseSession.mockReturnValue({
      data: { user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'poster' } },
      isPending: false,
    })
    const { unmount: unmountPoster } = render(<SideMenu open={true} onClose={() => {}} />)
    expect(screen.queryByRole('link', { name: 'Request Posting Access' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Event Requests' })).toBeTruthy()
    expect(screen.queryByRole('link', { name: 'Review Post Requests' })).toBeNull()
    unmountPoster()

    mockUseSession.mockReturnValue({
      data: { user: { id: ADMIN_USER_ID, email: ADMIN_USER_EMAIL, role: 'poster' } },
      isPending: false,
    })
    const { unmount: unmountAdmin } = render(<SideMenu open={true} onClose={() => {}} />)
    expect(screen.queryByRole('link', { name: 'Request Posting Access' })).toBeNull()
    expect(screen.getByRole('link', { name: 'Event Requests' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Review Post Requests' })).toBeTruthy()
    unmountAdmin()

    render(<RequestPostingPage />)
    expect(screen.getByText(/already has posting access/i)).toBeTruthy()
    expect(screen.queryByRole('button', { name: /request posting access/i })).toBeNull()
  })

  test('US-4.1.2 AC2: unauthenticated POST /api/posting-requests returns 401', async () => {
    mockGetSession.mockResolvedValueOnce(null)

    const req = new Request('http://localhost:3000/api/posting-requests', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        organization_id: 1,
        role_title: 'President',
        reason: 'Want to post club meetings',
      }),
    })

    const res = await postPostingRequest(req)
    expect(res.status).toBe(401)
  })

  test('US-4.1.2 AC3: request form loads UCSC student organizations into dropdown', async () => {
    const sessionUser = { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'attendee' }

    mockUseSession.mockReturnValue({
      data: { user: sessionUser },
      isPending: false,
    })
    mockGetSession.mockResolvedValue({ user: sessionUser })

    const fetchSpy = mockApiFetch()
    render(<RequestPostingPage />)

    await waitFor(
      () => {
        const select = screen.getByLabelText(/student organization/i) as HTMLSelectElement
        expect(select.options.length).toBeGreaterThan(1)
      },
      { timeout: 10000 }
    )

    fetchSpy.mockRestore()
  }, 15000)

  test('US-4.1.2 AC4: submitting valid form data creates a pending record in poster_requests', async () => {
    const { data: orgs } = await adminClient.from('organizations').select('id, name').limit(1)
    expect(orgs && orgs.length > 0).toBe(true)
    const org = orgs![0]

    mockUseSession.mockReturnValue({
      data: { user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'attendee' } },
      isPending: false,
    })
    mockGetSession.mockResolvedValue({
      user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'attendee' },
    })

    const fetchSpy = mockApiFetch()
    const user = userEvent.setup()
    render(<RequestPostingPage />)

    const select = (await screen.findByLabelText(/student organization/i)) as HTMLSelectElement
    await waitFor(() => expect(select.options.length).toBeGreaterThan(1), { timeout: 10000 })

    await user.selectOptions(select, String(org.id))
    await user.type(screen.getByLabelText(/role \/ officer title/i), 'Events Coordinator')
    await user.type(screen.getByLabelText(/reason for requesting access/i), 'Posting weekly workshops')
    await user.click(screen.getByRole('button', { name: /request posting access/i }))

    await waitFor(
      () => {
        expect(screen.getByRole('status').textContent).toMatch(/submitted/i)
      },
      { timeout: 10000 }
    )

    const { data: rows, error } = await adminClient
      .from('poster_requests')
      .select('*')
      .eq('user_id', TEST_USER_ID)
      .eq('organization_id', org.id)
      .eq('status', 'pending')

    expect(error).toBeNull()
    expect(rows?.length).toBe(1)
    expect(rows![0].user_email).toBe(TEST_USER_EMAIL)
    expect(rows![0].role_title).toBe('Events Coordinator')
    createdRequestIds.push(rows![0].id)

    fetchSpy.mockRestore()
  }, 30000)

  test('US-4.1.2 AC5: duplicate pending request for same user and organization returns 409', async () => {
    const { data: orgs } = await adminClient.from('organizations').select('id').limit(1)
    const orgId = orgs![0].id

    mockGetSession.mockResolvedValue({
      user: { id: TEST_USER_ID, email: TEST_USER_EMAIL, role: 'attendee' },
    })

    const dupRes = await postPostingRequest(
      new Request('http://localhost:3000/api/posting-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          organization_id: orgId,
          role_title: 'Events Coordinator',
          reason: 'Duplicate submission',
        }),
      })
    )

    expect(dupRes.status).toBe(409)

    const { data: rows } = await adminClient
      .from('poster_requests')
      .select('id')
      .eq('user_id', TEST_USER_ID)
      .eq('organization_id', orgId)
      .eq('status', 'pending')

    expect(rows?.length).toBe(1)
  })

  test('US-4.1.2 AC6: approving sets status to approved and updates user role to poster; rejecting sets rejected without changing role', async () => {
    const { data: orgs } = await adminClient.from('organizations').select('id, name').limit(2)
    expect((orgs ?? []).length).toBeGreaterThanOrEqual(2)
    const [orgA, orgB] = orgs!

    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    try {
      await pool.query(
        `INSERT INTO "user" (id, name, email, "emailVerified", "createdAt", "updatedAt", role)
         VALUES ($1, $2, $3, true, now(), now(), 'attendee')
         ON CONFLICT (id) DO UPDATE SET role = 'attendee'`,
        [TEST_USER_ID, 'Test Viewer', TEST_USER_EMAIL]
      )
    } finally {
      await pool.end()
    }

    const { data: inserted } = await adminClient
      .from('poster_requests')
      .insert([
        {
          user_id: TEST_USER_ID,
          user_email: TEST_USER_EMAIL,
          organization_id: orgA.id,
          organization_name: orgA.name,
          role_title: 'Member',
          reason: 'Reject test',
          status: 'pending',
        },
        {
          user_id: TEST_USER_ID,
          user_email: TEST_USER_EMAIL,
          organization_id: orgB.id,
          organization_name: orgB.name,
          role_title: 'President',
          reason: 'Approve test',
          status: 'pending',
        },
      ])
      .select()

    const [reqToReject, reqToApprove] = inserted!
    createdRequestIds.push(reqToReject.id, reqToApprove.id)

    mockGetSession.mockResolvedValue({
      user: { id: ADMIN_USER_ID, email: ADMIN_USER_EMAIL, role: 'poster' },
    })

    const rejectRes = await patchPostingRequest(
      new Request(`http://localhost:3000/api/posting-requests/${reqToReject.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'reject' }),
      }),
      { params: Promise.resolve({ id: String(reqToReject.id) }) }
    )
    expect(rejectRes.status).toBe(200)
    const rejectJson = await rejectRes.json()
    expect(rejectJson.request.status).toBe('rejected')

    const poolCheck1 = new Pool({ connectionString: process.env.DATABASE_URL })
    try {
      const res1 = await poolCheck1.query('SELECT role FROM "user" WHERE id = $1', [TEST_USER_ID])
      expect(res1.rows[0].role).toBe('attendee')
    } finally {
      await poolCheck1.end()
    }

    const approveRes = await patchPostingRequest(
      new Request(`http://localhost:3000/api/posting-requests/${reqToApprove.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'approve' }),
      }),
      { params: Promise.resolve({ id: String(reqToApprove.id) }) }
    )
    expect(approveRes.status).toBe(200)
    const approveJson = await approveRes.json()
    expect(approveJson.request.status).toBe('approved')

    const poolCheck2 = new Pool({ connectionString: process.env.DATABASE_URL })
    try {
      const res2 = await poolCheck2.query('SELECT role FROM "user" WHERE id = $1', [TEST_USER_ID])
      expect(res2.rows[0].role).toBe('poster')
    } finally {
      await poolCheck2.end()
    }
  })

  test('US-4.1.2 AC7: public Supabase request without service role key returns no data', async () => {
    const { data } = await publicClient.from('poster_requests').select('*')
    expect(data ?? []).toEqual([])
  })
})