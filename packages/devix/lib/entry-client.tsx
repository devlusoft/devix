import { lazy, type Component } from 'solid-js'
import { hydrate } from '@solidjs/web'

type WakeModule = Record<string, Component>

function hydrateWake(element: HTMLElement): void {
  const { id, src, export: exportName } = element.dataset
  if (!id || !src || !exportName) return

  const load = (): Promise<WakeModule> => import(/* @vite-ignore */ src)
  const WokenComponent = lazy(load, { export: exportName })

  hydrate(() => <WokenComponent/>, element, { renderId: id })
}

for (const element of document.querySelectorAll<HTMLElement>('devix-wake')) {
  hydrateWake(element)
}
