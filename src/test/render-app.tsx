import { render } from '@testing-library/react'
import { createMemoryRouter } from 'react-router'
import { App } from '../App.tsx'
import { routes } from '../routes.tsx'
import { createServices } from '../services/services.ts'
import type { Session } from '../session/session-store.ts'
import { buildSession } from './fixtures.ts'

/** Renders the whole app at a path, signed in unless `session` is null. */
export function renderApp(
  path: string,
  { session = buildSession() }: { session?: Session | null } = {},
) {
  const services = createServices({ sessionStorage, localStorage })
  if (session) services.session.start(session)
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  const view = render(<App router={router} services={services} />)
  return {
    ...view,
    ...services,
    location: () => router.state.location.pathname + router.state.location.search,
    navigate: (to: string) => router.navigate(to),
  }
}
