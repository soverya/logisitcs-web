import { act, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { http } from 'msw'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { apiError, buildSession, signInHandlers } from '../test/fixtures.ts'
import { renderApp } from '../test/render-app.tsx'
import { server } from '../test/server.ts'

beforeEach(() => vi.useFakeTimers({ shouldAdvanceTime: true }))
afterEach(() => vi.useRealTimers())

const typing = () => userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
const advance = (ms: number) => act(() => vi.advanceTimersByTimeAsync(ms))

async function openFormUntilNotice() {
  const user = typing()
  const app = renderApp('/listings/new?kind=CARGO')
  await user.type(await screen.findByRole('textbox', { name: 'Origin city' }), 'Warsaw')
  expect(screen.queryByText(/session ends soon/)).not.toBeInTheDocument()
  await advance(28 * 60_000 + 1000)
  expect(screen.getByText(/session ends soon/)).toBeInTheDocument()
  return { user, ...app }
}

test('warns two minutes before the end, and signing in again keeps the page and its input', async () => {
  server.use(...signInHandlers('token-2'))
  const { user, session } = await openFormUntilNotice()

  await user.click(screen.getByRole('button', { name: 'Sign in again' }))
  await user.type(screen.getByLabelText('Password'), 'long-enough-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))

  await vi.waitFor(() => expect(session.getSnapshot().session?.token).toBe('token-2'))
  expect(screen.queryByText(/session ends soon/)).not.toBeInTheDocument()
  expect(screen.getByRole('textbox', { name: 'Origin city' })).toHaveValue('Warsaw')

  await advance(28 * 60_000 + 1000)
  expect(screen.getByText(/session ends soon/)).toBeInTheDocument()
})

test('a wrong password in the notice is explained and the session goes on', async () => {
  server.use(http.post('/api/v1/auth/token', () => apiError(401, 'invalid_credentials')))
  const { user, session } = await openFormUntilNotice()
  await user.click(screen.getByRole('button', { name: 'Sign in again' }))
  await user.type(screen.getByLabelText('Password'), 'wrong-password')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('incorrect')
  expect(session.getSnapshot().session?.token).toBe('token-1')
})

test('shows at once when the stored session is already about to end', async () => {
  renderApp('/my/offers', {
    session: buildSession({ expiresAt: new Date(Date.now() + 60_000).toISOString() }),
  })
  expect(await screen.findByText(/session ends soon/)).toBeInTheDocument()
})
