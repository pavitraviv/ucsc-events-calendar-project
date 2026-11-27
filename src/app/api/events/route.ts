import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'
import { validateRsvpLimit, parseRsvpLimit } from '@/lib/rsvp'

//want to show code in PR

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const search = searchParams.get('search')
  const college = searchParams.get('college')
  const eventType = searchParams.get('event_type')
  const food = searchParams.get('food')

  let query = supabase.from('events').select('*')

  if (search) {
    const sanitizedSearch = search.trim().replace(/[%_]/g, '')
    query = query.or(`title.ilike.%${sanitizedSearch}%,description.ilike.%${sanitizedSearch}%`)
  }

  if (college) {
    query = query.eq('college', college)
  }
  if (eventType) {
    query = query.eq('event_type', eventType)
  }
  if (food !== null && food !== '') {
    query = query.eq('food', food === 'true')
  }

  const { data, error } = await query.order('start_time')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (!data || data.length === 0) {
    return NextResponse.json({
      events: [],
      message: "No similar events exist matching your search criteria."
    }, { status: 404 })
  }
  
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.role !== 'poster') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }

  const body = await req.json()
  const limitText = body.rsvp_limit == null ? '' : String(body.rsvp_limit)
  const limitError = validateRsvpLimit(limitText)
  if (limitError) return NextResponse.json({ error: limitError }, { status: 400 })
  const { data, error } = await supabase
    .from('events')
    .insert({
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
        flyer_url: body.flyer_url || null,  //created during this task
        created_by: session.user.id,
    })

    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}