import { it, expect } from 'vitest'
import { validateRsvpLimit, parseRsvpLimit, isEventFull } from '@/lib/rsvp'

const message = 'RSVP limit must be a whole number of at least 1.'

it('US-4.3.2 rejects limits that are not whole numbers of at least 1', () => {
  for (const value of ['0', '-1', '2.5', 'abc']) {
    expect(validateRsvpLimit(value)).toBe(message)
  }
})

it('US-4.3.2 accepts a blank limit and whole numbers of at least 1', () => {
  expect(validateRsvpLimit('')).toBeNull()
  expect(validateRsvpLimit('1')).toBeNull()
  expect(validateRsvpLimit(' 50 ')).toBeNull()
})

it('US-4.3.2 treats a blank limit as no limit', () => {
  expect(parseRsvpLimit('')).toBeNull()
  expect(isEventFull(1000, null)).toBe(false)
})

it('US-4.3.2 reports full only at or above the limit', () => {
  expect(isEventFull(1, 2)).toBe(false)
  expect(isEventFull(2, 2)).toBe(true)
  expect(isEventFull(3, 2)).toBe(true)
})