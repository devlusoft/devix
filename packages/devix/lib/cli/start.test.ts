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

function writeEnvCheck(root: string, source: string): void {
  writeFileSync(join(root, 'dist/server/env.js'), source)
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
    writeEnvCheck(root, "export const findProblems = () => ['DATABASE_URL: is missing']\n")

    expect(await start(root)).toEqual({
      ok: false,
      error: 'Invalid environment variables\nDATABASE_URL: is missing',
    })
  })

  test.each([
    ["throw new Error('example-secret')\n", /^env\.ts could not be loaded/],
    [
      "export function findProblems() {\n  throw new Error('example-secret')\n}\n",
      /^env\.ts could not be loaded/,
    ],
    ["import 'missing-example-package'\n", /^env\.ts imports a package that is not installed/],
  ])('hides the original error of %o', async (source, message) => {
    const root = createBuiltProject()
    writeEnvCheck(root, source)

    const result = await start(root)

    expect(result).toEqual({ ok: false, error: expect.stringMatching(message) as string })
    expect(JSON.stringify(result)).not.toMatch(/example-secret|missing-example-package/)
  })

  test('uses the port of .env.local', async () => {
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
