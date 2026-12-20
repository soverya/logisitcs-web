import { act, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, expect, test } from 'vitest'
import { buildBooking, buildListing, buildSession } from './test/fixtures.ts'
import { serveMarket } from './test/market.ts'
import { renderApp } from './test/render-app.tsx'

beforeEach(() => void serveMarket({}))

const open = (path: string, { signedIn = true } = {}) =>
  renderApp(path, { session: signedIn ? buildSession() : null })

test('a deep link while signed out leads to sign-in and back to the same page', async () => {
  const { session: store, location } = open('/my/offers?status=ACCEPTED', { signedIn: false })
  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  expect(location()).toBe('/sign-in?next=%2Fmy%2Foffers%3Fstatus%3DACCEPTED')

  act(() => store.start(buildSession()))
  expect(await screen.findByRole('heading', { name: 'My offers' })).toBeInTheDocument()
  expect(location()).toBe('/my/offers?status=ACCEPTED')
})

test('a signed-in user opening sign-in goes to the home page', async () => {
  const { location } = open('/sign-in')
  expect(await screen.findByRole('heading', { name: 'Find listings' })).toBeInTheDocument()
  expect(location()).toBe('/')
})

test.each(['https://evil.example/', '//evil.example', '/\\evil.example', 'javascript:alert(1)'])(
  'next=%s cannot lead off the site',
  async (next) => {
    const { location } = open(`/sign-in?next=${encodeURIComponent(next)}`)
    await screen.findByRole('heading', { name: 'Find listings' })
    expect(location()).toBe('/')
  },
)

test('a session that ends says so on sign-in and remembers the page', async () => {
  const { session: store, location } = open('/bookings')
  act(() => store.reject('token-1'))
  expect(await screen.findByText(/Your session has ended/)).toBeInTheDocument()
  expect(location()).toBe('/sign-in?next=%2Fbookings')
})

test('the current page is marked in the navigation', async () => {
  open('/my/offers')
  expect(await screen.findByRole('link', { name: 'My offers' })).toHaveAttribute(
    'aria-current',
    'page',
  )
  expect(screen.getByRole('link', { name: 'Find listings' })).not.toHaveAttribute('aria-current')
})

test('the post actions open the form with the kind preset', async () => {
  const { location } = open('/')
  expect(await screen.findByRole('link', { name: 'Post cargo' })).toHaveAttribute(
    'href',
    '/listings/new?kind=CARGO',
  )
  await userEvent.click(screen.getByRole('link', { name: 'Post capacity' }))
  expect(location()).toBe('/listings/new?kind=CAPACITY')
})

test('the menu button opens the navigation, and Escape closes it and takes focus back', async () => {
  open('/')
  const toggle = await screen.findByRole('button', { name: 'Menu' })
  expect(toggle).toHaveAttribute('aria-expanded', 'false')

  await userEvent.click(toggle)
  expect(toggle).toHaveAttribute('aria-expanded', 'true')
  await userEvent.tab()
  expect(toggle).not.toHaveFocus()

  await userEvent.keyboard('{Escape}')
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
  expect(toggle).toHaveFocus()
})

test('choosing a destination closes the menu', async () => {
  open('/')
  const toggle = await screen.findByRole('button', { name: 'Menu' })
  await userEvent.click(toggle)
  await userEvent.click(screen.getByRole('link', { name: 'Bookings' }))
  expect(toggle).toHaveAttribute('aria-expanded', 'false')
})

test('the account menu shows who is signed in, and signing out clears company data', async () => {
  serveMarket({ listings: [buildListing()], bookings: [buildBooking()] })
  const { location, queryClient } = open('/bookings')
  await waitFor(() => expect(queryClient.getQueryData(['bookings'])).toBeDefined())

  await userEvent.click(await screen.findByRole('button', { name: 'Baltic Haul' }))
  expect(screen.getByText('ops@example.com')).toBeInTheDocument()
  await userEvent.click(screen.getByRole('button', { name: 'Sign out' }))

  expect(await screen.findByRole('heading', { name: 'Sign in' })).toBeInTheDocument()
  expect(location()).toBe('/sign-in')
  expect(screen.queryByText(/Your session has ended/)).not.toBeInTheDocument()
  expect(queryClient.getQueryData(['bookings'])).toBeUndefined()
})

test('an unknown address says so and links back to search', async () => {
  open('/nowhere')
  expect(await screen.findByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
  expect(screen.getByRole('link', { name: 'Go to Find listings' })).toHaveAttribute('href', '/')
})
