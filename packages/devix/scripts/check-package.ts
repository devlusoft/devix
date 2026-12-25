import assert from 'node:assert/strict'
import { type ChildProcess, execFileSync, spawn, spawnSync } from 'node:child_process'
import { once } from 'node:events'
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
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
const COMMAND_TIMEOUT_MS = 60_000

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

const ENV = `const url = {
  '~standard': {
    validate: (value) =>
      URL.canParse(value) ? { value } : { issues: [{ message: 'Invalid URL: ' + value }] },
  },
}

const text = {
  '~standard': {
    validate: (value) => (value ? { value } : { issues: [{ message: 'Invalid text: ' + value }] }),
  },
}

export default {
  server: { DATABASE_URL: url },
  client: { PUBLIC_APP_NAME: text },
}
`

const ENV_THAT_THROWS = `if (process.env.DATABASE_URL) throw new Error(process.env.DATABASE_URL)
${ENV}`

const ENV_WITH_GETTER = ENV.replace(
  'server: { DATABASE_URL: url }',
  'get server() { throw new Error(process.env.DATABASE_URL) }',
)

const PLAYGROUND_PAGE_WITH_ENV = 'app/(site)/contact'
const APP_NAME = 'Tienda de ejemplo'
const SECRET = 'example-secret'
const DATABASE_URL = `https://example.com/${SECRET}`

const PAGE_WITH_CLIENT_ENV = `import { env } from 'virtual:solid-env/client'

export default function ExamplePage() {
  return <h1>{env.PUBLIC_APP_NAME}</h1>
}
`

const PAGE_WITH_SERVER_ENV = `import { env } from 'virtual:solid-env/server'

export default function ExamplePage() {
  return <h1>{env.DATABASE_URL}</h1>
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
  rmSync(join(project, PLAYGROUND_PAGE_WITH_ENV), { recursive: true })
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

function runDevix(project: string, command: string, variables: NodeJS.ProcessEnv = {}) {
  const executable = join(project, 'node_modules', devix.name, 'bin/devix.js')
  return spawnSync(process.execPath, [executable, command], {
    cwd: project,
    env: { ...process.env, HOST, PORT, ...variables },
    encoding: 'utf8',
    timeout: COMMAND_TIMEOUT_MS,
  })
}

function assertFails(
  project: string,
  command: string,
  message: RegExp,
  variables?: NodeJS.ProcessEnv,
): void {
  const { status, stdout, stderr } = runDevix(project, command, variables)

  assert.equal(status, 1, `devix ${command} did not exit with code 1`)
  assert.match(stderr, message)
  assert.ok(!`${stdout}${stderr}`.includes(SECRET), `devix ${command} printed a secret value`)
}

function readBuild(project: string): string {
  const dist = join(project, 'dist')
  return readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => readFileSync(join(entry.parentPath, entry.name), 'utf8'))
    .join('\n')
}

function assertBuildHidesSecret(project: string, variables: NodeJS.ProcessEnv): string {
  const { status, stdout, stderr } = runDevix(project, 'build', variables)
  const output = `${stdout}\n${stderr}`

  assert.equal(status, 0, output)
  assert.ok(!output.includes(SECRET), 'devix build printed the value of DATABASE_URL')
  const files = readBuild(project)
  assert.ok(files.includes(APP_NAME), 'dist does not contain the value of PUBLIC_APP_NAME')
  assert.ok(!files.includes(SECRET), 'dist contains the value of DATABASE_URL')
  return output
}

function assertBuildReadsLocalEnv(project: string): void {
  const localEnv = join(project, '.env.local')
  writeFileSync(localEnv, `PUBLIC_APP_NAME=${APP_NAME}\nDATABASE_URL=${DATABASE_URL}\n`)
  assertBuildHidesSecret(project, { PUBLIC_APP_NAME: undefined, DATABASE_URL: undefined })
  rmSync(localEnv)
}

async function assertLoadErrorIsHidden(project: string): Promise<void> {
  const envFile = join(project, 'env.ts')
  const message = /env\.ts could not be loaded/
  const variables = { PUBLIC_APP_NAME: APP_NAME, DATABASE_URL: SECRET }
  writeFileSync(envFile, ENV_THAT_THROWS)

  assertBuildHidesSecret(project, { ...variables, DATABASE_URL: undefined })
  assertFails(project, 'start', message, variables)
  assertFails(project, 'build', message, variables)

  const checkPage = async (_server: ChildProcess, readOutput: () => string) => {
    const html = await waitForPage(ORIGIN, 500, message)
    assert.ok(!`${html}${readOutput()}`.includes(SECRET), 'devix dev shows the hidden error')
  }
  await withServer(project, 'dev', checkPage, variables)

  writeFileSync(envFile, ENV_WITH_GETTER)
  assertFails(project, 'build', message, variables)
  writeFileSync(envFile, ENV)
}

async function assertStarts(project: string, variables: NodeJS.ProcessEnv): Promise<void> {
  const checkPage = async () => {
    await waitForPage(`${ORIGIN}/example`, 200, new RegExp(APP_NAME))
  }
  await withServer(project, 'start', checkPage, variables)
}

async function assertDevRecovers(project: string): Promise<void> {
  const envFile = join(project, 'env.ts')
  const localEnv = join(project, '.env.local')
  const examplePage = `${ORIGIN}/example`
  const writeVariables = (appName: string, databaseUrl: string) =>
    writeFileSync(
      localEnv,
      `PORT=${PORT}\nPUBLIC_APP_NAME=${appName}\nDATABASE_URL=${databaseUrl}\n`,
    )

  const assertPage = async (url: string, status: number, content: RegExp) => {
    const html = await waitForPage(url, status, content)
    assert.ok(!html.includes(SECRET), `${url} shows the value of DATABASE_URL`)
  }

  const checkRecovery = async (_server: ChildProcess, readOutput: () => string) => {
    await assertPage(examplePage, 500, /DATABASE_URL: is not valid/)
    await assertPage(ORIGIN, 500, /DATABASE_URL: is not valid/)

    writeVariables(APP_NAME, DATABASE_URL)
    await assertPage(examplePage, 200, new RegExp(APP_NAME))

    writeVariables('Otra tienda', DATABASE_URL)
    await assertPage(examplePage, 200, /Otra tienda/)

    rmSync(localEnv)
    await assertPage(ORIGIN, 500, /PUBLIC_APP_NAME: is missing/)

    rmSync(envFile)
    await assertPage(ORIGIN, 200, /Manzanas: 0/)

    writeVariables(APP_NAME, DATABASE_URL)
    writeFileSync(envFile, ENV)
    await assertPage(examplePage, 200, new RegExp(APP_NAME))

    assert.match(readOutput(), /DATABASE_URL: is not valid/)
    assert.ok(!readOutput().includes(SECRET), 'devix dev printed the value of DATABASE_URL')
  }

  writeVariables(APP_NAME, SECRET)
  await withServer(project, 'dev', checkRecovery, {
    PORT: undefined,
    PUBLIC_APP_NAME: undefined,
    DATABASE_URL: undefined,
  })
  rmSync(localEnv)
}

async function assertStartValidatesEnv(project: string): Promise<void> {
  const localEnv = join(project, '.env.local')
  const missing = { DATABASE_URL: undefined }
  const invalid = { DATABASE_URL: SECRET }
  const valid = { DATABASE_URL }

  assertFails(project, 'start', /DATABASE_URL: is missing/, missing)
  assertFails(project, 'start', /DATABASE_URL: is not valid/, invalid)
  await assertStarts(project, valid)

  writeFileSync(localEnv, `DATABASE_URL=${DATABASE_URL}\n`)
  await assertStarts(project, missing)
  assertFails(project, 'start', /DATABASE_URL: is not valid/, invalid)

  writeFileSync(localEnv, `DATABASE_URL=${SECRET}\n`)
  await assertStarts(project, valid)

  writeFileSync(localEnv, `HOST=${HOST}\nPORT=${PORT}\nDATABASE_URL=${DATABASE_URL}\n`)
  const checkAddress = async (_server: ChildProcess, readOutput: () => string) => {
    await waitForPage(`${ORIGIN}/example`, 200, new RegExp(APP_NAME))
    assert.ok(readOutput().includes(`Listening on port ${PORT} at ${HOST}`))
  }
  await withServer(project, 'start', checkAddress, {
    HOST: undefined,
    PORT: undefined,
    DATABASE_URL: undefined,
  })
  rmSync(localEnv)
}

async function assertEnvIsValidated(project: string): Promise<void> {
  const envFile = join(project, 'env.ts')
  const page = join(project, 'app/example/page.tsx')
  mkdirSync(dirname(page))
  writeFileSync(envFile, ENV)
  writeFileSync(page, PAGE_WITH_CLIENT_ENV)

  assertFails(project, 'build', /PUBLIC_APP_NAME: is missing/, { PUBLIC_APP_NAME: undefined })
  const output = assertBuildHidesSecret(project, {
    PUBLIC_APP_NAME: APP_NAME,
    DATABASE_URL: SECRET,
  })
  assert.match(output, /DATABASE_URL: is not valid/)
  assertBuildReadsLocalEnv(project)
  await assertStartValidatesEnv(project)
  await assertDevRecovers(project)
  await assertLoadErrorIsHidden(project)

  writeFileSync(page, PAGE_WITH_SERVER_ENV)
  assertFails(project, 'build', /app\/example\/page\.tsx/, {
    PUBLIC_APP_NAME: APP_NAME,
    DATABASE_URL,
  })

  writeFileSync(page, PAGE_WITH_CLIENT_ENV)
  writeFileSync(envFile, ENV.replace('PUBLIC_APP_NAME', 'VITE_APP_NAME'))
  assertFails(project, 'build', /VITE_APP_NAME.*PUBLIC_/, { VITE_APP_NAME: APP_NAME })

  rmSync(envFile)
  rmSync(dirname(page), { recursive: true })
}

async function withServer(
  project: string,
  command: 'dev' | 'start',
  check: (server: ChildProcess, readOutput: () => string) => Promise<void>,
  variables: NodeJS.ProcessEnv = {},
): Promise<void> {
  const executable = join(project, 'node_modules', devix.name, 'bin/devix.js')
  await assert.rejects(fetch(ORIGIN, { method: 'HEAD' }), `${ORIGIN} is already in use`)
  const server = spawn(process.execPath, [executable, command], {
    cwd: project,
    env: { ...process.env, HOST, PORT, ...variables },
    stdio: ['ignore', 'pipe', 'pipe'],
  })
  let output = ''
  for (const stream of [server.stdout, server.stderr]) {
    stream.setEncoding('utf8').on('data', (text: string) => {
      output += text
      process.stdout.write(text)
    })
  }

  try {
    await waitUntilListening()
    await check(server, () => output)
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

async function fetchPage(url: string): Promise<{ status: number; html: string } | undefined> {
  try {
    const response = await fetch(url)
    return { status: response.status, html: await response.text() }
  } catch {
    return undefined
  }
}

async function waitForPage(url: string, status: number, content: RegExp): Promise<string> {
  let received = ''
  for (let attempt = 0; attempt < 100; attempt++) {
    const page = await fetchPage(url)
    if (page?.status === status && content.test(page.html)) return page.html
    received = page ? `${page.status}\n${page.html}` : 'no response'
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

  await assertEnvIsValidated(project)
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
