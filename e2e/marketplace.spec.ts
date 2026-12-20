import { randomUUID } from 'node:crypto'
import { expect, test, type Page } from '@playwright/test'
import { daysAhead, inventCompany, registerCompany } from './companies.ts'

const confirm = async (page: Page, action: string | RegExp, label: string) => {
  await page.getByRole('button', { name: action }).click()
  await page.getByRole('dialog').getByRole('button', { name: label }).click()
}

test('a cargo is posted, bid on, booked and completed', async ({ browser }) => {
  const owner = inventCompany('Baltic Haul', 'LT')
  const bidder = inventCompany('Nordic Freight', 'SE')
  const ownerPage = await (await browser.newContext()).newPage()
  const bidderPage = await (await browser.newContext()).newPage()
  const city = `Testville ${randomUUID().slice(0, 8)}`

  // A posts cargo.
  await registerCompany(ownerPage, owner)
  await ownerPage.getByRole('link', { name: 'Post cargo' }).click()
  await ownerPage.getByLabel('Origin city').fill(city)
  await ownerPage.getByLabel('Origin country').selectOption('PL')
  await ownerPage.getByLabel('Destination city').fill('Riga')
  await ownerPage.getByLabel('Destination country').selectOption('LV')
  await ownerPage.getByLabel('Pickup from').fill(daysAhead(2))
  await ownerPage.getByLabel('Pickup to').fill(daysAhead(4))
  await ownerPage.getByLabel('Weight (kg)').fill('18000')
  await ownerPage.getByLabel('Loading metres').fill('13.6')
  await ownerPage.getByLabel('Asking price (€)').fill('1250')
  await ownerPage.getByRole('button', { name: 'Post listing' }).click()
  const listingStatus = ownerPage.getByTestId('listing-status')
  await expect(listingStatus).toHaveText('Open')
  await expect(ownerPage.getByText('€1,250.00')).toBeVisible()
  await expect(ownerPage.getByText(/Offers appear here as companies bid/)).toBeVisible()
  const listingPath = new URL(ownerPage.url()).pathname

  // B finds it and makes a counter-offer.
  await registerCompany(bidderPage, bidder)
  await bidderPage.getByLabel('From city').fill(city)
  await bidderPage.getByRole('button', { name: 'Apply filters' }).click()
  await bidderPage.getByRole('link', { name: new RegExp(city) }).click()
  await expect(bidderPage.getByTestId('listing-status')).toHaveText('Open')
  await expect(bidderPage.getByText(owner.name)).toBeVisible()
  await bidderPage.getByLabel('Your price (€)').fill('1180')
  await bidderPage.getByRole('button', { name: 'Send offer' }).click()
  await expect(bidderPage.getByRole('heading', { name: 'Your offer: €1,180.00' })).toBeVisible()
  await expect(bidderPage.getByText('Pending', { exact: true })).toBeVisible()

  // A sees and accepts it.
  await ownerPage.reload()
  const offer = ownerPage.getByRole('row', { name: new RegExp(bidder.name) })
  await expect(offer).toContainText('€70.00 below the asking price')
  await expect(offer).toContainText('Pending')
  await confirm(ownerPage, /Accept offer/, 'Accept offer')
  await expect(listingStatus).toHaveText('Booked')
  await expect(offer).toContainText('Accepted')

  // B's offer is accepted and leads to the booking.
  await bidderPage.goto('/my/offers?status=ACCEPTED')
  await expect(bidderPage.getByRole('cell', { name: 'Accepted' })).toBeVisible()
  await bidderPage.getByRole('link', { name: 'View booking' }).click()
  await expect(bidderPage.getByTestId('booking-status')).toHaveText('Active')
  await expect(bidderPage.getByRole('button', { name: 'Cancel booking' })).toBeVisible()
  await expect(bidderPage.getByRole('button', { name: 'Complete booking' })).toBeHidden()

  // A completes the booking, and both sides see it.
  await ownerPage.getByRole('link', { name: 'View booking' }).first().click()
  await expect(ownerPage.getByTestId('booking-status')).toHaveText('Active')
  await confirm(ownerPage, 'Complete booking', 'Complete booking')
  await expect(ownerPage.getByTestId('booking-status')).toHaveText('Completed')
  await ownerPage.goto(listingPath)
  await expect(listingStatus).toHaveText('Completed')
  await bidderPage.reload()
  await expect(bidderPage.getByTestId('booking-status')).toHaveText('Completed')
  await ownerPage.goto('/my/listings?status=COMPLETED')
  await expect(ownerPage.getByRole('link', { name: new RegExp(city) })).toBeVisible()
})
