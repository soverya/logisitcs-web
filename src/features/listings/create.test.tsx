import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import {
  apiError,
  buildListing,
  buildSession,
  daysAhead,
  own,
  signInHandlers,
} from '../../test/fixtures.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

const text = (name: string) => screen.getByRole('textbox', { name })
const choose = (name: string, option: string) =>
  userEvent.selectOptions(screen.getByRole('combobox', { name }), option)
const submit = () => userEvent.click(screen.getByRole('button', { name: 'Post listing' }))

async function fillRequired({ from = daysAhead(1), to = daysAhead(3) } = {}) {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Origin city' }), 'Warsaw')
  await choose('Origin country', 'Poland')
  await userEvent.type(text('Destination city'), 'Riga')
  await choose('Destination country', 'Latvia')
  await userEvent.type(text('Weight (kg)'), '18000')
  await userEvent.type(screen.getByLabelText('Pickup from'), from)
  await userEvent.type(screen.getByLabelText('Pickup to'), to)
}

function serveCreate(answer?: () => Response) {
  const bodies: unknown[] = []
  const created = buildListing({ id: 'new-1', company: own, price_minor: null })
  server.use(
    http.post('/api/v1/listings', async ({ request }) => {
      bodies.push(await request.json())
      return answer?.() ?? HttpResponse.json(created, { status: 201 })
    }),
    http.get('/api/v1/listings/new-1', () => HttpResponse.json(created)),
    http.get('/api/v1/listings/new-1/offers', () => HttpResponse.json({ items: [] })),
  )
  return bodies
}

test('posts the listing without its empty optional fields and opens it', async () => {
  const bodies = serveCreate()
  const { location } = renderApp('/listings/new?kind=CAPACITY')
  await fillRequired()
  await submit()

  await waitFor(() => expect(location()).toBe('/listings/new-1'))
  expect(await screen.findByText('Open')).toBeInTheDocument()
  expect(screen.getByText('No asking price')).toBeInTheDocument()
  expect(bodies).toEqual([
    {
      kind: 'CAPACITY',
      load_type: 'FTL',
      origin: { city: 'Warsaw', country: 'PL' },
      destination: { city: 'Riga', country: 'LV' },
      weight_kg: 18000,
      pickup_from: daysAhead(1),
      pickup_to: daysAhead(3),
    },
  ])
  expect(localStorage).toHaveLength(0)
})

test('sends exact cents and decimal strings', async () => {
  const bodies = serveCreate()
  renderApp('/listings/new?kind=CARGO')
  await fillRequired()
  await userEvent.type(text('Volume (m³)'), '80,5')
  await userEvent.type(text('Pallets'), '33')
  await userEvent.type(text('Loading metres'), '13.60')
  await userEvent.type(text('Asking price (€)'), '1250.5')
  await submit()
  await waitFor(() => expect(bodies).toHaveLength(1))
  expect(bodies[0]).toMatchObject({
    volume_m3: '80.5',
    pallets: 33,
    loading_meters: '13.60',
    price_minor: 125050,
  })
})

test('the same origin and destination is refused, ignoring case', async () => {
  const bodies = serveCreate()
  renderApp('/listings/new')
  await fillRequired()
  await userEvent.clear(text('Destination city'))
  await userEvent.type(text('Destination city'), 'WARSAW ')
  await choose('Destination country', 'Poland')
  await submit()
  expect(text('Destination city')).toHaveAccessibleDescription(/must differ from the origin/)
  expect(text('Destination city')).toHaveFocus()
  expect(bodies).toEqual([])
})

test('a pickup window in the past is refused', async () => {
  const bodies = serveCreate()
  renderApp('/listings/new')
  await fillRequired({ from: daysAhead(-3), to: daysAhead(-1) })
  await submit()
  expect(screen.getByLabelText('Pickup to')).toHaveAccessibleDescription(/must not end in the past/)
  expect(bodies).toEqual([])
})

test('every field explains its own rule at once', async () => {
  const bodies = serveCreate()
  renderApp('/listings/new')
  await screen.findByRole('textbox', { name: 'Origin city' })
  await userEvent.type(text('Weight (kg)'), '1000001')
  await userEvent.type(text('Volume (m³)'), '1.234')
  await userEvent.type(text('Pallets'), '0')
  await userEvent.type(text('Loading metres'), '1000')
  await userEvent.type(text('Asking price (€)'), '0')
  await userEvent.type(screen.getByLabelText('Pickup from'), daysAhead(3))
  await userEvent.type(screen.getByLabelText('Pickup to'), daysAhead(1))
  await submit()
  expect(text('Origin city')).toHaveAccessibleDescription(/Enter a city/)
  expect(screen.getByRole('combobox', { name: 'Origin country' })).toBeInvalid()
  expect(text('Weight (kg)')).toHaveAccessibleDescription(/1 to 1,000,000/)
  expect(text('Volume (m³)')).toHaveAccessibleDescription(/two decimal places/)
  expect(text('Pallets')).toHaveAccessibleDescription(/1 to 10,000/)
  expect(text('Loading metres')).toHaveAccessibleDescription(/999.99/)
  expect(text('Asking price (€)')).toHaveAccessibleDescription(/above 0/)
  expect(screen.getByLabelText('Pickup to')).toHaveAccessibleDescription(/not be before/)
  expect(bodies).toEqual([])
})

test('a server error lands beside its field, and an unknown field in the summary', async () => {
  serveCreate(() =>
    apiError(422, 'validation_error', [
      { field: 'currency', message: 'Only EUR' },
      { field: 'origin.country', message: 'Not a country' },
    ]),
  )
  renderApp('/listings/new')
  await fillRequired()
  await submit()
  const country = screen.getByRole('combobox', { name: 'Origin country' })
  await waitFor(() => expect(country).toHaveAccessibleDescription('Not a country'))
  expect(country).toHaveFocus()
  expect(screen.getByRole('alert')).toHaveTextContent('Only EUR')
})

test('changing the kind keeps the input, and the post buttons change it too', async () => {
  const { location } = renderApp('/listings/new?kind=CARGO')
  await userEvent.type(await screen.findByRole('textbox', { name: 'Origin city' }), 'Warsaw')
  await choose('Kind', 'Capacity')
  expect(screen.getByRole('heading', { name: 'Post capacity' })).toBeInTheDocument()
  expect(location()).toBe('/listings/new?kind=CAPACITY')
  await userEvent.click(screen.getByRole('link', { name: 'Post cargo' }))
  expect(screen.getByRole('combobox', { name: 'Kind' })).toHaveDisplayValue('Cargo')
  expect(text('Origin city')).toHaveValue('Warsaw')
})

test('input survives the session expiring and is restored after signing in', async () => {
  const post = vi.fn(() => apiError(401, 'token_expired'))
  server.use(http.post('/api/v1/listings', post), ...signInHandlers())
  const { location } = renderApp('/listings/new?kind=CAPACITY', { session: buildSession() })
  await fillRequired()
  await submit()

  expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument()
  await userEvent.type(text('Email'), 'ops@example.com')
  await userEvent.type(screen.getByLabelText('Password'), 'long-enough-password')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))

  expect(await screen.findByText(/restored what you entered/)).toBeInTheDocument()
  expect(location()).toBe('/listings/new?kind=CAPACITY')
  expect(text('Origin city')).toHaveValue('Warsaw')
  expect(screen.getByRole('combobox', { name: 'Origin country' })).toHaveDisplayValue('Poland')
  expect(post).toHaveBeenCalledOnce()
})

test('signing out deletes the draft', async () => {
  const { signOut, navigate, session } = renderApp('/listings/new')
  await userEvent.type(await screen.findByRole('textbox', { name: 'Origin city' }), 'Warsaw')
  expect(localStorage).toHaveLength(1)
  act(() => signOut())
  expect(localStorage).toHaveLength(0)

  act(() => session.start(buildSession()))
  await act(() => navigate('/listings/new'))
  expect(await screen.findByRole('textbox', { name: 'Origin city' })).toHaveValue('')
})
