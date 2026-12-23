import * as v from 'valibot'
import { formatIssue } from '../shared/format-issue'
import { portVariableSchema } from '../shared/port'

export interface ServerAddress {
  port?: number
  host?: string
}

export type ServerAddressResult = { ok: true; value: ServerAddress } | { ok: false; error: string }

const environmentSchema = v.object({
  PORT: v.optional(portVariableSchema),
  HOST: v.optional(v.pipe(v.string(), v.nonEmpty('a host name or an IP address'))),
})

export function readServerAddress(environment: NodeJS.ProcessEnv): ServerAddressResult {
  const result = v.safeParse(environmentSchema, environment, { abortPipeEarly: true })
  if (!result.success) {
    const problems = result.issues.map((issue) => formatIssue(issue, 'environment'))
    return { ok: false, error: `Invalid environment variables\n${problems.join('\n')}` }
  }

  return { ok: true, value: { port: result.output.PORT, host: result.output.HOST } }
}
