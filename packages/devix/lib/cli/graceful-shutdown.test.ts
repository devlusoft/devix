import { once } from 'node:events'
import { type Server, type ServerResponse, createServer } from 'node:http'
import { type AddressInfo, connect } from 'node:net'
import { expect, onTestFinished, test, vi } from 'vitest'
import { createGracefulShutdown } from './graceful-shutdown'

async function listen(server: Server): Promise<string> {
  server.keepAliveTimeout = 60_000
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  onTestFinished(() => {
    server.closeAllConnections()
    server.close()
  })
  return `http://127.0.0.1:${(server.address() as AddressInfo).port}`
}

async function nextResponse(server: Server): Promise<ServerResponse> {
  const [, response] = (await once(server, 'request')) as [unknown, ServerResponse]
  return response
}

test('finishes the request in progress and refuses new ones', async () => {
  const server = createServer()
  const shutdown = createGracefulShutdown(server, 2_000)
  const url = await listen(server)
  const pending = fetch(url)
  const response = await nextResponse(server)

  const drained = shutdown()
  await expect(fetch(url)).rejects.toThrow()
  response.end('complete')

  expect(await (await pending).text()).toBe('complete')
  expect(await drained).toBe(true)
})

test('gives up when a request outlasts the timeout', async () => {
  const server = createServer()
  const shutdown = createGracefulShutdown(server, 50)
  const url = await listen(server)
  const pending = fetch(url).catch(() => undefined)
  await nextResponse(server)

  expect(await shutdown()).toBe(false)

  server.closeAllConnections()
  await pending
})

test('does not wait for a request that never finishes arriving', async () => {
  const server = createServer()
  const shutdown = createGracefulShutdown(server, 2_000)
  const url = await listen(server)
  const socket = connect(Number(new URL(url).port), '127.0.0.1')
  socket.write('GET / HTTP/1.1\r\nHost: example.com\r\n\r\nGET / HTTP/1.1\r\n')
  const response = await nextResponse(server)
  response.end('complete')
  await once(socket, 'data')

  expect(await shutdown()).toBe(true)
})

test('delivers a response that is still being sent', async () => {
  const server = createServer()
  const shutdown = createGracefulShutdown(server, 2_000)
  const url = await listen(server)
  const body = Buffer.alloc(50_000_000)
  const pending = fetch(url)
  const response = await nextResponse(server)
  response.end(body)
  const received = await pending

  const drained = shutdown()

  expect((await received.arrayBuffer()).byteLength).toBe(body.length)
  expect(await drained).toBe(true)
})

test('answers every request received over the same connection', async () => {
  const responses: ServerResponse[] = []
  const server = createServer((_request, response) => {
    responses.push(response)
  })
  const shutdown = createGracefulShutdown(server, 2_000)
  const url = await listen(server)
  const socket = connect(Number(new URL(url).port), '127.0.0.1')
  socket.write('GET / HTTP/1.1\r\nHost: example.com\r\n\r\n'.repeat(2))
  await vi.waitFor(() => expect(responses).toHaveLength(2))

  const drained = shutdown()
  responses[0]?.end('first')
  const [first] = (await once(socket, 'data')) as [Buffer]
  responses[1]?.end('second')
  const [second] = (await once(socket, 'data')) as [Buffer]

  expect(first.toString()).toContain('first')
  expect(second.toString()).toContain('second')
  expect(await drained).toBe(true)
})
