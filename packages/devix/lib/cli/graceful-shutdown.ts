import type { Server } from 'node:http'
import { Server as NetServer } from 'node:net'

export function createGracefulShutdown(server: Server, timeoutMs: number): () => Promise<boolean> {
  let closing = false
  let pendingRequests = 0

  function closeUnusedConnections(): void {
    if (pendingRequests === 0) server.closeAllConnections()
  }

  server.on('request', (request, response) => {
    pendingRequests += 1
    response.once('close', () => {
      pendingRequests -= 1
      if (!closing) return
      request.socket.destroy()
      closeUnusedConnections()
    })
  })

  return () =>
    new Promise((resolve) => {
      closing = true
      const timeout = setTimeout(() => resolve(false), timeoutMs)
      NetServer.prototype.close.call(server, () => {
        clearTimeout(timeout)
        resolve(true)
      })
      closeUnusedConnections()
    })
}
