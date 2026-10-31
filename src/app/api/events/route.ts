import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

export async function GET() {
  const { data, error } = await supabase
    .from('events')
    .select('*')
    .order('start_time')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data)
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.role !== 'poster') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }

  const body = await req.json()
  const { data, error } = await supabase
    .from('events')
    .insert({
        title: body.title,
        description: body.description || null,
        location: body.location || null,
        college: body.college || null,
        event_type: body.event_type || null,
        food: Boolean(body.food),
        start_time: body.start_time,
        end_time: body.end_time,
        created_by: session.user.id,
    })

    .select()
    .single()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json(data, { status: 201 })
}