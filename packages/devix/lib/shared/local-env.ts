import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { parseEnv } from 'node:util'

export const LOCAL_ENV_FILE = '.env.local'

export interface LocalEnv {
  load: () => void
}

function readVariables(file: string): NodeJS.Dict<string> {
  return existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {}
}

export function createLocalEnv(root: string, environment: NodeJS.ProcessEnv): LocalEnv {
  const file = join(root, LOCAL_ENV_FILE)
  const loadedNames = new Set<string>()

  function load(): void {
    const variables = readVariables(file)

    for (const name of loadedNames) delete environment[name]
    loadedNames.clear()

    for (const [name, value] of Object.entries(variables)) {
      if (name in environment) continue
      environment[name] = value
      loadedNames.add(name)
    }
  }

  return { load }
}
