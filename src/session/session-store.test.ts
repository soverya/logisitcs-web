import { beforeEach, expect, test } from 'vitest'
import { createSessionStore, type Session } from './session-store.ts'

const NOW = new Date('2026-12-20T12:00:00Z')
const now = () => NOW

const session: Session = {
  token: 'token-1',
  expiresAt: '2026-12-20T12:30:00Z',
  identity: { companyId: 'c1', companyName: 'Baltic Haul', email: 'ops@example.com' },
}

beforeEach(() => sessionStorage.clear())

test('a session survives a reload', () => {
  createSessionStore(sessionStorage, now).start(session)
  expect(createSessionStore(sessionStorage, now).getSnapshot()).toEqual({ session, ended: null })
})

test('an expired session is discarded on load', () => {
  createSessionStore(sessionStorage, now).start({ ...session, expiresAt: '2026-12-20T12:00:00Z' })
  expect(createSessionStore(sessionStorage, now).getSnapshot()).toEqual({
    session: null,
    ended: 'expired',
  })
  expect(sessionStorage).toHaveLength(0)
})

test('unreadable storage is treated as signed out', () => {
  createSessionStore(sessionStorage, now).start(session)
  sessionStorage.setItem(sessionStorage.key(0)!, '{"token":')
  expect(createSessionStore(sessionStorage, now).getSnapshot().session).toBeNull()
})

test('signing out removes the token', () => {
  const store = createSessionStore(sessionStorage, now)
  store.start(session)
  store.signOut()
  expect(store.getSnapshot()).toEqual({ session: null, ended: 'signed-out' })
  expect(sessionStorage).toHaveLength(0)
})

test('a rejected token ends the session, but a late answer for an older token does not', () => {
  const store = createSessionStore(sessionStorage, now)
  store.start({ ...session, token: 'token-2' })
  store.reject('token-1')
  expect(store.getSnapshot().session?.token).toBe('token-2')
  store.reject('token-2')
  expect(store.getSnapshot()).toEqual({ session: null, ended: 'expired' })
})
