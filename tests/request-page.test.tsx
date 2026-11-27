import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test, vi } from 'vitest'

// The header (menu and auth) is external to this feature.
vi.mock('@/app/PageHeader', () => ({
  default: () => <header aria-label="Page header" />,
}))

import RequestPage from '@/app/request/page'
import { REQUEST_EVENT_TYPES, MAX_DESCRIPTION_LENGTH } from '@/lib/requests'

const getType = () => screen.getByLabelText(/event type/i)
const getDescription = () => screen.getByLabelText(/describe the event/i)
const getSubmit = () => screen.getByRole('button', { name: /submit/i })

const fillForm = async (
  user: ReturnType<typeof userEvent.setup>,
  type = 'Social',
  description = 'Board game night'
) => {
  await user.selectOptions(getType(), type)
  await user.type(getDescription(), description)
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ ok: true }, { status: 201 })))
})

// ---------- Rendering ----------

test('page renders the header, heading, and both fields', () => {
  render(<RequestPage />)
  expect(screen.getByRole('banner', { name: 'Page header' })).toBeInTheDocument()
  expect(screen.getByRole('heading', { name: 'Request an Event' })).toBeInTheDocument()
  expect(getType()).toBeInTheDocument()
  expect(getDescription()).toBeInTheDocument()
})

test('page no longer embeds the Google Form', () => {
  const { container } = render(<RequestPage />)
  expect(container.querySelector('iframe')).not.toBeInTheDocument()
})

test('event type list has a disabled placeholder then every type', () => {
  render(<RequestPage />)
  const options = within(getType()).getAllByRole('option')
  expect(options.map((o) => o.textContent)).toEqual(['Select a type...', ...REQUEST_EVENT_TYPES])
  expect(options[0]).toBeDisabled()
  expect(getType()).toHaveValue('')
})

test('description has a length limit and a character counter', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  expect(getDescription()).toHaveAttribute('maxlength', String(MAX_DESCRIPTION_LENGTH))
  expect(screen.getByText(`0/${MAX_DESCRIPTION_LENGTH}`)).toBeInTheDocument()
  await user.type(getDescription(), 'abc')
  expect(screen.getByText(`3/${MAX_DESCRIPTION_LENGTH}`)).toBeInTheDocument()
})

// ---------- Submit button state ----------

test('submit is disabled when the form is empty', () => {
  render(<RequestPage />)
  expect(getSubmit()).toBeDisabled()
})

test('submit is disabled with only an event type', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await user.selectOptions(getType(), 'Arts')
  expect(getSubmit()).toBeDisabled()
})

test('submit is disabled with only a description', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await user.type(getDescription(), 'A pottery workshop')
  expect(getSubmit()).toBeDisabled()
})

test('submit is disabled when the description is only whitespace', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await user.selectOptions(getType(), 'Arts')
  await user.type(getDescription(), '    ')
  expect(getSubmit()).toBeDisabled()
})

test('submit is enabled once both fields are filled', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await fillForm(user)
  expect(getSubmit()).toBeEnabled()
})

// ---------- Submitting ----------

test('submitting POSTs the description and event type', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await fillForm(user, 'Career', 'Resume workshop')
  await user.click(getSubmit())
  await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1))
  expect(fetch).toHaveBeenCalledWith('/api/event-requests', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ description: 'Resume workshop', event_type: 'Career' }),
  })
})

test('success shows a confirmation and clears the form', async () => {
  const user = userEvent.setup()
  render(<RequestPage />)
  await fillForm(user)
  await user.click(getSubmit())
  expect(await screen.findByRole('status')).toHaveTextContent('Thanks! Your request has been submitted.')
  expect(getType()).toHaveValue('')
  expect(getDescription()).toHaveValue('')
  expect(getSubmit()).toBeDisabled()
})

test('button shows a submitting label and is disabled while the request is pending', async () => {
  const user = userEvent.setup()
  let finish!: (r: Response) => void
  vi.mocked(fetch).mockReturnValue(new Promise<Response>((resolve) => (finish = resolve)))
  render(<RequestPage />)
  await fillForm(user)
  await user.click(getSubmit())
  expect(await screen.findByRole('button', { name: /submitting/i })).toBeDisabled()
  finish(Response.json({ ok: true }, { status: 201 }))
  expect(await screen.findByRole('status')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /submit request/i })).toBeInTheDocument()
})

test('a server error is shown and the input is kept', async () => {
  const user = userEvent.setup()
  vi.mocked(fetch).mockResolvedValue(
    Response.json({ error: 'Please choose an event type.' }, { status: 400 })
  )
  render(<RequestPage />)
  await fillForm(user, 'Social', 'Keep me')
  await user.click(getSubmit())
  expect(await screen.findByRole('alert')).toHaveTextContent('Please choose an event type.')
  expect(screen.queryByRole('status')).not.toBeInTheDocument()
  expect(getDescription()).toHaveValue('Keep me')
  expect(getType()).toHaveValue('Social')
})

test('a non-JSON error response falls back to a generic message', async () => {
  const user = userEvent.setup()
  vi.mocked(fetch).mockResolvedValue(new Response('oops', { status: 500 }))
  render(<RequestPage />)
  await fillForm(user)
  await user.click(getSubmit())
  expect(await screen.findByRole('alert')).toHaveTextContent('Something went wrong. Please try again.')
})

test('a network failure shows an error', async () => {
  const user = userEvent.setup()
  vi.mocked(fetch).mockRejectedValue(new Error('Network down'))
  render(<RequestPage />)
  await fillForm(user)
  await user.click(getSubmit())
  expect(await screen.findByRole('alert')).toHaveTextContent('Network down')
})

test('submitting again clears the previous error', async () => {
  const user = userEvent.setup()
  vi.mocked(fetch)
    .mockResolvedValueOnce(Response.json({ error: 'Could not save your request.' }, { status: 500 }))
    .mockResolvedValueOnce(Response.json({ ok: true }, { status: 201 }))
  render(<RequestPage />)
  await fillForm(user)
  await user.click(getSubmit())
  expect(await screen.findByRole('alert')).toBeInTheDocument()
  await user.click(getSubmit())
  expect(await screen.findByRole('status')).toBeInTheDocument()
  expect(screen.queryByRole('alert')).not.toBeInTheDocument()
})
