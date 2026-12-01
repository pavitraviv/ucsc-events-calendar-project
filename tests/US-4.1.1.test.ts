import { describe, test, expect } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { createClient } from '@supabase/supabase-js'

if (existsSync('.env.local')) {
  process.loadEnvFile('.env.local')
}

const EMAIL_REGEX = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i

const supabaseUrl = process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL!
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const anonKey = process.env.SUPABASE_ANON_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

const adminClient = createClient(supabaseUrl, serviceKey)
const publicClient = createClient(supabaseUrl, anonKey)

describe('US-4.1.1: Database of UCSC Student Organizations', () => {
  test('US-4.1.1 AC1: organizations.json exists and contains scraped entries', () => {
    expect(existsSync('organizations.json')).toBe(true)
    const orgs = JSON.parse(readFileSync('organizations.json', 'utf8'))
    expect(Array.isArray(orgs)).toBe(true)
    expect(orgs.length).toBeGreaterThan(0)
  })

  test('US-4.1.1 AC2: every entry has a name and optional description and Instagram link', () => {
    const orgs = JSON.parse(readFileSync('organizations.json', 'utf8'))
    for (const org of orgs) {
      expect(typeof org.name).toBe('string')
      expect(org.name.trim().length).toBeGreaterThan(0)
      expect('description' in org).toBe(true)
      expect('instagram_url' in org).toBe(true)
      if (org.instagram_url) {
        expect(org.instagram_url).toMatch(/^https:\/\/(www\.)?instagram\.com\//)
      }
    }
  })

  test('US-4.1.1 AC3: status is strictly active, probation, or suspended', () => {
    const orgs = JSON.parse(readFileSync('organizations.json', 'utf8'))
    const validStatuses = ['active', 'probation', 'suspended']
    for (const org of orgs) {
      expect(validStatuses).toContain(org.status)
    }
  })

  test('US-4.1.1 AC4: dismissed organizations are excluded from file and database', async () => {
    const orgs = JSON.parse(readFileSync('organizations.json', 'utf8'))
    const fileNames = orgs.map((o: { name: string }) => o.name.toLowerCase())
    expect(fileNames.some((n: string) => n.includes('ready to start your own organization'))).toBe(false)

    const { data, error } = await adminClient.from('organizations').select('name')
    expect(error).toBeNull()
    const dbNames = (data ?? []).map((r) => r.name.toLowerCase())
    expect(dbNames.some((n) => n.includes('ready to start your own organization'))).toBe(false)
  })

  test('US-4.1.1 AC5: load script populates Supabase and re-running creates no duplicates', async () => {
    const { data: before, error: beforeErr } = await adminClient.from('organizations').select('name')
    expect(beforeErr).toBeNull()
    expect((before ?? []).length).toBeGreaterThan(0)

    execFileSync('node', ['--env-file=.env.local', 'scripts/load-orgs.mjs'], { stdio: 'pipe' })

    const { data: after, error: afterErr } = await adminClient.from('organizations').select('name')
    expect(afterErr).toBeNull()
    const uniqueNames = new Set((after ?? []).map((r) => r.name))
    expect(after?.length).toBe(before?.length)
    expect(uniqueNames.size).toBe(after?.length)
  })

  test('US-4.1.1 AC6: neither organizations.json nor Supabase table contains email addresses', async () => {
    const rawJson = readFileSync('organizations.json', 'utf8')
    expect(EMAIL_REGEX.test(rawJson)).toBe(false)

    const { data, error } = await adminClient
      .from('organizations')
      .select('name, description, instagram_url')
    expect(error).toBeNull()
    expect(EMAIL_REGEX.test(JSON.stringify(data))).toBe(false)
  })

  test('US-4.1.1 AC7: public API request without service role key returns no data', async () => {
    const { data } = await publicClient.from('organizations').select('*')
    expect(data ?? []).toEqual([])
  })
})