import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll } from 'vitest'
import { server } from './server.ts'

// Files marked `@vitest-environment node` have no DOM.
if (typeof document !== 'undefined') await import('./dialog.ts')

// Unhandled requests fail the test, so every API call a test makes is explicit.
beforeAll(() => server.listen({ onUnhandledFrame: 'error' }))
afterEach(() => {
  server.resetHandlers()
  cleanup()
  if (typeof document !== 'undefined') {
    sessionStorage.clear()
    localStorage.clear()
  }
})
afterAll(() => server.close())
