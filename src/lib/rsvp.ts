export type RsvpInput = {
    firstName: string
    lastName: string
    studentId: string
  }
  
  // Returns an error message, or null if everything is valid
  export function validateRsvp(input: RsvpInput): string | null {
    if (!input.firstName.trim() || !input.lastName.trim()) {
      return 'Enter your first and last name.'
    }
    if (!/^\d{7}$/.test(input.studentId.trim())) {
      return 'Enter a valid 7-digit student ID.'
    }
    return null
  }

const LIMIT_ERROR = 'RSVP limit must be a whole number of at least 1.'

// Returns an error message, or null if the limit is fine. Blank means no limit.
export function validateRsvpLimit(value: string): string | null {
  const trimmed = value.trim()
  if (trimmed === '') return null
  if (!/^\d+$/.test(trimmed) || Number(trimmed) < 1) return LIMIT_ERROR
  return null
}

// Turns the form's text into what gets saved: a number, or null for no limit
export function parseRsvpLimit(value: string): number | null {
  const trimmed = value.trim()
  return trimmed === '' ? null : Number(trimmed)
}

// True when there's a limit and it has been reached
export function isEventFull(rsvpCount: number, limit: number | null | undefined): boolean {
  if (limit == null) return false
  return rsvpCount >= limit
}