import { join } from 'node:path'
import { PageFileSystemRouter, type RouteManifestEntry } from 'filesystem-routing'

export const APP_DIRECTORY = 'app'

const PARAMETER_FOLDER = /\[([\w-]+)\]/g
const CATCH_ALL_FOLDER = /\/(\[\.\.\.([\w-]+)\])$/
const PAGE_PATH = /\/(?:\*[\w-]+)?$/

function toLayoutPath(folder: string): string {
  return folder.replace(CATCH_ALL_FOLDER, '/($1)').replace(PARAMETER_FOLDER, ':$1')
}

function toPagePath(folder: string): string {
  const catchAllName = CATCH_ALL_FOLDER.exec(folder)?.[2]
  const layoutPath = toLayoutPath(folder)
  return catchAllName === undefined ? `${layoutPath}/` : `${layoutPath}/*${catchAllName}`
}

function toRoutePath(routeFile: string): string | undefined {
  if (routeFile.endsWith('/page')) return toPagePath(routeFile.slice(0, -'/page'.length))
  if (routeFile.endsWith('/layout')) return toLayoutPath(routeFile.slice(0, -'/layout'.length))
  return undefined
}

function isPage(route: RouteManifestEntry): boolean {
  return PAGE_PATH.test(route.path)
}

export class AppRoutes extends PageFileSystemRouter {
  constructor(root: string) {
    super({ dir: join(root, APP_DIRECTORY), extensions: ['tsx'], toPath: toRoutePath })
  }

  override async getRoutes(): Promise<RouteManifestEntry[]> {
    const routes = await super.getRoutes()
    const pages = routes.filter(isPage)
    return routes.filter(
      (route) => isPage(route) || pages.some((page) => page.path.startsWith(`${route.path}/`)),
    )
  }
}
