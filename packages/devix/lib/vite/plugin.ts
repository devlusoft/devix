import solid, { type StartOptions } from '@solidjs/vite-plugin'
import { copyFileSync, mkdirSync } from 'node:fs'
import { basename, join, relative, resolve, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import type { Plugin } from 'vite'
import { WAKE_MODULE, formatInvalidWakeChild } from './wake-children'
import { rewriteWakeChildren } from './wake-rewrite'
import { wakeChunks } from './wake-chunks'

const APP = 'app/app.tsx'
const DOCUMENT = 'app/document.tsx'
const WAKE_BOOT = 'lib/server/wake-boot.ts'
const WAKE_BOUNDARY = 'lib/shared/wake-boundary.tsx'
const ENTRY_FILES = ['server/entry-server.tsx', 'client/entry-client.tsx']
const PACKAGE_ROOT = fileURLToPath(
  new URL('./', import.meta.resolve('@devlusoft/devix/package.json')),
)
const JSX_MODULE = /\.[jt]sx(?:$|\?)/

function toModuleKey(root: string, file: string): string {
  return relative(root, file).split(sep).join('/')
}

export function devix(): Plugin[] {
  const start: StartOptions = { nodeServer: true }
  let root = process.cwd()

  return [
    {
      name: 'devix',
      enforce: 'pre',
      config(userConfig) {
        root = resolve(userConfig.root ?? process.cwd())
        const entries = join(root, '.devix')
        mkdirSync(entries, { recursive: true })
        for (const file of ENTRY_FILES) {
          copyFileSync(join(PACKAGE_ROOT, 'lib', file), join(entries, basename(file)))
        }
        start.entries = {
          server: join(entries, 'entry-server.tsx'),
          client: join(entries, 'entry-client.tsx'),
        }
      },
      resolveId(source) {
        if (source === 'virtual:devix/app') return join(root, APP)
        if (source === 'virtual:devix/document') return join(root, DOCUMENT)
        if (source === 'virtual:devix/wake-boot') return join(PACKAGE_ROOT, WAKE_BOOT)
        if (source === 'virtual:devix/wake-boundary') return join(PACKAGE_ROOT, WAKE_BOUNDARY)
        return null
      },
      transform: {
        filter: {
          id: { include: JSX_MODULE, exclude: /\/node_modules\// },
          code: WAKE_MODULE,
        },
        async handler(code, id) {
          const result = await rewriteWakeChildren(code, id, async (specifier) => {
            const resolved = await this.resolve(specifier, id)
            if (!resolved) throw new Error(`devix: cannot resolve ${specifier} from ${id}`)
            return toModuleKey(root, resolved.id)
          })
          if (!result.ok) return this.error(formatInvalidWakeChild(code, id, result.error))
          return result.value
        },
      },
    },
    wakeChunks(),
    ...solid({
      start,
      ssr: true,
    }),
  ]
}
