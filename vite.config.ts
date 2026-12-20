import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The Logistics API sends no CORS headers, so the browser only ever talks to
// this origin and the dev server forwards API paths to the local API.
// 127.0.0.1, not localhost: Node resolves localhost to IPv6 (::1) first, which
// left the dev server unreachable on 127.0.0.1 and misses an IPv4-only API.
const apiTarget = process.env.API_URL ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: 5173,
    // Fail loudly if 5173 is taken instead of silently moving to another port.
    strictPort: true,
    proxy: {
      '/api': { target: apiTarget, changeOrigin: true },
      '/health': { target: apiTarget, changeOrigin: true },
      '/openapi.json': { target: apiTarget, changeOrigin: true },
    },
  },
})
