import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { findWakeChildren, formatInvalidWakeChild } from './wake-children'

const APP_DIR = 'app'
const JSX_FILE = /\.[jt]sx$/

function appSourceFiles(appDir: string): string[] {
  return readdirSync(appDir, { recursive: true, encoding: 'utf8' })
    .filter((file) => JSX_FILE.test(file))
    .map((file) => join(appDir, file))
}

export function wakeChunks(): Plugin {
  return {
    name: 'devix:wake-chunks',
    apply: 'build',
    applyToEnvironment: (environment) => environment.config.consumer === 'client',
    async buildStart() {
      const appDir = join(this.environment.config.root, APP_DIR)
      const ids = new Set<string>()

      for (const file of appSourceFiles(appDir)) {
        const code = readFileSync(file, 'utf8')
        for (const result of findWakeChildren(code, file)) {
          if (!result.ok) return this.error(formatInvalidWakeChild(code, file, result.error))
          const resolved = await this.resolve(result.value.specifier, file)
          if (resolved) ids.add(resolved.id)
        }
      }

      for (const id of ids) {
        this.emitFile({ type: 'chunk', id, preserveSignature: 'exports-only' })
      }
    },
  }
}

