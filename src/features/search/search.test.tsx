import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import type { Listing } from '../../api/types.ts'
import { apiError, buildListing, own } from '../../test/fixtures.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

type Page = { items: Listing[]; next_cursor: string | null }

/** Serves search and records the query string of every request. */
function serveSearch(answer: (query: URLSearchParams) => Page | Response) {
  const requests: string[] = []
  server.use(
    http.get('/api/v1/listings', ({ request }) => {
      const query = new URL(request.url).searchParams
      requests.push(query.toString())
      const result = answer(query)
      return result instanceof Response ? result : HttpResponse.json(result)
    }),
  )
  return requests
}

const page = (items: Listing[], next_cursor: string | null = null): Page => ({ items, next_cursor })
const listingTo = (city: string) =>
  buildListing({ id: `to-${city}`, destination: { city, country: 'LV' } })
const rows = async () => (await screen.findAllByRole('row')).slice(1)
const apply = () => userEvent.click(screen.getByRole('button', { name: 'Apply filters' }))

test('shows each listing with its route, load, window and price, linked to its page', async () => {
  const requests = serveSearch(() =>
    page([
      buildListing({ pickup_from: '2026-12-22', pickup_to: '2026-12-24' }),
      buildListing({
        id: 'mine',
        company: own,
        kind: 'CAPACITY',
        load_type: 'LTL',
        price_minor: null,
        pallets: null,
        loading_meters: null,
      }),
    ]),
  )
  renderApp('/')
  const [first, second] = await rows()

  expect(first).toHaveTextContent(/Warsaw, Poland.*Riga, Latvia/)
  expect(first).toHaveTextContent('Cargo, full load')
  expect(first).toHaveTextContent(/22\s*–\s*24 Dec 2026/)
  expect(first).toHaveTextContent('18,000 kg, 33 pallets, 13.6 m')
  expect(first).toHaveTextContent('€1,250.00')
  expect(first).not.toHaveTextContent('Your listing')
  expect(within(first!).getByRole('link')).toHaveAttribute('href', '/listings/listing-1')

  expect(second).toHaveTextContent('Capacity, part load')
  expect(second).toHaveTextContent('No asking price')
  expect(second).toHaveTextContent('Your listing')
  expect(requests).toEqual(['sort=pickup_from&direction=asc&limit=50'])
})

test('filters go into the URL and the request, and empty ones are left out', async () => {
  const requests = serveSearch(() => page([buildListing()]))
  const { location } = renderApp('/')
  await rows()
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'From country' }), 'Poland')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'To country' }), 'Latvia')
  await userEvent.type(screen.getByRole('textbox', { name: 'Maximum price (€)' }), '1250.5')
  await apply()

  await vi.waitFor(() => expect(requests).toHaveLength(2))
  expect(requests[1]).toBe(
    'origin_country=PL&destination_country=LV&max_price_minor=125050&sort=pickup_from&direction=asc&limit=50',
  )
  expect(location()).toBe('/?origin_country=PL&destination_country=LV&max_price=1250.5')
  expect(screen.getByText(/Listings without an asking price are left out/)).toBeInTheDocument()
})

test('a filtered link reproduces the same search', async () => {
  const requests = serveSearch(() => page([buildListing()]))
  renderApp('/?origin_city=Warsaw&kind=CARGO&min_weight_kg=500&sort=price_minor&direction=desc')
  await rows()
  expect(requests).toEqual([
    'origin_city=Warsaw&kind=CARGO&min_weight_kg=500&sort=price_minor&direction=desc&limit=50',
  ])
  expect(screen.getByRole('textbox', { name: 'From city' })).toHaveValue('Warsaw')
  expect(screen.getByRole('textbox', { name: 'From city' })).toHaveAccessibleDescription(
    'Exact city name',
  )
  expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveDisplayValue('Cargo')
  expect(screen.getByRole('combobox', { name: 'Sort by' })).toHaveDisplayValue(
    'Price, highest first',
  )
})

test('nonsense in the URL falls back to defaults', async () => {
  const requests = serveSearch(() => page([buildListing()]))
  renderApp('/?kind=BOAT&max_price=abc&sort=colour&direction=up&min_weight_kg=9&max_weight_kg=3')
  await rows()
  expect(requests).toEqual(['sort=pickup_from&direction=asc&limit=50'])
})

test('reversed ranges are explained and nothing is requested', async () => {
  const requests = serveSearch(() => page([buildListing()]))
  renderApp('/')
  await rows()
  await userEvent.type(screen.getByRole('textbox', { name: 'Minimum weight (kg)' }), '900')
  await userEvent.type(screen.getByRole('textbox', { name: 'Maximum weight (kg)' }), '100')
  await userEvent.type(screen.getByLabelText('Pickup from'), '2026-12-24')
  await userEvent.type(screen.getByLabelText('Pickup to'), '2026-12-22')
  await apply()
  expect(screen.getByRole('textbox', { name: 'Maximum weight (kg)' })).toBeInvalid()
  expect(screen.getByLabelText('Pickup to')).toBeInvalid()
  expect(requests).toHaveLength(1)
})

test('clearing the filters empties the URL and the form, and keeps the sort', async () => {
  const requests = serveSearch(() => page([buildListing()]))
  const { location } = renderApp('/?origin_city=Warsaw&sort=created_at&direction=desc')
  await rows()
  await userEvent.click(screen.getByRole('button', { name: 'Clear filters' }))
  await vi.waitFor(() => expect(requests.at(-1)).toBe('sort=created_at&direction=desc&limit=50'))
  expect(location()).toBe('/?sort=created_at&direction=desc')
  expect(screen.getByRole('textbox', { name: 'From city' })).toHaveValue('')
})

test('paging appends with the same query, says when it ends, and a new sort starts over', async () => {
  const pages: Record<string, Page> = {
    '': page([listingTo('Riga')], 'c1'),
    c1: page([listingTo('Jelgava')], 'c2'),
    c2: page([listingTo('Ventspils')]),
  }
  const requests = serveSearch((query) => pages[query.get('cursor') ?? '']!)
  renderApp('/?kind=CARGO')
  expect(await rows()).toHaveLength(1)

  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  await screen.findByText(/Jelgava/)
  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  await screen.findByText(/Ventspils/)

  expect(await rows()).toHaveLength(3)
  expect(requests[2]).toBe('kind=CARGO&sort=pickup_from&direction=asc&limit=50&cursor=c2')
  expect(screen.queryByRole('button', { name: 'Show more' })).not.toBeInTheDocument()
  expect(screen.getByText('Every matching listing is shown.')).toBeInTheDocument()

  await userEvent.selectOptions(
    screen.getByRole('combobox', { name: 'Sort by' }),
    'Price, lowest first',
  )
  await vi.waitFor(() =>
    expect(requests.at(-1)).toBe('kind=CARGO&sort=price_minor&direction=asc&limit=50'),
  )
  await vi.waitFor(async () => expect(await rows()).toHaveLength(1))
})

test('unpriced listings stay where the API put them', async () => {
  serveSearch(() =>
    page([
      buildListing({ id: 'a', price_minor: 500 }),
      buildListing({ id: 'b', price_minor: null }),
    ]),
  )
  renderApp('/?sort=price_minor&direction=desc')
  const [first, second] = await rows()
  expect(first).toHaveTextContent('€5.00')
  expect(second).toHaveTextContent('No asking price')
})

test('a stale cursor reloads from the first page', async () => {
  let firstPage = page([listingTo('Riga')], 'stale')
  const requests = serveSearch((query) =>
    query.has('cursor')
      ? apiError(422, 'validation_error', [{ field: 'cursor', message: 'Invalid cursor' }])
      : firstPage,
  )
  renderApp('/')
  await rows()
  firstPage = page([listingTo('Jelgava')])
  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  expect(await screen.findByText(/Jelgava/)).toBeInTheDocument()
  expect(screen.queryByText(/Riga/)).not.toBeInTheDocument()
  expect(requests.at(-1)).not.toContain('cursor')
})

test('when more results fail to load, the rows stay and it can be tried again', async () => {
  let broken = true
  serveSearch((query) => {
    if (!query.has('cursor')) return page([listingTo('Riga')], 'c1')
    return broken ? apiError(500, 'internal_error') : page([listingTo('Jelgava')])
  })
  renderApp('/')
  await rows()
  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not load more')
  expect(screen.getByText(/Riga/)).toBeInTheDocument()
  broken = false
  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  expect(await screen.findByText(/Jelgava/)).toBeInTheDocument()
})

test('an empty result with a city filter explains exact names and can drop the city', async () => {
  const requests = serveSearch((query) => page(query.has('origin_city') ? [] : [buildListing()]))
  const { location } = renderApp('/?origin_city=Wars&kind=CARGO')
  expect(await screen.findByText(/City names must match exactly/)).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Clear city filter' }))
  expect(await rows()).toHaveLength(1)
  expect(location()).toBe('/?kind=CARGO')
  expect(requests.at(-1)).not.toContain('origin_city')
})

test('an empty result without filters offers to post a listing', async () => {
  serveSearch(() => page([]))
  renderApp('/')
  expect(await screen.findByText('No open listings yet')).toBeInTheDocument()
  expect(screen.queryByText(/City names must match exactly/)).not.toBeInTheDocument()
})
