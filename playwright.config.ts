import { defineConfig, devices } from '@playwright/test';

// Drives the demo app through the full scenario, with axe checks along the way. Build the demo first.
export default defineConfig({
  testDir: 'tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], viewport: { width: 1280, height: 860 }, baseURL: 'http://localhost:6009' },
  projects: [{ name: 'demo', testMatch: 'demo.spec.ts' }],
  webServer: {
    command: 'pnpm --filter demo exec vite preview --port 6009 --strictPort',
    url: 'http://localhost:6009',
    reuseExistingServer: !process.env.CI,
  },
});
