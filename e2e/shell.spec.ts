import { expect, test, type Page } from '@playwright/test'

// Runs without the API: the session is made up, and every list is empty.
async function signIn(page: Page) {
  await page.route('**/api/v1/**', (route) => route.fulfill({ json: { items: [] } }))
  await page.addInitScript(() => {
    sessionStorage.setItem(
      'session',
      JSON.stringify({
        token: 'e2e-token',
        expiresAt: new Date(Date.now() + 30 * 60_000).toISOString(),
        identity: {
          companyId: '3f9c2a71-0000-4000-8000-000000000000',
          companyName: 'Baltic Haul Logistics International',
          email: 'ops@example.com',
        },
      }),
    )
  })
  await page.goto('/my/offers')
}

const fitsWidth = (page: Page) =>
  page.evaluate<boolean>('document.documentElement.scrollWidth <= innerWidth')

test('signed-out visitors land on sign-in', async ({ page }) => {
  await page.goto('/bookings')
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible()
  await expect(page).toHaveURL('/sign-in?next=%2Fbookings')
})

test('at 1440px the navigation is always visible', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 })
  await signIn(page)
  await expect(page.getByRole('link', { name: 'My offers' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Menu' })).toBeHidden()
  expect(await fitsWidth(page)).toBe(true)
  await page.screenshot({ path: 'test-results/shell-1440.png' })
})

test('at 390px the navigation is behind the menu button', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await signIn(page)
  const menu = page.getByRole('button', { name: 'Menu' })
  const offers = page.getByRole('link', { name: 'My offers' })
  await expect(offers).toBeHidden()
  for (const name of ['Post cargo', 'Post capacity']) {
    await expect(page.getByRole('link', { name })).toBeInViewport({ ratio: 1 })
  }
  await expect(page.getByRole('button', { name: /Baltic Haul/ })).toBeInViewport({ ratio: 1 })
  expect(await fitsWidth(page)).toBe(true)

  await menu.click()
  await expect(offers).toBeVisible()
  await page.screenshot({ path: 'test-results/shell-390.png' })

  await page.keyboard.press('Escape')
  await expect(offers).toBeHidden()
  await expect(menu).toBeFocused()
})
