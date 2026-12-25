import type { InlineConfig } from 'vite'
import type { ViteOptions } from './config'
import { devix } from './plugin'

const PUBLIC_ENV_PREFIX = 'PUBLIC_'

export function createViteConfig(root: string, options: ViteOptions): InlineConfig {
  return {
    ...options,
    root,
    configFile: false,
    envDir: false,
    envPrefix: PUBLIC_ENV_PREFIX,
    plugins: [devix(root), ...(options.plugins ?? [])],
  }
}
