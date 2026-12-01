import { createClient } from '@supabase/supabase-js'
import { isPostingAdmin } from '@/lib/posting-admins'

const adminClient = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

export async function resolveRole(email: string): Promise<'poster' | 'attendee'> {
  if (isPostingAdmin(email)) return 'poster'

  const { data, error } = await adminClient
    .from('organization_contacts')
    .select('id')
    .ilike('email', email)
    .limit(1)

  if (error) {
    console.error('[resolveRole] lookup failed', error)
    return 'attendee'
  }
  return data && data.length > 0 ? 'poster' : 'attendee'
}