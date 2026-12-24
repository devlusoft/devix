import type { CommandResult } from './command'

type Command = (root: string) => Promise<CommandResult>

const commands = new Map<string, Command>([
  ['dev', async (root) => (await import('./dev')).dev(root)],
  ['build', async (root) => (await import('./build')).build(root)],
  ['start', async (root) => (await import('./start')).start(root)],
  ['typegen', async (root) => (await import('./typegen')).typegen(root)],
])

export async function runCommand(name: string | undefined, root: string): Promise<CommandResult> {
  const command = name === undefined ? undefined : commands.get(name)
  if (command) return command(root)

  const problem = name === undefined ? 'Missing command' : `Unknown command "${name}"`
  return {
    ok: false,
    error: `${problem}. Available commands: ${[...commands.keys()].join(', ')}`,
  }
}
