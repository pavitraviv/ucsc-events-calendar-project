import { it, expect } from 'vitest'
import { validateRsvp } from '@/lib/rsvp'

it('US-4.3.1 accepts a first name, last name, and 7-digit student ID', () => {
  expect(validateRsvp({ firstName: 'Sammy', lastName: 'Slug', studentId: '1234567' })).toBeNull()
})

it('US-4.3.1 rejects an empty first or last name', () => {
  const message = 'Enter your first and last name.'
  expect(validateRsvp({ firstName: '', lastName: 'Slug', studentId: '1234567' })).toBe(message)
  expect(validateRsvp({ firstName: 'Sammy', lastName: '  ', studentId: '1234567' })).toBe(message)
})

it('US-4.3.1 rejects a student ID that is not exactly 7 digits', () => {
  const message = 'Enter a valid 7-digit student ID.'
  for (const id of ['123456', '12345678', '12a4567', '']) {
    expect(validateRsvp({ firstName: 'Sammy', lastName: 'Slug', studentId: id })).toBe(message)
  }
})