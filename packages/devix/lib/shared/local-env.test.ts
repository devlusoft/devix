import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, onTestFinished, test } from 'vitest'
import { createLocalEnv } from './local-env'

function createProject(variables?: string): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-env-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  if (variables !== undefined) writeVariables(root, variables)
  return root
}

function writeVariables(root: string, variables: string): void {
  writeFileSync(join(root, '.env.local'), variables)
}

describe('createLocalEnv', () => {
  test('adds the variables of .env.local to the environment', () => {
    const environment = { HOME: '/home/example' }

    createLocalEnv(createProject('PORT=4000\n'), environment).load()

    expect(environment).toEqual({ HOME: '/home/example', PORT: '4000' })
  })

  test('keeps the environment as it is when the project has no .env.local', () => {
    const environment = { PORT: '4000' }

    createLocalEnv(createProject(), environment).load()

    expect(environment).toEqual({ PORT: '4000' })
  })

  test.each(['5000', ''])('a variable already set to "%s" wins over the file', (port) => {
    const environment = { PORT: port }

    createLocalEnv(createProject('PORT=4000\n'), environment).load()

    expect(environment).toEqual({ PORT: port })
  })

  test('keeps a value with $ as it is written', () => {
    const environment: NodeJS.ProcessEnv = { word: 'expanded' }

    createLocalEnv(createProject('PASSWORD=pa$word\n'), environment).load()

    expect(environment.PASSWORD).toBe('pa$word')
  })

  test('loading again applies the changes made to the file', () => {
    const root = createProject('CHANGED=before\nREMOVED=before\n')
    const environment = {}
    const localEnv = createLocalEnv(root, environment)
    localEnv.load()

    writeVariables(root, 'CHANGED=after\nADDED=after\n')
    localEnv.load()

    expect(environment).toEqual({ CHANGED: 'after', ADDED: 'after' })
  })

  test('loading again keeps the variables that were already in the environment', () => {
    const root = createProject('PORT=4000\n')
    const environment = { PORT: '5000' }
    const localEnv = createLocalEnv(root, environment)
    localEnv.load()

    writeVariables(root, 'PORT=6000\n')
    localEnv.load()

    expect(environment).toEqual({ PORT: '5000' })
  })
})
