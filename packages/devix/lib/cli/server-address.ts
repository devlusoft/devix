import { isIP } from 'node:net'
import * as v from 'valibot'
import { portVariableSchema } from '../shared/port'

export interface ServerAddress {
  port?: number
  host?: string
}

export type ServerAddressResult = { ok: true; value: ServerAddress } | { ok: false; error: string }

const HOST_PATTERN = /^[\w.-]+$/

function isHost(value: string): boolean {
  return isIP(value) !== 0 || HOST_PATTERN.test(value)
}

const environmentSchema = v.object({
  PORT: v.optional(portVariableSchema),
  HOST: v.optional(v.pipe(v.string(), v.check(isHost, 'a host name or an IP address'))),
})

export function readServerAddress(environment: NodeJS.ProcessEnv): ServerAddressResult {
  const result = v.safeParse(environmentSchema, environment, { abortPipeEarly: true })
  if (!result.success) {
    const problems = result.issues.map(
      (issue) => `${v.getDotPath(issue)}: expected ${issue.message}`,
    )
    return { ok: false, error: `Invalid environment variables\n${problems.join('\n')}` }
  }

  return { ok: true, value: { port: result.output.PORT, host: result.output.HOST } }
}
