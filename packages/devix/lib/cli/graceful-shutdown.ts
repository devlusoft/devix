import type { Server } from 'node:http'
import { Server as NetServer, type Socket } from 'node:net'

export function createGracefulShutdown(server: Server, timeoutMs: number): () => Promise<boolean> {
  let closing = false
  const pendingRequests = new Map<Socket, number>()

  function closeUnusedConnections(): void {
    if (pendingRequests.size === 0) server.closeAllConnections()
  }

  server.on('request', ({ socket }, response) => {
    pendingRequests.set(socket, (pendingRequests.get(socket) ?? 0) + 1)
    response.once('close', () => {
      const remaining = (pendingRequests.get(socket) ?? 0) - 1
      if (remaining > 0) {
        pendingRequests.set(socket, remaining)
        return
      }
      pendingRequests.delete(socket)
      if (!closing) return
      socket.destroy()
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
