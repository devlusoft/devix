import { runCommand } from './run-command'

try {
  const result = await runCommand(process.argv[2], process.cwd())
  if (!result.ok) {
    console.error(result.error)
    process.exit(1)
  }
} catch (error: unknown) {
  console.error(error)
  process.exit(1)
}
