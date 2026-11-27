import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: null }))
  await page.route('**://*.tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQz8AAAAASUVORK5CYII=', 'base64'),
  }))
})

test('viewer opens Past Events from the menu, sees only completed events, and opens details', async ({ page, request }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const response = await request.get('/api/past-events')
  expect(response.status()).toBe(200)
  expect((await response.json()).map((item: { title: string }) => item.title))
    .toEqual(['Past Campus Night', 'Older Workshop Without End'])
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Past Events' }).click()
  await expect(page).toHaveURL(/\/past-events$/)
  await expect(page.getByRole('heading', { name: 'Past Events', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: /Past Campus Night/ })).toBeVisible()
  await expect(page.getByText('Ongoing Exhibition')).toHaveCount(0)
  await expect(page.getByText('Campus Game Night', { exact: true })).toHaveCount(0)
  await page.screenshot({ path: '/tmp/ucsc-past-events-desktop.png', fullPage: true })
  await page.getByRole('button', { name: /Past Campus Night/ }).click()
  const dialog = page.getByRole('dialog', { name: 'Past Campus Night' })
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Close event details' }).click()
  await page.setViewportSize({ width: 390, height: 844 })
  await page.screenshot({ path: '/tmp/ucsc-past-events-mobile.png', fullPage: true })
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
  await page.getByRole('button', { name: 'Open menu' }).click()
  await page.getByRole('link', { name: 'Calendar', exact: true }).click()
  await expect(page).toHaveURL('/')
  expect(errors).toEqual([])
})

