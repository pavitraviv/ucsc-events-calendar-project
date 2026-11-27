import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { validateRsvp, isEventFull } from '@/lib/rsvp'

type Params = { params: Promise<{ id: string }> }

export async function POST(req: Request, { params }: Params) {
  const { id } = await params
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: 'Sign in to RSVP' }, { status: 401 })
  }

  const body = await req.json().catch(() => ({}))
  const input = {
    firstName: String(body.first_name ?? ''),
    lastName: String(body.last_name ?? ''),
    studentId: String(body.student_id ?? ''),
  }
  const problem = validateRsvp(input)
  if (problem) return NextResponse.json({ error: problem }, { status: 400 })

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, rsvp_enabled, rsvp_limit')
    .eq('id', id)
    .maybeSingle()
  if (eventError) return NextResponse.json({ error: eventError.message }, { status: 500 })
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })
  if (!event.rsvp_enabled) {
    return NextResponse.json({ error: 'This event does not take RSVPs' }, { status: 400 })
  }
  if (event.rsvp_limit != null) {
    const { count, error: countError } = await supabase
      .from('rsvps')
      .select('id', { count: 'exact', head: true })
      .eq('event_id', event.id)
    if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })
    if (isEventFull(count ?? 0, event.rsvp_limit)) {
      return NextResponse.json({ error: 'This event is full.' }, { status: 409 })
    }
  }

  const { error } = await supabase.from('rsvps').insert({
    event_id: event.id,
    user_id: session.user.id,
    first_name: input.firstName.trim(),
    last_name: input.lastName.trim(),
    student_id: input.studentId.trim(),
  })

  if (error) {
    // 23505 = the database's "already exists" error, from the unique rule
    if (error.code === '23505') {
      return NextResponse.json({ error: 'You already RSVPed to this event.' }, { status: 409 })
    }
    return NextResponse.json({ error: error.message }, { status: 500 })
  }

  return NextResponse.json({ rsvped: true }, { status: 201 })
}

export async function GET(_req: Request, { params }: Params) {
  const { id } = await params

  const { data: event, error: eventError } = await supabase
    .from('events')
    .select('id, rsvp_enabled, rsvp_limit, created_by')
    .eq('id', id)
    .maybeSingle()

  if (eventError) return NextResponse.json({ error: eventError.message }, { status: 500 })
  if (!event) return NextResponse.json({ error: 'Event not found' }, { status: 404 })

  const { count, error: countError } = await supabase
    .from('rsvps')
    .select('id', { count: 'exact', head: true })
    .eq('event_id', event.id)

  if (countError) return NextResponse.json({ error: countError.message }, { status: 500 })

  const session = await auth.api.getSession({ headers: await headers() })
  const isPoster = Boolean(
    session?.user?.id && event.created_by && String(session.user.id) === String(event.created_by)
  )

  let guests: Array<{
    id: string | number
    first_name: string
    last_name: string
    student_id: string
    created_at?: string
  }> | null = null

  if (isPoster) {
    const { data: rows, error: guestsError } = await supabase
      .from('rsvps')
      .select('id, first_name, last_name, student_id, created_at')
      .eq('event_id', event.id)
      .order('created_at', { ascending: true })

    if (guestsError) return NextResponse.json({ error: guestsError.message }, { status: 500 })
    guests = rows ?? []
  }

  return NextResponse.json({
    count: count ?? 0,
    rsvpLimit: event.rsvp_limit ?? null,
    guests,
  })
}