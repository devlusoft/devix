import * as v from 'valibot'
import { DEFAULT_PORT, portSchema } from '../shared/port'
import type { ViteOptions } from './config'
import { formatIssue } from '../shared/format-issue'

export interface ResolvedDevixConfig {
  devServer: { port: number }
  vite: ViteOptions
}

export type ConfigResult = { ok: true; value: ResolvedDevixConfig } | { ok: false; error: string }

function onlyKnownKeys<const Entries extends v.ObjectEntries>(entries: Entries) {
  return v.strictObject(entries, (issue: v.StrictObjectIssue) =>
    issue.expected === 'never'
      ? `one of these keys instead: ${Object.keys(entries).join(', ')}`
      : 'an object',
  )
}

function reserved(alternative: string) {
  return v.optional(v.never(`no value, ${alternative}`))
}

const viteSchema = v.looseObject(
  {
    root: reserved('devix uses the directory where it runs'),
    configFile: reserved('devix.config.ts replaces it'),
    envDir: reserved('devix reads .env.local from the project root'),
    envPrefix: reserved('devix always uses PUBLIC_'),
    build: v.optional(
      v.looseObject({ outDir: reserved('devix always builds to dist') }, 'an object'),
    ),
    server: v.optional(
      v.looseObject(
        {
          port: reserved('set devServer.port instead'),
          host: reserved('set the HOST environment variable instead'),
        },
        'an object',
      ),
    ),
  },
  'an object',
)

const configSchema = onlyKnownKeys({
  devServer: v.optional(onlyKnownKeys({ port: v.optional(portSchema, DEFAULT_PORT) }), {}),
  vite: v.optional(viteSchema, {}),
})

export function parseConfig(input: unknown): ConfigResult {
  const result = v.safeParse(configSchema, input, { abortPipeEarly: true })
  if (!result.success) {
    const problems = result.issues.map((issue) => formatIssue(issue, 'default export'))
    return { ok: false, error: problems.join('\n') }
  }

  const { devServer, vite } = result.output
  return { ok: true, value: { devServer, vite: vite as unknown as ViteOptions } }
}
