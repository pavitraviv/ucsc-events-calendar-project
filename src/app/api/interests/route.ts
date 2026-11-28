import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  const userId = session?.user?.id

  // Signed-out visitors simply have no hearts.
  if (!userId) return NextResponse.json({ ids: [] })

  const { data, error } = await supabase
    .from('event_interests')
    .select('event_id')
    .eq('user_id', userId)

  if (error) {
    return NextResponse.json({ error: 'Failed to load interests' }, { status: 500 })
  }

  return NextResponse.json({ ids: (data ?? []).map((row) => row.event_id) })
}