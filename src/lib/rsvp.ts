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