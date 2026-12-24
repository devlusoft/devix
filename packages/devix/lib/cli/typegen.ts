import { writeRouteTypes } from '../vite/route-types'
import type { CommandResult } from './command'

export function typegen(root: string): CommandResult {
  return writeRouteTypes(root)
}
