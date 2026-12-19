import { lazy, type Component } from 'solid-js'
import { hydrate, takeHydrationValue } from '@solidjs/web'
import { wakePropsKey, type WokenProps } from 'virtual:devix/wake-boot'

type WakeModule = Record<string, Component<WokenProps>>

function takeWokenProps(id: string): WokenProps {
  const taken = takeHydrationValue<WokenProps>(wakePropsKey(id))
  if (taken?.status !== 'resolved') throw new Error(`devix: Wake ${id} has no props from the server`)
  return taken.value
}

function hydrateWake(element: HTMLElement): void {
  const { id, src, export: exportName } = element.dataset
  if (!id || !src || !exportName) return

  const props = takeWokenProps(id)

  const load = (): Promise<WakeModule> => import(/* @vite-ignore */ src)
  const WokenComponent = lazy(load, { export: exportName })

  hydrate(() => <WokenComponent {...props}/>, element, { renderId: id })
}

for (const element of document.querySelectorAll<HTMLElement>('devix-wake')) {
  try {
    hydrateWake(element)
  } catch (error: unknown) {
    console.error(error)
  }
}
