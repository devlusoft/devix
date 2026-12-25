import { join } from 'node:path'
import { type Plugin, type ViteDevServer, normalizePath } from 'vite'
import { LOCAL_ENV_FILE } from '../shared/local-env'
import { ENV_FILE } from './env-files'

export function watchEnvFiles(
  root: string,
  reload: (server: ViteDevServer) => Promise<void>,
): Plugin {
  const files = [LOCAL_ENV_FILE, ENV_FILE].map((file) => normalizePath(join(root, file)))

  return {
    name: 'devix:watch-env-files',
    configureServer(server) {
      const reloadIfWatched = (file: string): void => {
        if (!files.includes(normalizePath(file))) return
        reload(server).catch((error: unknown) => {
          server.config.logger.error(error instanceof Error ? error.message : String(error))
        })
      }

      server.watcher.on('add', reloadIfWatched)
      server.watcher.on('change', reloadIfWatched)
      server.watcher.on('unlink', reloadIfWatched)
    },
  }
}
