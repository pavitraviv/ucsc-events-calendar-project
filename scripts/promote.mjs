import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { createClient } from '@supabase/supabase-js'
import pg from 'pg'

const rootPath = (file) => fileURLToPath(new URL(`../${file}`, import.meta.url))
if (existsSync(rootPath('.env.local'))) process.loadEnvFile(rootPath('.env.local'))

const supabase = createClient(
  process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

const { data: contacts, error } = await supabase.from('organization_contacts').select('email')
if (error) throw error

const emails = [...new Set(contacts.map((c) => c.email.toLowerCase()))]

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
try {
  const res = await pool.query(
    `UPDATE "user" SET role = 'poster'
     WHERE lower(email) = ANY($1::text[]) AND role <> 'poster'`,
    [emails]
  )
  console.log(`Promoted ${res.rowCount} existing accounts to poster`)
} finally {
  await pool.end()
}