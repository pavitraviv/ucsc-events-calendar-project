import { expect, test } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: null }))
  await page.route('**://*.tile.openstreetmap.org/**', route => route.fulfill({
    contentType: 'image/png',
    body: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aQz8AAAAASUVORK5CYII=', 'base64'),
  }))
})

test('signed-in heart restores after refresh and supports removal', async ({ page }) => {
  // Authentication and interest storage are isolated here; route unit tests
  // separately verify the real handler's session and database access rules.
  await page.route('**/api/auth/get-session', route => route.fulfill({ json: {
    session: { id: 'test-session', userId: 'alice', expiresAt: '2099-01-01T00:00:00Z' },
    user: { id: 'alice', name: 'Test Viewer', email: 'viewer@ucsc.edu', role: 'attendee' },
  } }))
  let interested = false
  await page.route('**/api/events/42/interest', route => {
    if (route.request().method() === 'PUT') interested = true
    if (route.request().method() === 'DELETE') interested = false
    return route.fulfill({ json: { interested } })
  })
  await page.goto('/?event=42')
  await page.getByRole('button', { name: 'Mark as interested' }).click()
  await expect(page.getByRole('button', { name: 'Remove interest' })).toHaveAttribute('aria-pressed', 'true')
  await page.reload()
  await expect(page.getByRole('button', { name: 'Remove interest' })).toHaveAttribute('aria-pressed', 'true')
  await page.screenshot({ path: '/tmp/ucsc-event-interest.png' })
  await page.getByRole('button', { name: 'Remove interest' }).click()
  await expect(page.getByRole('button', { name: 'Mark as interested' })).toHaveAttribute('aria-pressed', 'false')
})
