import { randomUUID } from 'node:crypto'
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { apiCompany, daysAhead, inventCompany, signIn, type Company } from './companies.ts'

const city = `Axeville ${randomUUID().slice(0, 8)}`
const cargo = {
  kind: 'CARGO',
  load_type: 'FTL',
  origin: { city, country: 'PL' },
  destination: { city: 'Riga', country: 'LV' },
  weight_kg: 18000,
  price_minor: 125000,
  pickup_from: daysAhead(2),
  pickup_to: daysAhead(4),
}

let owner: Company
let bidder: Company
let listing: string
let biddable: string
let booking: string

test.beforeAll(async ({ playwright, baseURL }) => {
  const request = await playwright.request.newContext({ baseURL: baseURL! })
  owner = inventCompany('Baltic Haul', 'LT')
  bidder = inventCompany('Nordic Freight', 'SE')
  const asOwner = await apiCompany(request, owner)
  const asBidder = await apiCompany(request, bidder)
  listing = (await asOwner('/listings', cargo)).id
  biddable = (await asOwner('/listings', cargo)).id
  const booked = await asOwner('/listings', cargo)
  await asBidder(`/listings/${listing}/offers`, { price_minor: 118000 })
  const offer = await asBidder(`/listings/${booked.id}/offers`)
  booking = (await asOwner(`/offers/${offer.id}/accept`)).id
  await request.dispose()
})

async function check(page: Page, name: string) {
  await expect(page.getByText(/^Loading (?!metres)/)).toHaveCount(0)
  await page.screenshot({
    path: `test-results/pages/${test.info().project.name}-${name}.png`,
    fullPage: true,
  })
  const { violations } = await new AxeBuilder({ page }).analyze()
  const found = violations
    .filter(({ impact }) => impact === 'serious' || impact === 'critical')
    .map(({ id, nodes }) => `${name}: ${id} at ${nodes.map((node) => node.target).join(' | ')}`)
  expect.soft(found).toEqual([])
  // The page clips what is too wide, so its scroll width alone would hide a cut-off.
  const cutOff = await page.evaluate<string[]>(
    `[...document.querySelectorAll('h1, form, dl, [role=region], [role=tablist]')]
      .filter((element) => element.getBoundingClientRect().right > innerWidth + 1)
      .map((element) => element.tagName + ' ' + (element.getAttribute('aria-label') ?? ''))`,
  )
  expect.soft(cutOff, `${name} fits the screen`).toEqual([])
}

test('no page has serious accessibility violations or scrolls sideways', async ({ page }) => {
  test.setTimeout(90_000)
  for (const path of ['sign-in', 'register']) {
    await page.goto(`/${path}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(page, path)
  }
  await page.getByRole('button', { name: 'Create account' }).click()
  await expect(page.getByLabel('Company name')).toBeFocused()
  await check(page, 'register-errors')

  await signIn(page, owner)
  const routes = {
    search: `/?origin_city=${encodeURIComponent(city)}`,
    'search-empty': '/?origin_city=Nowhere',
    'new-listing': '/listings/new?kind=CAPACITY',
    'own-listing': `/listings/${listing}`,
    'edit-listing': `/listings/${listing}/edit`,
    'my-listings': '/my/listings',
    'my-offers-empty': '/my/offers',
    bookings: '/bookings',
    booking: `/bookings/${booking}`,
    'booking-missing': '/bookings/unknown',
    'not-found': '/nowhere',
  }
  for (const [name, path] of Object.entries(routes)) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(page, name)
  }
  await page.goto(`/listings/${listing}`)
  await page.getByRole('button', { name: /Accept offer/ }).click()
  await check(page, 'accept-dialog')
})

test('the pages of a bidder have no serious accessibility violations', async ({ page }) => {
  await signIn(page, bidder)
  const routes = {
    'offer-form': `/listings/${biddable}`,
    'pending-offer': `/listings/${listing}`,
    'my-offers': '/my/offers',
  }
  for (const [name, path] of Object.entries(routes)) {
    await page.goto(path)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(page, name)
  }
})

/** Presses Tab until the control has focus, as a keyboard user would. */
async function tabTo(page: Page, target: Locator) {
  for (let presses = 0; presses < 60; presses++) {
    if (await target.and(page.locator(':focus')).count()) return
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached ${target.toString()}`)
}

async function typeInto(page: Page, label: string, text: string) {
  await tabTo(page, page.getByLabel(label, { exact: true }))
  await page.keyboard.type(text)
}

// The browser takes the order of day and month from the machine, so this date reads the same in both.
const newYearKeys = `0101${new Date().getUTCFullYear() + 1}`

test.describe('with the keyboard only', () => {
  test.skip(({ isMobile }) => isMobile, 'phones have no Tab key')

  test('search can be filtered, sorted and followed', async ({ page }) => {
    await signIn(page, bidder)
    await page.goto('/')
    await typeInto(page, 'From country', 'Poland')
    await typeInto(page, 'From city', city)
    await page.keyboard.press('Enter')
    const result = page.getByRole('link', { name: new RegExp(city) }).first()
    await expect(result).toBeVisible()
    await expect(page).toHaveURL(/origin_country=PL/)
    await tabTo(page, page.getByLabel('Sort by'))
    await page.keyboard.type('Newest')
    await expect(page).toHaveURL(/sort=created_at/)
    await tabTo(page, result)
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('listing-status')).toHaveText('Open')
  })

  test('a listing can be posted', async ({ page }) => {
    await signIn(page, owner)
    await page.goto('/listings/new?kind=CARGO')
    await typeInto(page, 'Origin city', city)
    await typeInto(page, 'Origin country', 'Poland')
    await typeInto(page, 'Destination city', 'Riga')
    await typeInto(page, 'Destination country', 'Latvia')
    await typeInto(page, 'Pickup from', newYearKeys)
    await typeInto(page, 'Pickup to', newYearKeys)
    await typeInto(page, 'Weight (kg)', '900')
    await tabTo(page, page.getByRole('button', { name: 'Post listing' }))
    await page.keyboard.press('Enter')
    await expect(page.getByTestId('listing-status')).toHaveText('Open')
  })

  test('an offer can be declined, and focus stays with the offers', async ({ page }) => {
    await signIn(page, owner)
    await page.goto(`/listings/${listing}`)
    const decline = page.getByRole('button', { name: /Decline offer/ })
    await expect(decline).toBeVisible()
    await tabTo(page, decline)
    await page.keyboard.press('Enter')
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
    await expect(decline).toBeFocused()

    await page.keyboard.press('Enter')
    await tabTo(page, dialog.getByRole('button', { name: 'Decline offer' }))
    await page.keyboard.press('Enter')
    await expect(page.getByRole('cell', { name: 'Declined' })).toBeVisible()
    expect(await page.evaluate<boolean>('document.activeElement !== document.body')).toBe(true)
  })
})
