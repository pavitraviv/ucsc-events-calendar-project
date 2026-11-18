import { NextResponse } from 'next/server'
import { headers } from 'next/headers'
import { randomUUID } from 'crypto' 
import { auth } from '@/lib/auth'
import { supabase } from '@/lib/supabase'

const MAX_BYTES = 4 * 1024 * 1024 
const TYPES: Record<string, string> = {
  'image/png': 'png', 
  'image/jpeg': 'jpg', 
  'image/webp': 'webp', 
  'image/gif': 'gif',
}

export async function POST(req: Request) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session || session.user.role !== 'poster') {
    return NextResponse.json({ error: 'Not allowed' }, { status: 403 })
  }

  const form = await req.formData()
  const file = form.get('flyer')
  if (!(file instanceof File)) {
    return NextResponse.json({ error: 'No flyer file' }, { status: 400 })
  }
  const ext = TYPES[file.type]
  if (!ext) {
    return NextResponse.json({ error: 'Flyer must be a PNG, JPG, WebP or GIF' }, { status: 400 })
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: 'Flyer must be under 4 MB' }, { status: 413 })
  }

  const path = `${session.user.id}/${randomUUID()}.${ext}`
  const { error } = await supabase.storage
    .from('flyers')
    .upload(path, Buffer.from(await file.arrayBuffer()), { contentType: file.type })
  if (error) return NextResponse.json({ error: 'Upload failed' }, { status: 500 })

  const { data } = supabase.storage.from('flyers').getPublicUrl(path)
  return NextResponse.json({ url: data.publicUrl })
}

//whole file was made during US-3.3.1