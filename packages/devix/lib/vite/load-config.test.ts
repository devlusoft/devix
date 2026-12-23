import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, onTestFinished, test } from 'vitest'
import { loadConfig } from './load-config'

function createProject(): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-config-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  return root
}

function createProjectWithConfig(source: string): string {
  const root = createProject()
  writeFileSync(join(root, 'devix.config.ts'), source)
  return root
}

describe('loadConfig', () => {
  test('uses the defaults when the project has no config file', async () => {
    expect(await loadConfig(createProject())).toEqual({
      ok: true,
      value: { devServer: { port: 3000 }, vite: {} },
    })
  })

  test('reads the default export of devix.config.ts', async () => {
    const root = createProjectWithConfig(
      'const port: number = 4000\nexport default { devServer: { port } }\n',
    )

    expect(await loadConfig(root)).toMatchObject({
      ok: true,
      value: { devServer: { port: 4000 } },
    })
  })

  test('names the file when its config is invalid', async () => {
    const root = createProjectWithConfig("export default { devServer: { port: 'abc' } }\n")

    expect(await loadConfig(root)).toEqual({
      ok: false,
      error:
        "Invalid devix.config.ts\ndevServer.port: received 'abc', expected an integer from 1 to 65535",
    })
  })
})
