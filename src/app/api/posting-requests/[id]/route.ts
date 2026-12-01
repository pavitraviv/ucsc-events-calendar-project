import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
import { Pool } from 'pg'
import { auth } from '@/lib/auth'
import { isPostingAdmin } from '@/lib/posting-admins'

function getAdminSupabase() {
  const url = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY')
  }
  return createClient(url, key)
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }
  if (!isPostingAdmin(session.user.email)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await context.params
  const requestId = Number(id)
  
  if (!Number.isInteger(requestId) || requestId <= 0) {
    return NextResponse.json({ error: 'Invalid request id' }, { status: 400 })
  }

  let body: { action?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const action = body.action === 'approve' ? 'approved' : body.action === 'reject' ? 'rejected' : null
  if (!action) {
    return NextResponse.json({ error: 'Action must be approve or reject' }, { status: 400 })
  }

  const supabase = getAdminSupabase()
  const { data: target, error: findError } = await supabase
    .from('poster_requests')
    .select('*')
    .eq('id', requestId)
    .single()

  if (findError || !target) {
    return NextResponse.json({ error: 'Request not found' }, { status: 404 })
  }

  const { data: updated, error: updateError } = await supabase
    .from('poster_requests')
    .update({
      status: action,
      reviewed_at: new Date().toISOString(),
    })
    .eq('id', requestId)
    .select()
    .single()

  if (updateError) {
    return NextResponse.json({ error: 'Failed to update request' }, { status: 500 })
  }

  if (action === 'approved' && process.env.DATABASE_URL) {
    const pool = new Pool({ connectionString: process.env.DATABASE_URL })
    try {
      await pool.query('UPDATE "user" SET role = $1 WHERE id = $2', ['poster', target.user_id])
    } finally {
      await pool.end()
    }
  }

  return NextResponse.json({ request: updated })
}