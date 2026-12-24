import { basename, join } from 'node:path'
import { type ViteDevServer, normalizePath } from 'vite'
import { APP_DIRECTORY } from './app-routes'
import { checkAppFiles } from './check-app-files'

const CHECKED_FILES = ['page.tsx', 'layout.tsx', 'document.tsx']

function isCheckedFile(root: string, file: string): boolean {
  const app = normalizePath(join(root, APP_DIRECTORY))
  return CHECKED_FILES.includes(basename(file)) && normalizePath(file).startsWith(`${app}/`)
}

function findProblems(root: string): string | undefined {
  try {
    const result = checkAppFiles(root)
    return result.ok ? '' : result.error
  } catch {
    return undefined
  }
}

function reloadRoutes(server: ViteDevServer, routesModule: string): void {
  for (const { moduleGraph, hot } of Object.values(server.environments)) {
    const routes = moduleGraph.getModuleById(routesModule)
    if (routes) moduleGraph.invalidateModule(routes)
    hot.send({ type: 'full-reload' })
  }
}

export function watchAppFiles(server: ViteDevServer, root: string, routesModule: string): void {
  let reported = findProblems(root)

  const recheck = (file: string): void => {
    if (!isCheckedFile(root, file)) return
    const problems = findProblems(root)
    if (problems === undefined || problems === reported) return
    reported = problems
    reloadRoutes(server, routesModule)
  }

  server.watcher.on('add', recheck)
  server.watcher.on('change', recheck)
  server.watcher.on('unlink', recheck)
}
