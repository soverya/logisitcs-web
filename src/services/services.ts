import type { QueryClient } from '@tanstack/react-query'
import { createContext, use } from 'react'
import { createApiClient, type ApiClient } from '../api/client.ts'
import { createQueryClient } from '../api/query-client.ts'
import { deleteDrafts } from '../lib/draft-storage.ts'
import { createSessionStore, type SessionStore } from '../session/session-store.ts'

/** What the app shares across pages, created once at the entry (and once per test). */
export type Services = {
  session: SessionStore
  api: ApiClient
  queryClient: QueryClient
  drafts: Storage
  /** Ends the session on purpose, which also deletes the company's unsaved input. */
  signOut: () => void
}

type Storages = { sessionStorage: Storage; localStorage: Storage }

export function createServices({ sessionStorage, localStorage }: Storages): Services {
  const session = createSessionStore(sessionStorage)
  const queryClient = createQueryClient()
  const api = createApiClient({
    getToken: () => session.getSnapshot().session?.token ?? null,
    onSessionRejected: (token) => session.reject(token),
  })

  // However a session ends, nothing of that company may be left for the next one.
  session.subscribe(() => {
    if (!session.getSnapshot().session) queryClient.clear()
  })

  function signOut() {
    const current = session.getSnapshot().session
    session.signOut()
    if (current) deleteDrafts(localStorage, current.identity.companyId)
  }

  return { session, api, queryClient, drafts: localStorage, signOut }
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = use(ServicesContext)
  if (!services) throw new Error('ServicesContext is missing')
  return services
}
