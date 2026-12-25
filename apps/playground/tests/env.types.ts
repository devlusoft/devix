import type { env as clientEnv } from 'virtual:solid-env/client'
import type { env as serverEnv } from 'virtual:solid-env/server'

export const appName: typeof clientEnv.PUBLIC_APP_NAME = 'Tienda de ejemplo'
export const databaseUrl: typeof serverEnv.DATABASE_URL = 'https://example.com'

// @ts-expect-error env.ts does not declare MISSING
export type MissingVariable = typeof serverEnv.MISSING

// @ts-expect-error DATABASE_URL is only available on the server
export type ServerVariable = typeof clientEnv.DATABASE_URL
