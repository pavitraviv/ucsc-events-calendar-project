import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { createClient } from '@supabase/supabase-js'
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

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url)
  const includeAll = searchParams.get('includeRequests') === 'true'
  const supabase = getAdminSupabase()

  const { data: organizations, error: orgError } = await supabase
    .from('organizations')
    .select('id, name, status')
    .order('name', { ascending: true })

  if (orgError) {
    return NextResponse.json({ error: 'Failed to load organizations' }, { status: 500 })
  }

  if (!includeAll) {
    return NextResponse.json({ organizations: organizations ?? [] })
  }

  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }

  if (!isPostingAdmin(session.user.email)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }
  
  const { data: requests, error: reqError } = await supabase
    .from('poster_requests')
    .select('*')
    .order('created_at', { ascending: false })

  if (reqError) {
    return NextResponse.json({ error: 'Failed to load posting requests' }, { status: 500 })
  }

  return NextResponse.json({
    organizations: organizations ?? [],
    requests: requests ?? [],
  })
}

export async function POST(request: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session) {
    return NextResponse.json({ error: 'Not signed in' }, { status: 401 })
  }

  let body: {
    organization_id?: unknown
    role_title?: unknown
    reason?: unknown
    contact_email?: unknown
  }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const organizationId = Number(body.organization_id)
  const roleTitle = typeof body.role_title === 'string' ? body.role_title.trim() : ''
  const reason = typeof body.reason === 'string' ? body.reason.trim() : ''
  const userEmail =
    (typeof body.contact_email === 'string' && body.contact_email.trim()) ||
    session.user.email

  if (!Number.isInteger(organizationId) || organizationId <= 0) {
    return NextResponse.json({ error: 'Please select an organization.' }, { status: 400 })
  }
  if (!roleTitle) {
    return NextResponse.json({ error: 'Please enter your role or officer title.' }, { status: 400 })
  }
  if (!reason) {
    return NextResponse.json({ error: 'Please provide a short reason.' }, { status: 400 })
  }

  const supabase = getAdminSupabase()

  const { data: org, error: orgLookupError } = await supabase
    .from('organizations')
    .select('id, name')
    .eq('id', organizationId)
    .single()

  if (orgLookupError || !org) {
    return NextResponse.json({ error: 'Organization not found.' }, { status: 404 })
  }

  const { data: existingPending, error: dupError } = await supabase
    .from('poster_requests')
    .select('id')
    .eq('user_id', session.user.id)
    .eq('organization_id', organizationId)
    .eq('status', 'pending')
    .limit(1)

  if (dupError) {
    return NextResponse.json({ error: 'Could not verify existing requests.' }, { status: 500 })
  }
  if (existingPending && existingPending.length > 0) {
    return NextResponse.json(
      { error: 'You already have a pending request for this organization.' },
      { status: 409 }
    )
  }

  const { data: created, error: insertError } = await supabase
    .from('poster_requests')
    .insert({
      user_id: session.user.id,
      user_email: userEmail,
      organization_id: org.id,
      organization_name: org.name,
      role_title: roleTitle,
      reason,
      status: 'pending',
    })
    .select()
    .single()

  if (insertError) {
    return NextResponse.json({ error: 'Could not submit posting request.' }, { status: 500 })
  }

  return NextResponse.json({ request: created }, { status: 201 })
}