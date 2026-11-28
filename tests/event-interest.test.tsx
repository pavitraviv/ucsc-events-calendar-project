import { beforeEach, expect, it, vi } from 'vitest'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import EventInterest from '@/app/EventInterest'

const { useSession } = vi.hoisted(() => ({ useSession: vi.fn() }))
vi.mock('@/lib/auth-client', () => ({ authClient: { useSession } }))
const fetchMock = vi.fn()
const response = (interested: boolean) => ({ ok: true, json: async () => ({ interested }) })

beforeEach(() => {
  vi.clearAllMocks()
  useSession.mockReturnValue({ data: { user: { id: 'alice' } }, isPending: false })
  vi.stubGlobal('fetch', fetchMock)
  fetchMock.mockResolvedValue(response(false))
})

it('prompts guests to sign in without making interest requests', () => {
  useSession.mockReturnValue({ data: null, isPending: false })
  render(<EventInterest eventId={42} />)
  expect(screen.getByText(/sign in.*interested/i)).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})

it('restores saved interest and lets the user remove and add it', async () => {
  fetchMock.mockResolvedValueOnce(response(true)).mockResolvedValueOnce(response(false)).mockResolvedValueOnce(response(true))
  render(<EventInterest eventId={42} />)
  const button = await screen.findByRole('button', { name: 'Remove interest' })
  expect(button).toHaveAttribute('aria-pressed', 'true')
  fireEvent.click(button)
  await screen.findByRole('button', { name: 'Mark as interested' })
  expect(fetchMock.mock.calls[1][1].method).toBe('DELETE')
  fireEvent.click(button)
  await screen.findByRole('button', { name: 'Remove interest' })
  expect(fetchMock.mock.calls[2][1].method).toBe('PUT')
})

it('disables during loading/saving and preserves the heart after a failed save', async () => {
  let resolveSave!: (value: unknown) => void
  fetchMock.mockResolvedValueOnce(response(false)).mockImplementationOnce(() => new Promise(resolve => { resolveSave = resolve }))
  render(<EventInterest eventId={42} />)
  expect(screen.getByRole('button')).toBeDisabled()
  const button = await screen.findByRole('button', { name: 'Mark as interested' })
  await waitFor(() => expect(button).toBeEnabled())
  fireEvent.click(button)
  expect(button).toBeDisabled()
  resolveSave({ ok: false })
  await screen.findByRole('alert')
  expect(button).toHaveAttribute('aria-pressed', 'false')
  expect(button).toBeEnabled()
  fetchMock.mockResolvedValueOnce(response(true))
  fireEvent.click(button)
  await screen.findByRole('button', { name: 'Remove interest' })
})

it('allows retry after a failed load', async () => {
  fetchMock.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(response(true))
  render(<EventInterest eventId={42} />)
  fireEvent.click(await screen.findByRole('button', { name: 'Retry interest' }))
  await screen.findByRole('button', { name: 'Remove interest' })
})

it('resets when the account changes and ignores the old account’s late response', async () => {
  let resolveAlice!: (value: unknown) => void
  fetchMock.mockImplementationOnce(() => new Promise(resolve => { resolveAlice = resolve })).mockResolvedValueOnce(response(false))
  const view = render(<EventInterest eventId={42} />)
  useSession.mockReturnValue({ data: { user: { id: 'bob' } }, isPending: false })
  view.rerender(<EventInterest eventId={42} />)
  const button = await screen.findByRole('button', { name: 'Mark as interested' })
  resolveAlice(response(true))
  await waitFor(() => expect(button).toHaveAttribute('aria-pressed', 'false'))
})

it('hides an already displayed saved heart immediately after changing accounts', async () => {
  fetchMock.mockResolvedValueOnce(response(true)).mockImplementationOnce(() => new Promise(() => {}))
  const view = render(<EventInterest eventId={42} />)
  await screen.findByRole('button', { name: 'Remove interest' })
  useSession.mockReturnValue({ data: { user: { id: 'bob' } }, isPending: false })
  view.rerender(<EventInterest eventId={42} />)
  expect(screen.queryByRole('button', { name: 'Remove interest' })).not.toBeInTheDocument()
  expect(screen.getByRole('button', { name: 'Mark as interested' })).toBeDisabled()
})
