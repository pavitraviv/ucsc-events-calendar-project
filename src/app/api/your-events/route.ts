import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const userId = session.user.id
  const nowIso = new Date().toISOString()

  // 1. Future events created by this user ("poster")
  // Note: If your event date column is named `date` or `starts_at` instead of `start_time`, update it here.
  const { data: createdEvents, error: createdError } = await supabase
    .from('events')
    .select('*')
    .eq('created_by', userId)
    .gte('start_time', nowIso)
    .order('start_time', { ascending: true })

  if (createdError) {
    return NextResponse.json({ error: createdError.message }, { status: 500 })
  }

  // 2. Event IDs this user has RSVP'd to ("viewer")
  const { data: rsvpRows, error: rsvpError } = await supabase
    .from('rsvps')
    .select('event_id')
    .eq('user_id', userId)

  if (rsvpError) {
    return NextResponse.json({ error: rsvpError.message }, { status: 500 })
  }

  const rsvpEventIds = Array.from(new Set((rsvpRows ?? []).map((row) => row.event_id)))

  let rsvpedEvents = []
  if (rsvpEventIds.length > 0) {
    const { data: joinedEvents, error: joinedError } = await supabase
      .from('events')
      .select('*')
      .in('id', rsvpEventIds)
      .gte('start_time', nowIso)
      .order('start_time', { ascending: true })

    if (joinedError) {
      return NextResponse.json({ error: joinedError.message }, { status: 500 })
    }
    rsvpedEvents = joinedEvents ?? []
  }

  return NextResponse.json({
    rsvpedEvents,
    createdEvents: createdEvents ?? [],
  })
}