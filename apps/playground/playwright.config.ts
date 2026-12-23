import { defineConfig } from '@playwright/test'

const BASE_URL = 'http://localhost:4173'

export default defineConfig({
  testDir: 'tests',
  use: {
    baseURL: BASE_URL,
  },
  webServer: {
    command: 'pnpm exec vite preview --port 4173 --strictPort',
    url: BASE_URL,
  },
})
