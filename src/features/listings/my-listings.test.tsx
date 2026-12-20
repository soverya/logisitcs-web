import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import { buildListing, own } from '../../test/fixtures.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

function serveMine() {
  const requests: string[] = []
  const listing = (id: string, city: string) =>
    buildListing({ id, company: own, destination: { city, country: 'LV' } })
  server.use(
    http.get('/api/v1/listings/mine', ({ request }) => {
      const query = new URL(request.url).searchParams
      requests.push(query.toString())
      const key = `${query.get('status')}:${query.get('cursor') ?? ''}`
      const pages: Record<string, unknown> = {
        'OPEN:': { items: [listing('1', 'Riga')], next_cursor: 'c1' },
        'OPEN:c1': { items: [listing('2', 'Jelgava')], next_cursor: null },
        'BOOKED:': { items: [listing('3', 'Ventspils')], next_cursor: null },
      }
      return HttpResponse.json(pages[key] ?? { items: [], next_cursor: null })
    }),
  )
  return requests
}

test('starts with Open, pages, and keeps the chosen status in the URL', async () => {
  const requests = serveMine()
  const { location } = renderApp('/my/listings')
  expect(await screen.findByRole('link', { name: /Riga/ })).toHaveAttribute('href', '/listings/1')
  expect(screen.getByRole('tab', { name: 'Open', selected: true })).toBeInTheDocument()

  await userEvent.click(screen.getByRole('button', { name: 'Show more' }))
  expect(await screen.findByText(/Jelgava/)).toBeInTheDocument()

  await userEvent.click(screen.getByRole('tab', { name: 'Booked' }))
  expect(await screen.findByText(/Ventspils/)).toBeInTheDocument()
  expect(screen.queryByText(/Riga/)).not.toBeInTheDocument()
  expect(location()).toBe('/my/listings?status=BOOKED')
  expect(requests).toEqual([
    'status=OPEN&limit=50',
    'status=OPEN&limit=50&cursor=c1',
    'status=BOOKED&limit=50',
  ])
})

test('a status without listings says what belongs there', async () => {
  serveMine()
  renderApp('/my/listings?status=CANCELLED')
  expect(await screen.findByText('No cancelled listings')).toBeInTheDocument()
})

test('no open listings offers to post one', async () => {
  const answer = vi.fn(() => HttpResponse.json({ items: [], next_cursor: null }))
  server.use(http.get('/api/v1/listings/mine', answer))
  renderApp('/my/listings?status=nonsense')
  expect(await screen.findByText(/Listings your company posts appear here/)).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Post a listing' })).toBeInTheDocument()
})
