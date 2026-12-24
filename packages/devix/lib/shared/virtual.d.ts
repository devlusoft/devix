/// <reference types="vite/client" />

declare module 'virtual:devix/routes' {
  import type { FileRouteEntry } from '@solidjs/router/fs'

  export const pageRoutes: FileRouteEntry[]
}
