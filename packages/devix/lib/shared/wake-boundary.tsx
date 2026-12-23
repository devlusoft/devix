import type { JSX } from '@solidjs/web/jsx-runtime'
import { Errored } from 'solid-js'

export type WokenProps = Record<string, unknown>

export function wakePropsKey(id: string): string {
  return `devix:${id}`
}

export function WakeBoundary(props: { children: JSX.Element }): JSX.Element {
  return <Errored fallback={logWakeError}>{props.children}</Errored>
}

function logWakeError(error: () => unknown): null {
  console.error(error())
  return null
}
