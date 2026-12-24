import assert from 'node:assert/strict'
import { type ChildProcess, execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  realpathSync,
  rmSync,
  writeFileSync,
} from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { setTimeout } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import devix from '../package.json' with { type: 'json' }

const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))
const PLAYGROUND = fileURLToPath(new URL('../../../apps/playground/', import.meta.url))
const HOST = '127.0.0.1'
const PORT = '4173'
const ORIGIN = `http://${HOST}:${PORT}`

const CONFIG_WITH_PLUGIN = `import { defineConfig } from '@devlusoft/devix/config'

export default defineConfig({
  vite: {
    plugins: [
      {
        name: 'example',
        configureServer(server) {
          server.middlewares.use('/example.txt', (_request, response) => {
            response.end('from the plugin')
          })
        },
        generateBundle() {
          this.emitFile({ type: 'asset', fileName: 'example.txt', source: 'from the plugin' })
        },
      },
    ],
  },
})
`

const SLOW_SERVER = `setInterval(() => {}, 60_000)

export function listener(request, response) {
  if (request.method === 'HEAD') return response.end()
  response.write('started ')
  setTimeout(() => response.end('finished'), 2000)
}
`

const EXAMPLE_PAGE = `export default function ExamplePage() {
  return <h1>Ejemplo</h1>
}
`

const PAGE_WITHOUT_DEFAULT_EXPORT = `export function ExamplePage() {
  return <h1>Ejemplo</h1>
}
`

function pnpm(cwd: string, ...args: string[]): void {
  execFileSync('pnpm', args, { cwd, stdio: 'inherit' })
}

function createProject(project: string): void {
  const { vite, ...runtimePeers } = devix.peerDependencies
  const peers = Object.entries(runtimePeers).map(([name, version]) => `${name}@${version}`)

  mkdirSync(project)
  pnpm(PACKAGE_ROOT, 'pack', '--out', join(project, 'devix.tgz'))
  writeFileSync(
    join(project, 'package.json'),
    JSON.stringify({ name: 'packed-devix', private: true, type: 'module' }),
  )
  pnpm(project, 'add', '--save-exact', './devix.tgz', ...peers)
  pnpm(project, 'add', '--save-dev', '--save-exact', `vite@${vite}`)
  cpSync(join(PLAYGROUND, 'app'), join(project, 'app'), { recursive: true })
  writeFileSync(join(project, 'devix.config.ts'), CONFIG_WITH_PLUGIN)
}

function assertExportedFilesExist(project: string): void {
  const installed = join(project, 'node_modules', devix.name)
  const files = Object.values(devix.exports).flatMap((target) =>
    typeof target === 'string' ? [target] : Object.values(target),
  )

  for (const file of files) {
    assert.ok(existsSync(join(installed, file)), `${file} is exported but was not packed`)
  }
}

function removeVite(project: string): void {
  const packages = join(project, 'node_modules/.pnpm')
  for (const name of readdirSync(packages)) {
    if (name.startsWith('vite@')) rmSync(join(packages, name), { recursive: true })
  }
  const installed = realpathSync(join(project, 'node_modules', devix.name))
  assert.ok(!existsSync(join(installed, '../../vite')), 'devix can still reach Vite')
}

function deploy(project: string, production: string): void {
  mkdirSync(production)
  for (const name of ['package.json', 'pnpm-lock.yaml', 'devix.tgz', 'dist']) {
    cpSync(join(project, name), join(production, name), { recursive: true })
  }
  pnpm(production, 'install', '--prod', '--frozen-lockfile')
  removeVite(production)
}

async function waitUntilListening(): Promise<void> {
  for (let attempt = 0; attempt < 100; attempt++) {
    try {
      await fetch(ORIGIN, { method: 'HEAD' })
      return
    } catch {
      await setTimeout(100)
    }
  }
  throw new Error('devix did not start listening within 10 seconds')
}

function assertFails(project: string, command: string, message: RegExp): void {
  const executable = join(project, 'node_modules', devix.name, 'bin/devix.js')
  const { status, stderr } = spawnSync(process.execPath, [executable, command], {
    cwd: project,
    env: { ...process.env, HOST, PORT },
    encoding: 'utf8',
    timeout: 10_000,
  })

  assert.equal(status, 1, `devix ${command} did not exit with code 1`)
  assert.match(stderr, message)
}

async function withServer(
  project: string,
  command: 'dev' | 'start',
  check: (server: ChildProcess) => Promise<void>,
): Promise<void> {
  const executable = join(project, 'node_modules', devix.name, 'bin/devix.js')
  await assert.rejects(fetch(ORIGIN, { method: 'HEAD' }), `${ORIGIN} is already in use`)
  const server = spawn(process.execPath, [executable, command], {
    cwd: project,
    env: { ...process.env, HOST, PORT },
    stdio: 'inherit',
  })

  try {
    await waitUntilListening()
    await check(server)
  } finally {
    if (server.exitCode === null && server.signalCode === null) {
      const exited = once(server, 'exit')
      server.kill('SIGKILL')
      await exited
    }
  }
}

async function assertPluginRan(): Promise<void> {
  const response = await fetch(`${ORIGIN}/example.txt`)
  assert.equal(await response.text(), 'from the plugin')
}

async function waitForPage(url: string, status: number, content: RegExp): Promise<void> {
  let received = ''
  for (let attempt = 0; attempt < 100; attempt++) {
    const response = await fetch(url)
    const html = await response.text()
    if (response.status === status && content.test(html)) return
    received = `${response.status}\n${html}`
    await setTimeout(100)
  }
  throw new Error(`${url} did not respond ${status} with ${content}. Last response: ${received}`)
}

async function assertPageChangesArePublished(project: string): Promise<void> {
  const url = `${ORIGIN}/example`
  const page = join(project, 'app/example/page.tsx')
  await waitForPage(url, 404, /404 \| Not Found/)

  mkdirSync(dirname(page))
  writeFileSync(page, EXAMPLE_PAGE)
  await waitForPage(url, 200, /Ejemplo/)

  writeFileSync(page, PAGE_WITHOUT_DEFAULT_EXPORT)
  await waitForPage(url, 500, /app\/example\/page\.tsx must export its component as default/)

  writeFileSync(page, EXAMPLE_PAGE)
  await waitForPage(url, 200, /Ejemplo/)

  rmSync(dirname(page), { recursive: true })
  await waitForPage(url, 404, /404 \| Not Found/)
}

async function assertBuildIsServed(): Promise<void> {
  const page = await fetch(ORIGIN)
  const html = await page.text()
  assert.equal(page.status, 200)
  assert.match(html, /Manzanas: 0/)

  const script = /src="(\/assets\/[^"]+\.js)"/.exec(html)?.[1]
  assert.ok(script, 'the page does not load a script from /assets')
  const asset = await fetch(`${ORIGIN}${script}`)
  assert.equal(asset.status, 200)
  assert.equal(asset.headers.get('cache-control'), 'public, max-age=31536000, immutable')

  const outside = await fetch(`${ORIGIN}/..%2Fserver/server.js`)
  assert.doesNotMatch(await outside.text(), /renderToStream/)
}

async function assertFinishesPendingRequest(server: ChildProcess): Promise<void> {
  const response = await fetch(ORIGIN)
  const exited = once(server, 'exit')
  server.kill('SIGTERM')

  assert.equal(await response.text(), 'started finished')
  const [code] = (await exited) as [number | null]
  assert.equal(code, 0)
}

const directory = realpathSync(mkdtempSync(join(tmpdir(), 'devix-packed-')))
const project = join(directory, 'project')
const production = join(directory, 'production')
try {
  createProject(project)
  assertExportedFilesExist(project)
  await withServer(project, 'dev', async () => {
    await assertPluginRan()
    await assertPageChangesArePublished(project)
  })

  pnpm(project, 'exec', 'devix', 'build')
  deploy(project, production)
  await withServer(production, 'start', async () => {
    await assertPluginRan()
    await assertBuildIsServed()
  })

  writeFileSync(join(production, 'dist/server/node.js'), SLOW_SERVER)
  await withServer(production, 'start', async (server) => {
    assertFails(production, 'start', /Port 4173 is already in use/)
    await assertFinishesPendingRequest(server)
  })

  assertFails(project, 'unknown', /dev, build, start/)
  writeFileSync(join(project, 'devix.config.ts'), `export default { devServer: { port: 'abc' } }\n`)
  assertFails(project, 'dev', /devServer\.port: received 'abc'/)
} finally {
  rmSync(directory, { recursive: true, force: true })
}
