import { createClient } from '@supabase/supabase-js'
import { readFileSync } from 'node:fs'

const supabaseUrl = process.env.SUPABASE_URL
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!supabaseUrl || !serviceRoleKey) {
  throw new Error('Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment')
}

const supabase = createClient(supabaseUrl, serviceRoleKey)
const SOURCE = 'https://getinvolved.ucsc.edu/student-organizations/join/'
const nowIso = new Date().toISOString()

const orgs = JSON.parse(readFileSync('organizations.json', 'utf8')).map((o) => ({
  name: o.name,
  description: o.description ?? null,
  instagram_url: o.instagram_url ?? null,
  status: o.status ?? 'active',
  source_url: SOURCE,
  scraped_at: nowIso,
}))

const { error } = await supabase
  .from('organizations')
  .upsert(orgs, { onConflict: 'name' })

if (error) throw error
console.log(`Upserted ${orgs.length} organizations`)