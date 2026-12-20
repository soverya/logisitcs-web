import { screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http, HttpResponse } from 'msw'
import { expect, test, vi } from 'vitest'
import { apiError, me, signInHandlers } from '../../test/fixtures.ts'
import { renderApp } from '../../test/render-app.tsx'
import { server } from '../../test/server.ts'

const signedOut = { session: null }
const email = () => screen.getByRole('textbox', { name: 'Email' })
const password = () => screen.getByLabelText('Password')

async function signIn() {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Email' }), 'ops@example.com')
  await userEvent.type(password(), 'long-enough-password')
  await userEvent.click(screen.getByRole('button', { name: 'Sign in' }))
}

test('signing in stores the token and returns to the page the user came from', async () => {
  server.use(...signInHandlers('token-new'))
  const { session, location } = renderApp('/listings/new?kind=CAPACITY', signedOut)
  await signIn()

  expect(await screen.findByRole('heading', { name: 'Post capacity' })).toBeInTheDocument()
  expect(location()).toBe('/listings/new?kind=CAPACITY')
  expect(session.getSnapshot().session).toMatchObject({
    token: 'token-new',
    identity: { companyId: me.company.id, companyName: 'Baltic Haul', email: 'ops@example.com' },
  })
  expect(sessionStorage.getItem('session')).toContain('token-new')
  expect(screen.getByRole('button', { name: 'Baltic Haul' })).toBeInTheDocument()
})

test('wrong credentials do not say which one is wrong, and keep the email', async () => {
  server.use(http.post('/api/v1/auth/token', () => apiError(401, 'invalid_credentials')))
  renderApp('/sign-in', signedOut)
  await signIn()
  expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is incorrect.')
  expect(email()).toHaveValue('ops@example.com')
})

test('a connection failure while loading the company does not sign the user in', async () => {
  server.use(
    http.get('/api/v1/me', () => HttpResponse.error()),
    ...signInHandlers(),
  )
  const { session } = renderApp('/sign-in', signedOut)
  await signIn()
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach')
  expect(session.getSnapshot().session).toBeNull()
})

async function fillRegistration(chosenPassword = 'long-enough-password') {
  await userEvent.type(await screen.findByRole('textbox', { name: 'Company name' }), 'Baltic Haul')
  await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Company country' }), 'Latvia')
  await userEvent.type(email(), 'ops@example.com')
  await userEvent.type(password(), chosenPassword)
  await userEvent.click(screen.getByRole('button', { name: 'Create account' }))
}

test('registering sends the country code, then signs in and opens the home page', async () => {
  let sent: unknown
  server.use(
    ...signInHandlers(),
    http.post('/api/v1/auth/register', async ({ request }) => {
      sent = await request.json()
      return HttpResponse.json(me, { status: 201 })
    }),
    http.get('/api/v1/listings', () => HttpResponse.json({ items: [], next_cursor: null })),
  )
  const { location } = renderApp('/register', signedOut)
  await fillRegistration()
  expect(await screen.findByRole('heading', { name: 'Find listings' })).toBeInTheDocument()
  expect(location()).toBe('/')
  expect(sent).toEqual({
    company_name: 'Baltic Haul',
    country: 'LV',
    email: 'ops@example.com',
    password: 'long-enough-password',
  })
})

test('an email that is already registered is marked and links to sign-in', async () => {
  server.use(http.post('/api/v1/auth/register', () => apiError(409, 'email_already_registered')))
  renderApp('/register', signedOut)
  await fillRegistration()
  await vi.waitFor(() => expect(email()).toBeInvalid())
  expect(email()).toHaveAccessibleDescription(/already has an account/)
  expect(email()).toHaveFocus()
  expect(screen.getByRole('link', { name: 'Sign in instead' })).toHaveAttribute('href', '/sign-in')
})

test('a short password shows the rule and sends nothing', async () => {
  const register = vi.fn(() => HttpResponse.json(me, { status: 201 }))
  server.use(http.post('/api/v1/auth/register', register))
  renderApp('/register', signedOut)
  await fillRegistration('too-short')
  expect(password()).toBeInvalid()
  expect(password()).toHaveAccessibleDescription(/10 to 128 characters/)
  expect(password()).toHaveFocus()
  expect(register).not.toHaveBeenCalled()
})

test('when the account is created but signing in fails, the form says so', async () => {
  server.use(
    http.post('/api/v1/auth/register', () => HttpResponse.json(me, { status: 201 })),
    http.post('/api/v1/auth/token', () => HttpResponse.error()),
  )
  renderApp('/register', signedOut)
  await fillRegistration()
  expect(await screen.findByRole('alert')).toHaveTextContent(/account was created/)
})

test('registration keeps the page to return to', async () => {
  renderApp('/sign-in?next=%2Fbookings', signedOut)
  expect(await screen.findByRole('link', { name: 'Create an account' })).toHaveAttribute(
    'href',
    '/register?next=%2Fbookings',
  )
})
