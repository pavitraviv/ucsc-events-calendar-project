import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase'
import type { CalendarEvent } from '@/app/EventDetails'

export async function GET() {
  // Compare absolute instants on the server. The browser formats results in
  // Pacific time, but its own clock does not decide which events have finished.
  const now = new Date().toISOString()
  const events: CalendarEvent[] = []
  const pageSize = 1000

  // Supabase limits each response. Read successive pages so older events are
  // still included when the archive grows beyond a single response's limit.
  let offset = 0
  while (true) {
    const { data, count, error } = await supabase.from('events').select('*', { count: 'exact' })
      .or(`end_time.lte.${now},and(end_time.is.null,start_time.lte.${now})`)
      .order('start_time', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + pageSize - 1)

    if (error) {
      return NextResponse.json({ error: 'Unable to load past events.' }, { status: 500 })
    }
    if (!data?.length) break
    events.push(...data)
    // Advance by the actual result size: a database may impose a smaller cap.
    // The count also avoids requesting a range beyond the last matching row.
    offset += data.length
    if (count !== null && offset >= count) break
  }

  // Empty history is a successful response, not a missing page.
  return NextResponse.json(events)
}
