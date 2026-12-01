import * as cheerio from 'cheerio'
import { writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const PAGE_URL = 'https://getinvolved.ucsc.edu/student-organizations/join/'
const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi

// Cloudflare's "email protection" hides addresses as a hex string; this decodes it
function decodeCfEmail(hex) {
  const key = parseInt(hex.slice(0, 2), 16)
  let out = ''
  for (let i = 2; i < hex.length; i += 2) {
    out += String.fromCharCode(parseInt(hex.slice(i, i + 2), 16) ^ key)
  }
  return out
}

const res = await fetch(PAGE_URL, {
  headers: { 'User-Agent': 'ucsc-events-calendar class project' },
})
if (!res.ok) throw new Error(`Request failed: ${res.status}`)
const $ = cheerio.load(await res.text())

const orgs = new Map()

for (const h2 of $('h2').toArray()) {
  const name = $(h2).text().trim()
  const lower = name.toLowerCase()
  if (lower.startsWith('ready to start your own organization')) break
  if (!name || lower === 'browse by category' || lower === 'search') continue

  // Everything between this heading and the next heading
  const block = $(h2).nextUntil('h2')
  const text = block.text()

  const description =
    block.filter('p').toArray()
      .map((p) => $(p).text().trim())
      .find((t) => t && !/^(instagram|email)/i.test(t)) ?? null

  let instagram_url = null
  const href = block.find('a[href*="instagram.com"]').first().attr('href')
  if (href) {
    try {
      const u = new URL(href)
      instagram_url = `${u.origin}${u.pathname}`
    } catch {}
  }

  const status = /interim suspension|suspended/i.test(text)
    ? 'suspended'
    : /probation/i.test(text)
      ? 'probation'
      : 'active'

  // Collect emails: mailto links, Cloudflare-protected links, and plain text
  const found = new Set()

  const addEmail = (value) => {
    const match = value?.match(EMAIL_RE)
    if (match) found.add(match[0].toLowerCase())
  }

  block.find('a[href^="mailto:"]').each((_, a) => {
    addEmail(decodeURIComponent($(a).attr('href').replace(/^mailto:/i, '').split('?')[0]))
  })

  block.find('[data-cfemail]').each((_, el) => {
    addEmail(decodeCfEmail($(el).attr('data-cfemail')))
  })

  for (const m of text.matchAll(EMAIL_RE)) addEmail(m[0])

  orgs.set(name, { name, description, instagram_url, status, emails: [...found] })
}

const all = [...orgs.values()]

// Write to the project root (one level above scripts/)
const outPath = fileURLToPath(new URL('../organizations.json', import.meta.url))
writeFileSync(outPath, JSON.stringify(all, null, 2))

const withEmail = all.filter((o) => o.emails.length > 0).length
const nonUcsc = all.flatMap((o) => o.emails).filter((e) => !e.endsWith('@ucsc.edu')).length
console.log(`Saved ${all.length} organizations to ${outPath}`)
console.log(`${withEmail} have at least one email; ${nonUcsc} emails are not @ucsc.edu`)