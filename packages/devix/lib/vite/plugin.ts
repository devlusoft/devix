import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { fileRoutes } from 'filesystem-routing/vite'
import { type PluginOption, normalizePath } from 'vite'
import { AppRoutes } from './app-routes'
import { ENV_CHECK_FILE, ENV_SCHEMA_FILE, hasEnvFile, writeEnvFiles } from './env-files'
import { writeEnvTypes } from './env-types'
import { writeRouteTypes } from './route-types'
import { watchAppFiles } from './watch-app-files'
import { writeGeneratedFile } from './write-generated-file'

const SHARED_SOURCE = fileURLToPath(
  new URL('./lib/shared/', import.meta.resolve('@devlusoft/devix/package.json')),
)
const GENERATED_DIRECTORY = '.devix'
const APP_FILE = 'app.tsx'
const ROUTER_FILE = 'router.ts'
const BUILT_ENV_CHECK_FILE = 'env.js'
const DOCUMENT = 'app/document.tsx'
const ROUTES_MODULE = 'virtual:devix/routes'
const CLIENT_ENV_MODULE = 'virtual:solid-env/client'
const PATHS_MODULE = '@devlusoft/devix/routes'

export function devix(root: string = process.cwd()): PluginOption[] {
  const generated = join(root, GENERATED_DIRECTORY)
  const validatesEnv = hasEnvFile(root)

  return [
    {
      name: 'devix',
      enforce: 'pre',
      config() {
        for (const file of [APP_FILE, ROUTER_FILE]) {
          writeGeneratedFile(join(generated, file), readFileSync(join(SHARED_SOURCE, file), 'utf8'))
        }
        writeEnvTypes(root)
        if (validatesEnv) writeEnvFiles(root, SHARED_SOURCE)
      },
      buildStart() {
        const { name, mode } = this.environment
        if (!validatesEnv || name !== 'ssr' || mode !== 'build') return
        this.emitFile({
          type: 'chunk',
          id: normalizePath(join(root, ENV_CHECK_FILE)),
          fileName: BUILT_ENV_CHECK_FILE,
        })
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
      transform(code, id) {
        if (!validatesEnv || id !== ROUTES_MODULE || this.environment.mode !== 'dev') return null
        return { code: `import '${CLIENT_ENV_MODULE}'\n${code}`, map: null }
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
