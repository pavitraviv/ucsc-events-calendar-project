import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

type Params = { params: Promise<{ id: string }> }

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
  const { data, error } = await supabase
    .from('events')
    .update({
      title: body.title,
      description: body.description || null,
      location: body.location || null,
      college: body.college || null,
      event_type: body.event_type || null,
      food: Boolean(body.food),
      start_time: body.start_time,
      end_time: body.end_time,
    })
    .eq('id', id)
    .eq('created_by', user.id)
    .select()
    .maybeSingle()

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!data) return NextResponse.json({ error: 'Event not found or not yours' }, { status: 404 })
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
  return NextResponse.json({ deleted: true })
}