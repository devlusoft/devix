import { once } from 'node:events'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { type AddressInfo, createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, describe, expect, onTestFinished, test, vi } from 'vitest'
import { start } from './start'

const HOST = '127.0.0.1'

function createProject(): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-start-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function createBuiltProject(): string {
  const root = createProject()
  const server = join(root, 'dist/server')
  mkdirSync(server, { recursive: true })
  writeFileSync(
    join(server, 'node.js'),
    'export function listener(request, response) {\n  response.end()\n}\n',
  )
  return root
}

async function occupyPort(): Promise<number> {
  const server = createServer()
  server.listen(0, HOST)
  await once(server, 'listening')
  onTestFinished(() => {
    server.close()
  })
  return (server.address() as AddressInfo).port
}

describe('start', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('asks for a build when the project has none', async () => {
    expect(await start(createProject())).toEqual({
      ok: false,
      error: 'No build found in dist. Run "devix build" first.',
    })
  })

  test('names the port that is already in use', async () => {
    const port = await occupyPort()
    vi.stubEnv('HOST', HOST)
    vi.stubEnv('PORT', String(port))

    expect(await start(createBuiltProject())).toEqual({
      ok: false,
      error: `Port ${port} is already in use. Set PORT to use another one.`,
    })
  })

  test('stops before listening when a server variable is not valid', async () => {
    const root = createBuiltProject()
    writeFileSync(
      join(root, 'dist/server/env.js'),
      "export function findProblems() {\n  return ['DATABASE_URL: is missing']\n}\n",
    )

    expect(await start(root)).toEqual({
      ok: false,
      error: 'Invalid environment variables\nDATABASE_URL: is missing',
    })
  })

  test('uses the port and host of .env.local', async () => {
    const port = await occupyPort()
    vi.stubEnv('HOST', undefined)
    vi.stubEnv('PORT', undefined)
    const root = createBuiltProject()
    writeFileSync(join(root, '.env.local'), `HOST=${HOST}\nPORT=${port}\n`)

    expect(await start(root)).toEqual({
      ok: false,
      error: `Port ${port} is already in use. Set PORT to use another one.`,
    })
  })
})
