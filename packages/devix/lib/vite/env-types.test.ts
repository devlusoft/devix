import { existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import ts from 'typescript'
import { describe, expect, onTestFinished, test } from 'vitest'
import { writeEnvTypes } from './env-types'

const TYPE_CHECK_TIMEOUT_MS = 30_000

const SCHEMA = `interface Schema<Output> {
  '~standard': {
    validate: (value: unknown) => { value: Output }
    types?: { input: unknown; output: Output } | undefined
  }
}

declare function schema<Output>(): Schema<Output>
`

const ENV = `${SCHEMA}
export default {
  server: { DATABASE_URL: schema<string>(), POOL_SIZE: schema<number>() },
  client: { PUBLIC_APP_NAME: schema<string>() },
}
`

const ENV_WITHOUT_SERVER = `${SCHEMA}
export default { client: { PUBLIC_APP_NAME: schema<string>() } }
`

function createProject(env: string): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-env-types-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  writeFileSync(join(root, 'env.ts'), env)
  return root
}

function typeErrors(env: string, usage: string): string[] {
  const root = createProject(env)
  const usageFile = join(root, 'usage.ts')
  writeEnvTypes(root)
  writeFileSync(usageFile, usage)

  const program = ts.createProgram([usageFile, join(root, '.devix/env.d.ts')], {
    strict: true,
    noEmit: true,
    target: ts.ScriptTarget.ESNext,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    types: [],
  })
  return ts
    .getPreEmitDiagnostics(program)
    .map(({ messageText }) => ts.flattenDiagnosticMessageText(messageText, '\n'))
}

describe('writeEnvTypes', { timeout: TYPE_CHECK_TIMEOUT_MS }, () => {
  test('types each variable with the output of its schema', () => {
    const errors = typeErrors(
      ENV,
      `import { env as client } from 'virtual:solid-env/client'
import { env as server } from 'virtual:solid-env/server'

export const url: string = server.DATABASE_URL
export const poolSize: number = server.POOL_SIZE
export const names: string[] = [server.PUBLIC_APP_NAME, client.PUBLIC_APP_NAME]
`,
    )

    expect(errors).toEqual([])
  })

  test.each([
    ['client', 'MISSING'],
    ['server', 'MISSING'],
    ['client', 'DATABASE_URL'],
  ])('virtual:solid-env/%s rejects %s', (side, name) => {
    const errors = typeErrors(
      ENV,
      `import { env } from 'virtual:solid-env/${side}'\n\nexport const value: unknown = env.${name}\n`,
    )

    expect(errors).toEqual([expect.stringContaining(`Property '${name}' does not exist`)])
  })

  test('rejects a value used with another type', () => {
    const errors = typeErrors(
      ENV,
      `import { env } from 'virtual:solid-env/server'\n\nexport const size: string = env.POOL_SIZE\n`,
    )

    expect(errors).toEqual(["Type 'number' is not assignable to type 'string'."])
  })

  test('accepts an env.ts with a single group', () => {
    const errors = typeErrors(
      ENV_WITHOUT_SERVER,
      `import { env } from 'virtual:solid-env/server'\n\nexport const name: string = env.PUBLIC_APP_NAME\n`,
    )

    expect(errors).toEqual([])
  })

  test('removes the types when the project no longer has env.ts', () => {
    const root = createProject(ENV)
    writeEnvTypes(root)
    expect(existsSync(join(root, '.devix/env.d.ts'))).toBe(true)

    rmSync(join(root, 'env.ts'))
    writeEnvTypes(root)

    expect(existsSync(join(root, '.devix/env.d.ts'))).toBe(false)
  })
})
