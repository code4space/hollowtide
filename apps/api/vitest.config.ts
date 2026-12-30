import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      { test: { name: 'unit', include: ['test/unit/**/*.test.ts'], testTimeout: 20_000 } },
      { test: { name: 'integration', include: ['test/integration/**/*.test.ts'], globalSetup: 'test/integration/global-setup.ts', pool: 'threads', testTimeout: 20_000, hookTimeout: 60_000 } },
    ],
  },
});
