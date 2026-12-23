import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import type { Plugin } from 'vite'
import { WAKE_MODULE, findWakeChildren, formatInvalidWakeChild } from './wake-children'

const JSX_FILE = /\.[jt]sx$/
const SKIPPED_DIRECTORY = /^(?:node_modules|\..*)$/

function jsxSourceFiles(directory: string): string[] {
  return readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const path = join(directory, entry.name)
    if (entry.isDirectory()) return SKIPPED_DIRECTORY.test(entry.name) ? [] : jsxSourceFiles(path)
    return entry.isFile() && JSX_FILE.test(entry.name) ? [path] : []
  })
}

export function wakeChunks(): Plugin {
  return {
    name: 'devix:wake-chunks',
    apply: 'build',
    applyToEnvironment: (environment) => environment.config.consumer === 'client',
    async buildStart() {
      const ids = new Set<string>()

      for (const file of jsxSourceFiles(this.environment.config.root)) {
        const code = readFileSync(file, 'utf8')
        if (!code.includes(WAKE_MODULE)) continue
        for (const result of findWakeChildren(code, file)) {
          if (!result.ok) return this.error(formatInvalidWakeChild(code, file, result.error))
          const child = result.value
          const resolved = await this.resolve(child.specifier, file)
          if (!resolved) {
            return this.error(
              formatInvalidWakeChild(code, file, {
                position: child.start,
                message: `cannot resolve ${child.specifier}`,
              }),
            )
          }
          ids.add(resolved.id)
        }
      }

      for (const id of ids) {
        this.emitFile({ type: 'chunk', id, preserveSignature: 'exports-only' })
      }
    },
  }
}
