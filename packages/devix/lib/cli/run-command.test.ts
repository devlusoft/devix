import { expect, test } from 'vitest'
import { runCommand } from './run-command'

test.each([
  ['biuld', 'Unknown command "biuld". Available commands: dev, build, start, typegen'],
  [undefined, 'Missing command. Available commands: dev, build, start, typegen'],
])('rejects %s and lists the available commands', async (name, error) => {
  expect(await runCommand(name, '/project')).toEqual({ ok: false, error })
})
