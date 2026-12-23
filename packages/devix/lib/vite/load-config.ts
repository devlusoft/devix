import { existsSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { type ConfigResult, parseConfig } from './parse-config'

const CONFIG_FILE = 'devix.config.ts'

export async function loadConfig(root: string): Promise<ConfigResult> {
  const file = join(root, CONFIG_FILE)
  if (!existsSync(file)) return parseConfig({})

  const module = (await import(pathToFileURL(file).href)) as { default?: unknown }
  const result = parseConfig(module.default)
  return result.ok ? result : { ok: false, error: `Invalid ${CONFIG_FILE}\n${result.error}` }
}
