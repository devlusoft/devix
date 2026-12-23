import type { UserConfig } from 'vite'

type ViteBuildOptions = NonNullable<UserConfig['build']>
type ViteServerOptions = NonNullable<UserConfig['server']>

export interface ViteOptions extends Omit<UserConfig, 'root' | 'build' | 'server'> {
  build?: Omit<ViteBuildOptions, 'outDir'>
  server?: Omit<ViteServerOptions, 'host' | 'port'>
}

export interface DevixConfig {
  devServer?: { port?: number }
  vite?: ViteOptions
}

export function defineConfig(config: DevixConfig): DevixConfig {
  return config
}
