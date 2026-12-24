import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  use: {
    browserName: 'chromium',
    channel: 'chrome',
    offline: true,
    reducedMotion: 'reduce',
  },
  workers: 2,
})
