import type { Component } from 'solid-js'
import { hydrate, takeHydrationValue } from '@solidjs/web'
import { WakeBoundary, wakePropsKey, type WokenProps } from 'virtual:devix/wake-boundary'

type WakeModule = Partial<Record<string, Component<WokenProps>>>

function takeWokenProps(id: string): WokenProps {
  const taken = takeHydrationValue<WokenProps>(wakePropsKey(id))
  if (taken?.status !== 'resolved')
    throw new Error(`devix: Wake ${id} has no props from the server`)
  return taken.value
}

async function loadWokenComponent(src: string, exportName: string): Promise<Component<WokenProps>> {
  const module: WakeModule = (await import(/* @vite-ignore */ src)) as WakeModule
  const component = module[exportName]
  if (!component) throw new Error(`devix: ${src} does not export ${exportName}`)
  return component
}

async function wakeUp(element: HTMLElement): Promise<void> {
  const { id, src, export: exportName } = element.dataset
  if (!id || !src || !exportName)
    throw new Error('devix: <devix-wake> is missing data-id, data-src or data-export')

  const props = takeWokenProps(id)
  const WokenComponent = await loadWokenComponent(src, exportName)
  hydrate(
    () => (
      <WakeBoundary>
        <WokenComponent {...props} />
      </WakeBoundary>
    ),
    element,
    { renderId: id },
  )
}

for (const element of document.querySelectorAll<HTMLElement>('devix-wake')) {
  wakeUp(element).catch((error: unknown) => console.error(error))
}
