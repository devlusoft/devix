import type { Server } from 'node:http'

export function createGracefulShutdown(server: Server, timeoutMs: number): () => Promise<boolean> {
  let closing = false
  server.on('request', (_request, response) => {
    response.once('close', () => {
      if (closing) server.closeIdleConnections()
    })
  })

  return () =>
    new Promise((resolve) => {
      closing = true
      const timeout = setTimeout(() => resolve(false), timeoutMs)
      server.close(() => {
        clearTimeout(timeout)
        resolve(true)
      })
    })
}
