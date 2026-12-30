import { defineConfig, devices } from '@playwright/test'

// Apart from npm run dev
const PORT = Number(process.env.E2E_PORT ?? 5310)
const BUILD = 'node_modules/.cache/e2e'

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  timeout: 120_000,
  // Every browser draws the stage without a graphics card
  workers: 3,
  expect: { timeout: 10_000 },
  use: { baseURL: `http://localhost:${PORT}`, trace: 'retain-on-failure' },
  webServer: {
    command: `npm run build -- --outDir ${BUILD} && npm run preview -- --outDir ${BUILD} --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    // For quick runs against your own preview
    reuseExistingServer: Boolean(process.env.E2E_REUSE),
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } } },
    {
      name: 'phone',
      use: { ...devices['Desktop Chrome'], viewport: { width: 375, height: 812 }, hasTouch: true, isMobile: true },
    },
  ],
})
