/// <reference types="vitest/config" />
import type { ServerResponse } from 'node:http'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type ProxyOptions } from 'vite'

/**
 * The browser only ever calls same-origin /api/v1/... paths.
 * This proxy forwards them to the backend and adds X-API-Key on the server side.
 *
 * BACKEND_URL and API_KEY are loaded with an empty prefix, so they exist only in
 * this Node process. Vite exposes nothing to the client bundle except VITE_* vars,
 * so the key never reaches the browser.
 */
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const backendUrl = env.BACKEND_URL || 'http://localhost:8000'
  const apiKey = env.API_KEY ?? ''

  const apiProxy: ProxyOptions = {
    target: backendUrl,
    changeOrigin: true,
    configure(proxy) {
      proxy.on('proxyReq', (proxyReq) => {
        // Never trust a key sent by the browser; always use the server-side one.
        proxyReq.removeHeader('x-api-key')
        if (apiKey) proxyReq.setHeader('X-API-Key', apiKey)
      })
      // Registered before Vite's own handler, so an unreachable backend becomes a
      // recognisable 502 instead of an empty 500.
      proxy.on('error', (_err, _req, res) => {
        const out = res as ServerResponse | undefined
        if (!out || !('writeHead' in out) || out.headersSent || out.writableEnded) return
        out.writeHead(502, {
          'Content-Type': 'application/json',
          'X-Proxy-Error': 'backend-unreachable',
        })
        out.end(JSON.stringify({ detail: 'Backend is offline' }))
      })
    },
  }

  return {
    plugins: [react()],
    server: {
      port: 5173,
      strictPort: true,
      proxy: { '/api': apiProxy },
    },
    preview: {
      port: 4173,
      strictPort: true,
      proxy: { '/api': apiProxy },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
      // Fixed non-UTC zone so local-time ↔ UTC helpers are tested for real.
      env: { TZ: 'Asia/Karachi' },
      include: ['src/**/*.test.{ts,tsx}'],
    },
  }
})
