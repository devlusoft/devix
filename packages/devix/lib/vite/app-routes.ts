import { join } from 'node:path'
import { PageFileSystemRouter, type RouteManifestEntry } from 'filesystem-routing'

export const APP_DIRECTORY = 'app'

export function toRoutePath(routeFile: string): string | undefined {
  if (routeFile.endsWith('/page')) return routeFile.slice(0, -'page'.length)
  if (routeFile.endsWith('/layout')) return routeFile.slice(0, -'/layout'.length)
  return undefined
}

function isPage(route: RouteManifestEntry): boolean {
  return route.path.endsWith('/')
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
