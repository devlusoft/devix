import { copyFileSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { fileRoutes } from 'filesystem-routing/vite'
import { type PluginOption, normalizePath } from 'vite'
import { AppRoutes } from './app-routes'
import { ENV_SCHEMA_FILE, hasEnvFile, writeEnvSchema } from './env-files'
import { writeRouteTypes } from './route-types'
import { watchAppFiles } from './watch-app-files'

const SHARED_SOURCE = fileURLToPath(
  new URL('./lib/shared/', import.meta.resolve('@devlusoft/devix/package.json')),
)
const GENERATED_DIRECTORY = '.devix'
const APP_FILE = 'app.tsx'
const ROUTER_FILE = 'router.ts'
const DOCUMENT = 'app/document.tsx'
const ROUTES_MODULE = 'virtual:devix/routes'
const PATHS_MODULE = '@devlusoft/devix/routes'

export function devix(root: string = process.cwd()): PluginOption[] {
  const generated = join(root, GENERATED_DIRECTORY)
  const validatesEnv = hasEnvFile(root)

  return [
    {
      name: 'devix',
      enforce: 'pre',
      config() {
        mkdirSync(generated, { recursive: true })
        for (const file of [APP_FILE, ROUTER_FILE]) {
          copyFileSync(join(SHARED_SOURCE, file), join(generated, file))
        }
        if (validatesEnv) writeEnvSchema(root, SHARED_SOURCE)
      },
      configureServer(server) {
        watchAppFiles(server, root, ROUTES_MODULE)
      },
      resolveId(source, importer) {
        if (source !== PATHS_MODULE) return null
        return this.resolve(normalizePath(join(generated, ROUTER_FILE)), importer)
      },
      load(id) {
        if (id !== ROUTES_MODULE) return null
        const result = writeRouteTypes(root)
        return result.ok ? null : this.error(result.error)
      },
    },
    solid({
      start: { app: `${GENERATED_DIRECTORY}/${APP_FILE}`, document: DOCUMENT, nodeServer: true },
      ssr: true,
      env: validatesEnv ? ENV_SCHEMA_FILE : false,
    }),
    fileRoutes({ router: new AppRoutes(root), moduleId: ROUTES_MODULE }),
  ]
}
