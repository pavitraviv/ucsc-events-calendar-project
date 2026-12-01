import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'

const rootPath = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url))

if (existsSync(rootPath('.env.local'))) process.loadEnvFile(rootPath('.env.local'))

const ONLY_UCSC = true // only keep @ucsc.edu emails as posters

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const scraped = JSON.parse(readFileSync(rootPath('organizations.json'), 'utf8'))

// Step 1: insert organizations that aren't in the table yet
const { data: existingOrgs, error: existingErr } = await supabase
  .from('organizations')
  .select('id, name')
if (existingErr) throw existingErr

const knownNames = new Set(existingOrgs.map((o) => o.name.trim().toLowerCase()))

const newOrgs = scraped
  .filter((o) => !knownNames.has(o.name.trim().toLowerCase()))
  .map(({ name, description, instagram_url, status }) => ({
    name,
    description,
    instagram_url,
    status,
  }))

if (newOrgs.length > 0) {
  const { error } = await supabase.from('organizations').insert(newOrgs)
  if (error) throw error
}
console.log(`Inserted ${newOrgs.length} new organizations`)

// Step 2: reload organizations so every org has its id
const { data: dbOrgs, error: orgErr } = await supabase.from('organizations').select('id, name')
if (orgErr) throw orgErr
const idByName = new Map(dbOrgs.map((o) => [o.name.trim().toLowerCase(), o.id]))

// Step 3: insert contact emails that aren't in organization_contacts yet
const { data: existingContacts, error: contactErr } = await supabase
  .from('organization_contacts')
  .select('organization_id, email')
if (contactErr) throw contactErr
const seen = new Set(existingContacts.map((c) => `${c.organization_id}|${c.email.toLowerCase()}`))

const rows = []
for (const org of scraped) {
  const organization_id = idByName.get(org.name.trim().toLowerCase())
  if (!organization_id) continue
  for (const email of org.emails ?? []) {
    if (ONLY_UCSC && !email.endsWith('@ucsc.edu')) continue
    const key = `${organization_id}|${email}`
    if (seen.has(key)) continue
    seen.add(key)
    rows.push({ organization_id, email })
  }
}

if (rows.length > 0) {
  const { error } = await supabase.from('organization_contacts').insert(rows)
  if (error) throw error
}
console.log(`Inserted ${rows.length} contacts`)