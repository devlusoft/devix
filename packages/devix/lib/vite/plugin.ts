import { copyFileSync, mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import solid from '@solidjs/vite-plugin'
import { fileRoutes } from 'filesystem-routing/vite'
import type { PluginOption } from 'vite'
import { AppRoutes } from './app-routes'
import { checkAppFiles } from './check-app-files'
import { watchAppFiles } from './watch-app-files'

const APP_SOURCE = fileURLToPath(
  new URL('./lib/shared/app.tsx', import.meta.resolve('@devlusoft/devix/package.json')),
)
const APP = '.devix/app.tsx'
const DOCUMENT = 'app/document.tsx'
const ROUTES_MODULE = 'virtual:devix/routes'

export function devix(root: string = process.cwd()): PluginOption[] {
  return [
    {
      name: 'devix',
      enforce: 'pre',
      config() {
        const app = join(root, APP)
        mkdirSync(dirname(app), { recursive: true })
        copyFileSync(APP_SOURCE, app)
      },
      configureServer(server) {
        watchAppFiles(server, root, ROUTES_MODULE)
      },
      load(id) {
        if (id !== ROUTES_MODULE) return null
        const result = checkAppFiles(root)
        return result.ok ? null : this.error(`Invalid files in app\n${result.error}`)
      },
    },
    solid({ start: { app: APP, document: DOCUMENT, nodeServer: true }, ssr: true }),
    fileRoutes({ router: new AppRoutes(root), moduleId: ROUTES_MODULE }),
  ]
}
