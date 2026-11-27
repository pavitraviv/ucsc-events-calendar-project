import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import { REQUEST_EVENT_TYPES, MAX_DESCRIPTION_LENGTH } from '@/lib/requests'

import { headers } from 'next/headers'
import { auth } from '@/lib/auth' // <- match your server-side auth export

export async function POST(request: Request) {
  let body: { description?: unknown; event_type?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const description = typeof body.description === 'string' ? body.description.trim() : ''
  const eventType = typeof body.event_type === 'string' ? body.event_type : ''

  if (!description) {
    return NextResponse.json({ error: 'Please describe the event.' }, { status: 400 })
  }
  if (description.length > MAX_DESCRIPTION_LENGTH) {
    return NextResponse.json({ error: 'Description is too long.' }, { status: 400 })
  }
  if (!(REQUEST_EVENT_TYPES as readonly string[]).includes(eventType)) {
    return NextResponse.json({ error: 'Please choose an event type.' }, { status: 400 })
  }

  const { error } = await supabase
    .from('event_requests')
    .insert({ description, event_type: eventType })

  if (error) {
    return NextResponse.json({ error: 'Could not save your request.' }, { status: 500 })
  }
  return NextResponse.json({ ok: true }, { status: 201 })
}

export async function GET(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }
  if (session.user.role !== 'poster') {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { searchParams } = new URL(request.url)
  const sort = searchParams.get('sort') === 'type' ? 'type' : 'created'
  const ascending = searchParams.get('order') === 'asc'

  let query = supabase
    .from('event_requests')
    .select('id, description, event_type, created_at')

  if (sort === 'type') {
    // Group by type, newest first within each type
    query = query
      .order('event_type', { ascending })
      .order('created_at', { ascending: false })
  } else {
    query = query.order('created_at', { ascending })
  }

  const { data, error } = await query
  if (error) {
    return NextResponse.json({ error: 'Could not load requests.' }, { status: 500 })
  }
  return NextResponse.json({ requests: data })
}
