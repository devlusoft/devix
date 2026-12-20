import { Errored, createContext } from 'solid-js'
import type { JSX } from '@solidjs/web/jsx-runtime'
import { resolveWakeAssets, type ClientManifest, type WakeAssets } from './wake-assets'

export interface WakeBoot {
  clientEntry: string
  claimBootstrap: () => boolean
  assetsOf: (moduleKey: string) => WakeAssets
}

export type WokenProps = Record<string, unknown>

export const WakeBootContext = createContext<WakeBoot>()

export function createWakeBoot(clientEntry: string, manifest: ClientManifest): WakeBoot {
  let bootstrapped = false
  return {
    clientEntry,
    claimBootstrap() {
      if (bootstrapped) return false
      bootstrapped = true
      return true
    },
    assetsOf(moduleKey) {
      return resolveWakeAssets(manifest, moduleKey)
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
