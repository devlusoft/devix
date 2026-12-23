import { defineConfig } from '@playwright/test'

const DEV_URL = 'http://localhost:4000'
const START_URL = 'http://localhost:4100'

export default defineConfig({
  testDir: 'tests',
  projects: [
    { name: 'dev', use: { baseURL: DEV_URL }, grep: /GET \// },
    { name: 'start', use: { baseURL: START_URL } },
  ],
  webServer: [
    { command: 'pnpm exec devix dev', url: DEV_URL },
    { command: 'PORT=4100 pnpm exec devix start', url: START_URL },
  ],
})
