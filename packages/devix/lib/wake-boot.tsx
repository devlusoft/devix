import { Errored, createContext } from 'solid-js'
import type { JSX } from '@solidjs/web/jsx-runtime'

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

function logWakeError(error: () => unknown): null {
  console.error(error())
  return null
}

export function WakeBoundary(props: { children: JSX.Element }): JSX.Element {
  return <Errored fallback={logWakeError}>{props.children}</Errored>
}

export function wakeBoundaryHydrationId(id: string): string {
  return `${id}0`
}
