import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { type RequestListener, type Server, createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { createLocalEnv } from '../shared/local-env'
import { DEFAULT_PORT } from '../shared/port'
import type { CommandResult } from './command'
import { readServerAddress } from './server-address'
import { createGracefulShutdown } from './graceful-shutdown'

const DEFAULT_HOST = '0.0.0.0'
const SERVER_FILE = 'dist/server/node.js'
const ENV_CHECK_FILE = 'dist/server/env.js'
const SHUTDOWN_TIMEOUT_MS = 10_000

interface BuiltServer {
  listener: RequestListener
}

interface BuiltEnvCheck {
  findProblems: (environment: NodeJS.ProcessEnv) => string[]
}

async function checkServerEnv(root: string): Promise<CommandResult> {
  const file = join(root, ENV_CHECK_FILE)
  if (!existsSync(file)) return { ok: true }

  const { findProblems } = (await import(pathToFileURL(file).href)) as BuiltEnvCheck
  const problems = findProblems(process.env)
  if (problems.length === 0) return { ok: true }
  return { ok: false, error: `Invalid environment variables\n${problems.join('\n')}` }
}

function isPortInUse(error: unknown): boolean {
  return error instanceof Error && 'code' in error && error.code === 'EADDRINUSE'
}

async function listen(server: Server, port: number, host: string): Promise<CommandResult> {
  server.listen(port, host)
  try {
    await once(server, 'listening')
  } catch (error: unknown) {
    if (!isPortInUse(error)) throw error
    return { ok: false, error: `Port ${port} is already in use. Set PORT to use another one.` }
  }
  return { ok: true }
}

function exitOnSigterm(shutdown: () => Promise<boolean>): void {
  process.once('SIGTERM', () => {
    void shutdown().then((drained) => {
      if (!drained) console.error('Some requests did not finish within 10 seconds.')
      process.exit(drained ? 0 : 1)
    })
  })
}

export async function start(root: string): Promise<CommandResult> {
  createLocalEnv(root, process.env).load()

  const address = readServerAddress(process.env)
  if (!address.ok) return address

  const serverFile = join(root, SERVER_FILE)
  if (!existsSync(serverFile)) {
    return { ok: false, error: 'No build found in dist. Run "devix build" first.' }
  }

  process.env.NODE_ENV ??= 'production'
  const environment = await checkServerEnv(root)
  if (!environment.ok) return environment

  const { listener } = (await import(pathToFileURL(serverFile).href)) as BuiltServer
  const { port = DEFAULT_PORT, host = DEFAULT_HOST } = address.value

  const server = createServer(listener)
  const shutdown = createGracefulShutdown(server, SHUTDOWN_TIMEOUT_MS)
  const listening = await listen(server, port, host)
  if (!listening.ok) return listening

  exitOnSigterm(shutdown)
  console.log(`Listening on port ${port} at ${host}`)
  return listening
}
