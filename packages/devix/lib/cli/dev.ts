import { createServer } from 'vite'
import { createLocalEnv } from '../shared/local-env'
import { loadConfig } from '../vite/load-config'
import { createViteConfig } from '../vite/vite-config'
import type { CommandResult } from './command'
import { readServerAddress } from './server-address'

export async function dev(root: string): Promise<CommandResult> {
  createLocalEnv(root, process.env).load()

  const config = await loadConfig(root)
  if (!config.ok) return config

  const address = readServerAddress(process.env)
  if (!address.ok) return address

  const viteConfig = createViteConfig(root, config.value.vite)
  const server = await createServer({
    ...viteConfig,
    server: {
      ...viteConfig.server,
      port: address.value.port ?? config.value.devServer.port,
      host: address.value.host ?? 'localhost',
    },
  })

  try {
    await server.listen()
  } catch (error: unknown) {
    await server.close()
    throw error
  }

  server.printUrls()
  return { ok: true }
}
