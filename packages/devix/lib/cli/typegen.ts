import { writeEnvTypes } from '../vite/env-types'
import { writeRouteTypes } from '../vite/route-types'
import type { CommandResult } from './command'

export function typegen(root: string): CommandResult {
  writeEnvTypes(root)
  return writeRouteTypes(root)
}
