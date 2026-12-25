import { availableParallelism } from 'node:os'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// Another game server can be named for tests
const API = process.env.API_URL ?? 'http://localhost:3101'

export default defineConfig({
  plugins: [react()],
  server: { port: 5300, strictPort: true, proxy: { '/api': { target: API, ws: true } } },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.{ts,tsx}'],
    testTimeout: 30_000,
    // More of them only wait for each other
    maxWorkers: Math.min(6, availableParallelism()),
    setupFiles: ['src/test/setup.ts'],
  },
})
