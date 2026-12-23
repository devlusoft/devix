import { expect, test } from 'vitest'
import { runCommand } from './run-command'

test.each([
  ['biuld', 'Unknown command "biuld". Available commands: build'],
  [undefined, 'Missing command. Available commands: build'],
])('rejects %s and lists the available commands', async (name, error) => {
  expect(await runCommand(name, '/project')).toEqual({ ok: false, error })
})
