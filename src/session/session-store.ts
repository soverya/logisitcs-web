export type Identity = { companyId: string; companyName: string; email: string }

export type Session = {
  token: string
  /** ISO timestamp from the API. The token cannot be refreshed. */
  expiresAt: string
  identity: Identity
}

export type SessionSnapshot = {
  session: Session | null
  /** Why there is no session, when one was lost in this tab. */
  ended: 'expired' | 'signed-out' | null
}

export type SessionStore = ReturnType<typeof createSessionStore>

const KEY = 'session'

/** Holds the session and mirrors it to storage, so it survives a reload in the same tab. */
export function createSessionStore(storage: Storage, now: () => Date = () => new Date()) {
  const listeners = new Set<() => void>()
  let snapshot = load()

  function load(): SessionSnapshot {
    const session = read(storage.getItem(KEY))
    if (session && new Date(session.expiresAt) > now()) return { session, ended: null }
    storage.removeItem(KEY)
    return { session: null, ended: session ? 'expired' : null }
  }

  function set(next: SessionSnapshot) {
    snapshot = next
    if (next.session) storage.setItem(KEY, JSON.stringify(next.session))
    else storage.removeItem(KEY)
    for (const listener of listeners) listener()
  }

  return {
    getSnapshot: () => snapshot,
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    start: (session: Session) => set({ session, ended: null }),
    signOut: () => set({ session: null, ended: 'signed-out' }),
    /** The API refused this token. Ignored when the user has signed in again since. */
    reject(token: string | null) {
      if (snapshot.session && snapshot.session.token === token) {
        set({ session: null, ended: 'expired' })
      }
    },
  }
}

function read(stored: string | null): Session | null {
  if (!stored) return null
  try {
    return JSON.parse(stored) as Session
  } catch {
    return null
  }
}
