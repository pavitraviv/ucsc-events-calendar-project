import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { deleteFlyerFile } from '@/lib/flyers'
import { validateRsvpLimit, parseRsvpLimit } from '@/lib/rsvp'

type Params = { params: Promise<{ id: string }> }

// Shared links are public: visitors can read event details without signing in.
// Editing and deleting still use the permission checks below.
export async function GET(_req: Request, { params }: Params) {
  const { id } = await params
  const notFound = () => NextResponse.json({ error: 'Event not found' }, { status: 404 })
  // Existing event IDs may be numeric or UUIDs, depending on the database setup.
  if (!/^(\d+|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12})$/i.test(id)) {
    return notFound()
  }

  try {
    // Select public event fields explicitly instead of returning every table column.
    // maybeSingle returns null when there is no event with this ID.
    const { data, error } = await supabase
      .from('events')
      .select('id,title,description,location,start_time,end_time,flyer_url,college,event_type,food')
      .eq('id', id)
      .maybeSingle()

    if (error) {
      // PostgreSQL uses 22P02 for a wrong ID format and 22003 for an out-of-range number.
      // Both mean the link cannot identify an event in this database.
      if (error.code === '22P02' || error.code === '22003') return notFound()
      return NextResponse.json({ error: 'Unable to load event' }, { status: 500 })
    }
    if (!data) return notFound()
    return NextResponse.json(data)
  } catch {
    // Return a general message rather than exposing internal database errors.
    return NextResponse.json({ error: 'Unable to load event' }, { status: 500 })
  }
}

async function getPoster() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.role !== 'poster') return null
  return session.user
}

export async function PATCH(req: Request, { params }: Params) {
  const { id } = await params
  const user = await getPoster()
  if (!user) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

  const body = await req.json()

  const limitText = body.rsvp_limit == null ? '' : String(body.rsvp_limit)
  const limitError = validateRsvpLimit(limitText)
  if (limitError) return NextResponse.json({ error: limitError }, { status: 400 })

  // Remember the current flyer so its file can be deleted if it's replaced or removed
  const { data: current } = await supabase
    .from('events')
    .select('flyer_url') 
    .eq('id', id) 
    .eq('created_by', user.id) 
    .maybeSingle()

  const { data, error } = await supabase
    .from('events')
    .update({
      title: body.title,
      description: body.description || null,
      location: body.location || null,
      college: body.college || null,
      event_type: body.event_type || null,
      food: Boolean(body.food),
      rsvp_enabled: Boolean(body.rsvp_enabled),
      rsvp_limit: body.rsvp_enabled ? parseRsvpLimit(limitText) : null,
      start_time: body.start_time,
      end_time: body.end_time,
      flyer_url: body.flyer_url || null,
    })
    .eq('id', id)
    .eq('created_by', user.id)
    .select()
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Event not found or not yours' }, { status: 404 })

  // The event saved, so now it's safe to delete the old flyer file
  if (current?.flyer_url && current.flyer_url !== data.flyer_url) { 
    await deleteFlyerFile(current.flyer_url, user.id) 
  }

  return NextResponse.json(data)
}

export async function DELETE(_req: Request, { params }: Params) {
  const { id } = await params
  const user = await getPoster()
  if (!user) return NextResponse.json({ error: 'Not allowed' }, { status: 403 })

  const { data, error } = await supabase
    .from('events')
    .delete()
    .eq('id', id)
    .eq('created_by', user.id)
    .select()
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Event not found or not yours' }, { status: 404 })

  // Deleting an event also deletes its flyer file
  await deleteFlyerFile(data.flyer_url, user.id) 
  return NextResponse.json({ deleted: true })
}

//want changes for US-3.3.1 to show up for PR
