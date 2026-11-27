import { createServer } from 'node:http'

// A local PostgREST stand-in: browser tests still exercise the real Next handler
// and Supabase client, without credentials or writes to the team's database.
const event = {
  id: 42,
  title: 'Campus Game Night',
  description: 'Join other UCSC students for board games and snacks.',
  location: 'Stevenson Event Center',
  start_time: '2028-12-01T18:00:00-08:00',
  end_time: '2028-12-01T20:00:00-08:00',
  flyer_url: null,
  college: 'Stevenson',
  event_type: 'Social',
  food: true,
}

const historyEvents = [
  { ...event, id: 70, title: 'Past Campus Night', start_time: '2000-11-06T02:00:00Z', end_time: '2000-11-06T04:00:00Z' },
  { ...event, id: 71, title: 'Older Workshop Without End', start_time: '2000-10-01T18:00:00Z', end_time: null },
  { ...event, id: 72, title: 'Ongoing Exhibition', start_time: '2000-01-01T18:00:00Z', end_time: '2099-12-01T18:00:00Z' },
  event,
]

createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1:4400')
  response.setHeader('Content-Type', 'application/json')
  if (url.pathname === '/') return response.end('{}')
  if (url.pathname !== '/rest/v1/events' || request.method !== 'GET') {
    response.writeHead(404)
    return response.end('{}')
  }
  const id = url.searchParams.get('id')
  const historyFilter = url.searchParams.get('or')
  if (historyFilter) {
    // Model the real PostgREST time boundary so the browser verifies the server
    // predicate as well as the rendered list. Future and ongoing events stay out.
    const boundary = historyFilter.match(/end_time\.lte\.([^,]+)/)?.[1]
    const now = Date.parse(boundary ?? '')
    const completed = historyEvents.filter(item => Date.parse(item.end_time ?? item.start_time) <= now)
      .sort((a, b) => Date.parse(b.start_time) - Date.parse(a.start_time))
    const offset = Number(url.searchParams.get('offset') ?? 0)
    const limit = Number(url.searchParams.get('limit') ?? 1000)
    const page = completed.slice(offset, offset + limit)
    response.setHeader('Content-Range', `${offset}-${offset + page.length - 1}/${completed.length}`)
    return response.end(JSON.stringify(page))
  }
  if (id === 'eq.500') {
    response.writeHead(500)
    return response.end(JSON.stringify({ message: 'Test database failure', code: 'XX000' }))
  }
  // The calendar list is empty: direct links must work without list membership.
  response.end(JSON.stringify(id === 'eq.42' ? [event] : []))
}).listen(4400, '127.0.0.1')
