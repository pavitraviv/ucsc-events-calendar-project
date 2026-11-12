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

createServer((request, response) => {
  const url = new URL(request.url, 'http://127.0.0.1:4400')
  response.setHeader('Content-Type', 'application/json')
  if (url.pathname === '/') return response.end('{}')
  if (url.pathname !== '/rest/v1/events' || request.method !== 'GET') {
    response.writeHead(404)
    return response.end('{}')
  }
  const id = url.searchParams.get('id')
  if (id === 'eq.500') {
    response.writeHead(500)
    return response.end(JSON.stringify({ message: 'Test database failure', code: 'XX000' }))
  }
  // The calendar list is empty: direct links must work without list membership.
  response.end(JSON.stringify(id === 'eq.42' ? [event] : []))
}).listen(4400, '127.0.0.1')
