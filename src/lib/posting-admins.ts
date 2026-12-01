// The @ucsc.edu emails of teammates/admins allowed to review posting requests
const POSTING_ADMIN_EMAILS = new Set([
  'amanigqu@ucsc.edu',
  'libobadi@ucsc.edu',
  'pvivekan@ucsc.edu',
  'cotypham@ucsc.edu',
  'rshergil@ucsc.edu',
])

export function isPostingAdmin(email?: string | null): boolean {
  if (!email) return false
  return POSTING_ADMIN_EMAILS.has(email.trim().toLowerCase())
}