import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  // Session storage is independent of this public viewing feature.
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: null }))
  // Keep map tests independent of external tile servers and internet access.
  await page.route('**://*.tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQz8AAAAASUVORK5CYII=', 'base64'),
  }))
})

test('US-3.2.1 copies a link, opens it signed out, and survives refresh', async ({ page, context }) => {
  const errors: string[] = []
  const consoleErrors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/?event=42&search=unrelated')
  await expect(page).toHaveTitle(/UCSC Events Calendar|Create Next App/)
  const dialog = page.getByRole('dialog', { name: 'Campus Game Night' })
  await expect(dialog).toBeVisible()
  await expect(dialog).toContainText('Stevenson Event Center')
  await dialog.getByRole('button', { name: 'Copy link' }).focus()
  await page.keyboard.press('Enter')
  await expect(dialog.getByRole('status')).toHaveText('Link copied!')
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('http://127.0.0.1:3000/?event=42')
  await page.reload()
  await expect(dialog).toBeVisible()
  await page.screenshot({ path: '/tmp/ucsc-share-link-desktop.png' })
  await page.setViewportSize({ width: 390, height: 844 })
  await expect(dialog.getByRole('button', { name: 'Copy link' })).toBeVisible()
  const box = await dialog.boundingBox()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.width).toBeLessThanOrEqual(390)
  await page.screenshot({ path: '/tmp/ucsc-share-link-mobile.png' })
  await dialog.getByRole('button', { name: 'Close event details' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page).toHaveURL('http://127.0.0.1:3000/?search=unrelated')
  expect(errors).toEqual([])
  expect(consoleErrors).toEqual([])
})

test('US-3.2.1 offers manual copying after browser clipboard denial', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true })
  })
  await page.goto('/?event=42')
  await page.getByRole('button', { name: 'Copy link' }).click()
  await expect(page.getByRole('status')).toHaveText('Copy this link manually.')
  const link = page.getByRole('textbox', { name: 'Event link' })
  await expect(link).toHaveValue('http://127.0.0.1:3000/?event=42')
  await link.focus()
  expect(await link.evaluate(input => (input as HTMLInputElement).selectionStart)).toBe(0)
  expect(await link.evaluate(input => (input as HTMLInputElement).selectionEnd)).toBe(31)
})

test('US-3.2.1 reports missing events and database failures through the real endpoint', async ({ page, request }) => {
  for (const [id, status, message] of [
    ['999', 404, 'Event not found'],
    ['bad-id', 404, 'Event not found'],
    ['500', 500, 'Unable to load event. Please try again.'],
  ] as const) {
    expect((await request.get(`/api/events/${id}`)).status()).toBe(status)
    await page.goto(`/?event=${id}`)
    await expect(page.getByRole('status')).toHaveText(message)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'UCSC Events Calendar' })).toBeVisible()
  await expect(page.getByRole('status')).toHaveCount(0)
})

test('US-3.2.1 keeps map directions available from a shared event', async ({ page }) => {
  await page.goto('/?event=42')
  const dialog = page.getByRole('dialog', { name: 'Campus Game Night' })
  await expect(dialog.getByRole('button', { name: 'Copy link' })).toBeVisible()
  await dialog.getByRole('button', { name: 'Get Directions' }).click()
  await expect(dialog).not.toBeVisible()
  await expect(page.getByRole('link', { name: 'Open Maps' })).toHaveAttribute(
    'href', 'https://www.google.com/maps/dir/?api=1&destination=36.9962,-122.0524'
  )
  await expect(page).toHaveURL('http://127.0.0.1:3000/')
})
