import { createContext } from 'solid-js'
import { resolveWakeAssets, type ClientManifest, type WakeAssets } from './wake-assets'

export interface WakeBoot {
  clientEntry: string
  claimBootstrap: () => boolean
  assetsOf: (moduleKey: string) => WakeAssets
}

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
