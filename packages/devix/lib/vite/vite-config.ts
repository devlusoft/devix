import type { InlineConfig, PluginOption } from 'vite'
import type { ViteOptions } from './config'
import { devix } from './plugin'

const PUBLIC_ENV_PREFIX = 'PUBLIC_'

export function createVitePlugins(root: string, options: ViteOptions): PluginOption[] {
  return [devix(root), ...(options.plugins ?? [])]
}

export function createViteConfig(root: string, options: ViteOptions): InlineConfig {
  return {
    ...options,
    root,
    configFile: false,
    envDir: false,
    envPrefix: PUBLIC_ENV_PREFIX,
    plugins: createVitePlugins(root, options),
  }
}
