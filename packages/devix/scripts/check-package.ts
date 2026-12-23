import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { cpSync, existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import devix from '../package.json' with { type: 'json' }

interface BuiltServer {
  handleRequest: (request: Request) => Promise<Response>
}

const PACKAGE_ROOT = fileURLToPath(new URL('../', import.meta.url))
const PLAYGROUND = fileURLToPath(new URL('../../../apps/playground/', import.meta.url))

function pnpm(cwd: string, ...args: string[]): void {
  execFileSync('pnpm', args, { cwd, stdio: 'inherit' })
}

function installPackedDevix(project: string): void {
  const tarball = join(project, 'devix.tgz')
  const peers = Object.entries(devix.peerDependencies).map(
    ([name, version]) => `${name}@${version}`,
  )

  pnpm(PACKAGE_ROOT, 'pack', '--out', tarball)
  writeFileSync(
    join(project, 'package.json'),
    JSON.stringify({ name: 'packed-devix', private: true, type: 'module' }),
  )
  pnpm(project, 'add', '--save-exact', './devix.tgz', ...peers)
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

function buildPlayground(project: string): void {
  cpSync(join(PLAYGROUND, 'app'), join(project, 'app'), { recursive: true })
  cpSync(join(PLAYGROUND, 'devix.config.ts'), join(project, 'devix.config.ts'))
  pnpm(project, 'exec', 'devix', 'build')
}

async function requestHome(project: string): Promise<Response> {
  const serverUrl = pathToFileURL(join(project, 'dist/server/server.js')).href
  const server = (await import(serverUrl)) as BuiltServer
  return server.handleRequest(new Request('http://example.com/'))
}

const project = realpathSync(mkdtempSync(join(tmpdir(), 'devix-packed-')))
try {
  installPackedDevix(project)
  assertExportedFilesExist(project)
  buildPlayground(project)

  const response = await requestHome(project)
  assert.equal(response.status, 200)
  assert.match(await response.text(), /Peras: 10/)
} finally {
  rmSync(project, { recursive: true, force: true })
}
