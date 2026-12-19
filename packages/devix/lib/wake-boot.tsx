import { createContext } from 'solid-js'

export interface WakeBoot {
  clientEntry: string
  claimBootstrap: () => boolean
}

export type WokenProps = Record<string, unknown>

export const WakeBootContext = createContext<WakeBoot>()

export function createWakeBoot(clientEntry: string): WakeBoot {
  let bootstrapped = false
  return {
    clientEntry,
    claimBootstrap() {
      if (bootstrapped) return false
      bootstrapped = true
      return true
    },
  }
}

export function wakePropsKey(id: string): string {
  return `devix:${id}`
}
