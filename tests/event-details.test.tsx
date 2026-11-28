import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { expect, test, vi } from 'vitest'
import EventDetails from '@/app/EventDetails'

vi.mock('@/app/EventInterest', () => ({
  default: () => <div data-testid="event-interest" />,
}))

const event = {
  id: 'campus event&42', title: 'Campus gathering', description: 'Meet other students',
  location: 'Cowell', start_time: '2026-12-01T18:00:00Z', end_time: null,
}

test('US-3.2.1 copies an encoded full URL without sender filters or session data (AC1)', async () => {
  const user = userEvent.setup()
  let finish!: () => void
  const writeText = vi.fn(() => new Promise<void>(resolve => { finish = resolve }))
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
  window.history.replaceState(null, '', '/?search=music&session=private')
  render(<EventDetails event={event} onClose={vi.fn()} />)
  await user.click(screen.getByRole('button', { name: 'Copy link' }))
  expect(writeText).toHaveBeenCalledWith('http://localhost:3000/?event=campus%20event%2642')
  expect(screen.queryByText('Link copied!')).not.toBeInTheDocument()
  await act(async () => finish())
  expect(screen.getByRole('status')).toHaveTextContent('Link copied!')
})

test.each(['denied', 'unavailable'])('US-3.2.1 supports manual copy when clipboard is %s (AC2)', async failure => {
  const user = userEvent.setup()
  Object.defineProperty(navigator, 'clipboard', {
    configurable: true,
    value: failure === 'denied' ? { writeText: vi.fn().mockRejectedValue(new Error('Denied')) } : undefined,
  })
  render(<EventDetails event={event} onClose={vi.fn()} />)
  await user.click(screen.getByRole('button', { name: 'Copy link' }))
  const link = await screen.findByRole('textbox', { name: 'Event link' })
  expect(link).toHaveValue('http://localhost:3000/?event=campus%20event%2642')
  expect(link).toHaveAttribute('readonly')
  expect(screen.getByRole('status')).toHaveTextContent('Copy this link manually.')
  expect(screen.queryByText('Link copied!')).not.toBeInTheDocument()
})

test('US-3.2.1 supports keyboard copying with screen-reader feedback (AC6)', async () => {
  const user = userEvent.setup()
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } })
  render(<EventDetails event={event} onClose={vi.fn()} />)
  screen.getByRole('button', { name: 'Copy link' }).focus()
  await user.keyboard('{Enter}')
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Link copied!'))
})

test('US-3.2.1 keeps the directions action alongside copying after merging maps', async () => {
  const user = userEvent.setup()
  const onClose = vi.fn()
  const writeText = vi.fn().mockResolvedValue(undefined)
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })

  render(<EventDetails event={event} onClose={onClose} />)
  expect(screen.getByRole('button', { name: 'Copy link' })).toBeInTheDocument()

  await user.click(screen.getByRole('button', { name: 'Get Directions' }))

  // The Google Maps link is copied, and the dialog stays open with an "Open" link.
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('https://www.google.com/maps/dir/'))
  expect(await screen.findByText('Google Maps link copied!')).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Open in Google Maps' })).toHaveAttribute(
    'href',
    expect.stringContaining('https://www.google.com/maps/dir/'),
  )
  expect(onClose).not.toHaveBeenCalled()
})
