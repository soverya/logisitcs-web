import { useSyncExternalStore } from 'react'
import { useServices } from '../services/services.ts'
import type { Session } from './session-store.ts'

export function useSessionSnapshot() {
  const { session } = useServices()
  return useSyncExternalStore(session.subscribe, session.getSnapshot)
}

/** The current session. Only for pages behind RequireSession. */
export function useSession(): Session {
  const { session } = useSessionSnapshot()
  if (!session) throw new Error('useSession needs a signed-in user')
  return session
}

export const useIdentity = () => useSession().identity
