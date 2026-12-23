import type { Server } from 'node:http'

export function createGracefulShutdown(server: Server, timeoutMs: number): () => Promise<boolean> {
  let closing = false
  let pendingRequests = 0

  function closeUnusedConnections(): void {
    if (pendingRequests === 0) server.closeAllConnections()
    else server.closeIdleConnections()
  }

  server.on('request', (_request, response) => {
    pendingRequests += 1
    response.once('close', () => {
      pendingRequests -= 1
      if (closing) closeUnusedConnections()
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
      closeUnusedConnections()
    })
}
