import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

type Context = { params: Promise<{ id: string }> }
type Action = 'read' | 'save' | 'remove'

async function handleInterest(context: Context, action: Action) {
  // The session is the only trusted source of identity. Never accept a user ID
  // from the browser: the server database client can access every user's rows.
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Sign in to mark events as interested.' }, { status: 401 })
  }

  const { id } = await context.params
  const { data: event, error: eventError } = await supabase
    .from('events').select('id').eq('id', id).maybeSingle()
  if (eventError) return NextResponse.json({ error: 'Unable to load event.' }, { status: 500 })
  if (!event) return NextResponse.json({ error: 'Event not found.' }, { status: 404 })

  const userId = session.user.id
  if (action === 'read') {
    const { data, error } = await supabase.from('event_interests')
      .select('event_id').eq('event_id', event.id).eq('user_id', userId).maybeSingle()
    if (error) return NextResponse.json({ error: 'Unable to load interest.' }, { status: 500 })
    return NextResponse.json({ interested: Boolean(data) })
  }

  if (action === 'save') {
    // The composite primary key and upsert make repeated saves harmless.
    const { error } = await supabase.from('event_interests').upsert(
      { event_id: event.id, user_id: userId },
      { onConflict: 'user_id,event_id', ignoreDuplicates: true },
    )
    if (error) return NextResponse.json({ error: 'Unable to save interest.' }, { status: 500 })
    return NextResponse.json({ interested: true })
  }

  // Both filters are required: removing a heart must affect only this account.
  const { error } = await supabase.from('event_interests')
    .delete().eq('event_id', event.id).eq('user_id', userId)
  if (error) return NextResponse.json({ error: 'Unable to remove interest.' }, { status: 500 })
  return NextResponse.json({ interested: false })
}

export async function GET(_request: Request, context: Context) {
  return handleInterest(context, 'read')
}

export async function PUT(_request: Request, context: Context) {
  return handleInterest(context, 'save')
}

export async function DELETE(_request: Request, context: Context) {
  return handleInterest(context, 'remove')
}
