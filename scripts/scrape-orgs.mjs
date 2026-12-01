import * as cheerio from 'cheerio'
import { writeFileSync } from 'node:fs'

const PAGE_URL = 'https://getinvolved.ucsc.edu/student-organizations/join/'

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

  orgs.set(name, { name, description, instagram_url, status })
}

writeFileSync('organizations.json', JSON.stringify([...orgs.values()], null, 2))
console.log(`Saved ${orgs.size} organizations`)