import { defineConfig } from '@playwright/test'

const DEV_URL = 'http://localhost:4000'
const START_URL = 'http://localhost:4100'
const ENV = {
  HOST: 'localhost',
  DATABASE_URL: 'https://db.example.com/shop',
  PUBLIC_APP_NAME: 'Tienda de ejemplo',
}

export default defineConfig({
  testDir: 'tests',
  projects: [
    { name: 'dev', use: { baseURL: DEV_URL } },
    { name: 'start', use: { baseURL: START_URL } },
  ],
  webServer: [
    { command: 'pnpm exec devix dev', url: DEV_URL, env: { ...ENV, PORT: '4000' } },
    { command: 'pnpm exec devix start', url: START_URL, env: { ...ENV, PORT: '4100' } },
  ],
})
