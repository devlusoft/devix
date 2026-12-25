import { type InlineConfig, type PluginOption, type ViteDevServer, createServer } from 'vite'
import { type LocalEnv, createLocalEnv } from '../shared/local-env'
import { loadConfig } from '../vite/load-config'
import type { ResolvedDevixConfig } from '../vite/parse-config'
import { createViteConfig, createVitePlugins } from '../vite/vite-config'
import { watchEnvFiles } from '../vite/watch-env-files'
import type { CommandResult } from './command'
import { type ServerAddress, readServerAddress } from './server-address'

function createDevConfig(
  root: string,
  config: ResolvedDevixConfig,
  address: ServerAddress,
  localEnv: LocalEnv,
): InlineConfig {
  const viteConfig = createViteConfig(root, config.vite)
  const devConfig: InlineConfig = {
    ...viteConfig,
    server: {
      ...viteConfig.server,
      port: address.port ?? config.devServer.port,
      host: address.host ?? 'localhost',
    },
    plugins: createPlugins(),
  }

  function createPlugins(): PluginOption[] {
    return [...createVitePlugins(root, config.vite), watchEnvFiles(root, reloadEnv)]
  }

  async function reloadEnv(server: ViteDevServer): Promise<void> {
    localEnv.load()
    devConfig.plugins = createPlugins()
    await server.restart()
  }

  return devConfig
}

export async function dev(root: string): Promise<CommandResult> {
  const localEnv = createLocalEnv(root, process.env)
  localEnv.load()

  const config = await loadConfig(root)
  if (!config.ok) return config

  const address = readServerAddress(process.env)
  if (!address.ok) return address

  const server = await createServer(createDevConfig(root, config.value, address.value, localEnv))

  try {
    await server.listen()
  } catch (error: unknown) {
    await server.close()
    throw error
  }

  server.printUrls()
  return { ok: true }
}
