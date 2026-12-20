import { screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { expect, test } from 'vitest'
import type { Listing } from '../../api/types.ts'
import { apiError, buildListing, daysAhead, own } from '../../test/fixtures.ts'
import { serveMarket } from '../../test/market.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

const price = () => screen.findByRole('textbox', { name: 'Asking price (€)' })
const save = () => userEvent.click(screen.getByRole('button', { name: 'Save changes' }))

function open(overrides: Partial<Listing> = {}) {
  const market = serveMarket({ listings: [buildListing({ company: own, ...overrides })] })
  return { market, ...renderApp('/listings/listing-1/edit') }
}

test('changing the price sends only the price and shows it', async () => {
  const { market, location } = open()
  expect(await price()).toHaveValue('1250.00')
  await userEvent.clear(await price())
  await userEvent.type(await price(), '1300')
  await save()
  await waitFor(() => expect(location()).toBe('/listings/listing-1'))
  expect(await screen.findByText('€1,300.00')).toBeInTheDocument()
  expect(market.writes).toEqual([{ path: '/listings/listing-1', body: { price_minor: 130000 } }])
  expect(localStorage).toHaveLength(0)
})

test('clearing optional fields sends null for them', async () => {
  const { market } = open()
  await userEvent.clear(await price())
  await userEvent.clear(screen.getByRole('textbox', { name: 'Pallets' }))
  await save()
  expect(await screen.findByText('No asking price')).toBeInTheDocument()
  expect(market.writes[0]?.body).toEqual({ price_minor: null, pallets: null })
})

test('changing one part of a place sends the whole place', async () => {
  const { market } = open()
  await price()
  await userEvent.type(screen.getByRole('textbox', { name: 'Origin city' }), '-Praga')
  await save()
  await waitFor(() => expect(market.writes).toHaveLength(1))
  expect(market.writes[0]?.body).toEqual({ origin: { city: 'Warsaw-Praga', country: 'PL' } })
})

test('saving without changes sends nothing and goes back', async () => {
  const { market, location } = open()
  await price()
  await save()
  await waitFor(() => expect(location()).toBe('/listings/listing-1'))
  expect(market.writes).toEqual([])
})

test('an old pickup window only matters once it is changed', async () => {
  const { market } = open({ pickup_from: daysAhead(-5), pickup_to: daysAhead(-2) })
  await userEvent.type(await price(), '9')
  // 1250.009 has too many decimals, so put a valid price in.
  await userEvent.clear(await price())
  await userEvent.type(await price(), '1300')
  await userEvent.clear(screen.getByLabelText('Pickup to'))
  await userEvent.type(screen.getByLabelText('Pickup to'), daysAhead(-1))
  await save()
  expect(screen.getByLabelText('Pickup to')).toHaveAccessibleDescription(/must not end in the past/)
  expect(market.writes).toEqual([])

  await userEvent.clear(screen.getByLabelText('Pickup to'))
  await userEvent.type(screen.getByLabelText('Pickup to'), daysAhead(-2))
  await save()
  await waitFor(() => expect(market.writes).toHaveLength(1))
  expect(market.writes[0]?.body).toEqual({ price_minor: 130000 })
})

test('a listing booked while editing keeps the input but cannot be saved', async () => {
  const { market } = open()
  server.use(
    http.patch('/api/v1/listings/:id', () => {
      market.listings[0]!.status = 'BOOKED'
      return apiError(409, 'listing_not_open')
    }),
  )
  await userEvent.clear(await price())
  await userEvent.type(await price(), '1300')
  await save()
  expect(await screen.findByText(/can no longer be edited/)).toBeInTheDocument()
  expect(screen.getByText('Booked')).toBeInTheDocument()
  expect(await price()).toHaveValue('1300')
  expect(screen.queryByRole('button', { name: 'Save changes' })).not.toBeInTheDocument()
})

test.each([
  ['a booked listing', { status: 'BOOKED' as const }],
  ['a listing of another company', { company: buildListing().company }],
])('%s has no edit form', async (_name, overrides) => {
  open(overrides)
  expect(await screen.findByText(/cannot be edited/)).toBeInTheDocument()
  expect(screen.queryByRole('textbox')).not.toBeInTheDocument()
})
