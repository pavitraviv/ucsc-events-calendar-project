import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests/e2e',
  workers: 1,
  reporter: 'list',
  outputDir: '/tmp/ucsc-share-link-test-results',
  use: { baseURL: 'http://127.0.0.1:3000', viewport: { width: 1280, height: 800 } },
  webServer: [
    {
      command: 'node tests/e2e/supabase-fixture.mjs',
      url: 'http://127.0.0.1:4400',
    },
    {
      command: 'npm run dev -- --hostname 127.0.0.1 --port 3000',
      url: 'http://127.0.0.1:3000',
      timeout: 120000,
      env: {
        SUPABASE_URL: 'http://127.0.0.1:4400',
        SUPABASE_SERVICE_ROLE_KEY: 'local-test-key',
        BETTER_AUTH_SECRET: 'local-test-only-secret-for-browser-verification',
        BETTER_AUTH_URL: 'http://127.0.0.1:3000',
      },
    },
  ],
})
