import { createBuilder } from 'vite'
import { createLocalEnv } from '../shared/local-env'
import { loadConfig } from '../vite/load-config'
import { createViteConfig } from '../vite/vite-config'
import type { CommandResult } from './command'

export async function build(root: string): Promise<CommandResult> {
  createLocalEnv(root, process.env).load()

  const config = await loadConfig(root)
  if (!config.ok) return config

  const builder = await createBuilder(createViteConfig(root, config.value.vite))
  await builder.buildApp()
  return { ok: true }
}
