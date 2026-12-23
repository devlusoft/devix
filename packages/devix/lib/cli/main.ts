import { runCommand } from './run-command'

try {
  const result = await runCommand(process.argv[2], process.cwd())
  if (!result.ok) {
    console.error(result.error)
    process.exitCode = 1
  }
} catch (error: unknown) {
  console.error(error)
  process.exitCode = 1
}
