import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { type RequestListener, type Server, createServer } from 'node:http'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { DEFAULT_PORT } from '../shared/port'
import type { CommandResult } from './command'
import { readServerAddress } from './server-address'

const DEFAULT_HOST = '0.0.0.0'
const SERVER_FILE = 'dist/server/node.js'

interface BuiltServer {
  listener: RequestListener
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

export async function start(root: string): Promise<CommandResult> {
  const address = readServerAddress(process.env)
  if (!address.ok) return address

  const serverFile = join(root, SERVER_FILE)
  if (!existsSync(serverFile)) {
    return { ok: false, error: 'No build found in dist. Run "devix build" first.' }
  }

  process.env.NODE_ENV ??= 'production'
  const { listener } = (await import(pathToFileURL(serverFile).href)) as BuiltServer
  const { port = DEFAULT_PORT, host = DEFAULT_HOST } = address.value

  const listening = await listen(createServer(listener), port, host)
  if (listening.ok) console.log(`Listening on port ${port} at ${host}`)
  return listening
}
