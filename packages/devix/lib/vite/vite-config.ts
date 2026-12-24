import type { InlineConfig } from 'vite'
import type { ViteOptions } from './config'
import { devix } from './plugin'

export function createViteConfig(root: string, options: ViteOptions): InlineConfig {
  return {
    ...options,
    root,
    configFile: false,
    plugins: [devix(root), ...(options.plugins ?? [])],
  }
}
