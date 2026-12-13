import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  use: {
    baseURL: 'http://localhost:5175',
    channel: process.env.PLAYWRIGHT_CHANNEL || undefined,
  },
  webServer: [{
    command: 'npx vite --mode ui-test --port 5175 --strictPort',
    url: 'http://localhost:5175',
    reuseExistingServer: false,
  }, {
    command: 'npx vite --mode checkout-test --port 5177 --strictPort',
    url: 'http://localhost:5177',
    reuseExistingServer: false,
  }],
})
