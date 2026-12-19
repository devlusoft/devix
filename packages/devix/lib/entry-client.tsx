import type { Component } from 'solid-js'
import { hydrate, takeHydrationValue } from '@solidjs/web'
import { WakeBoundary, wakePropsKey, type WokenProps } from 'virtual:devix/wake-boot'

type WakeModule = Partial<Record<string, Component<WokenProps>>>

interface PreparedWake {
  element: HTMLElement
  id: string
  component: Component<WokenProps>
  props: WokenProps
}

function takeWokenProps(id: string): WokenProps {
  const taken = takeHydrationValue<WokenProps>(wakePropsKey(id))
  if (taken?.status !== 'resolved') throw new Error(`devix: Wake ${id} has no props from the server`)
  return taken.value
}

async function loadWokenComponent(src: string, exportName: string): Promise<Component<WokenProps>> {
  const module: WakeModule = await import(/* @vite-ignore */ src)
  const component = module[exportName]
  if (!component) throw new Error(`devix: ${src} does not export ${exportName}`)
  return component
}

async function prepareWake(element: HTMLElement): Promise<PreparedWake> {
  const { id, src, export: exportName } = element.dataset
  if (!id || !src || !exportName) throw new Error('devix: <devix-wake> is missing data-id, data-src or data-export')

  const props = takeWokenProps(id)
  const component = await loadWokenComponent(src, exportName)
  return { element, id, component, props }
}

function hydratePreparedWake({ element, id, component: WokenComponent, props }: PreparedWake): void {
  hydrate(() => (
    <WakeBoundary>
      <WokenComponent {...props}/>
    </WakeBoundary>
  ), element, { renderId: id })
}

async function hydrateWakes(): Promise<void> {
  const elements = [...document.querySelectorAll<HTMLElement>('devix-wake')]
  const results = await Promise.allSettled(elements.map(prepareWake))
  for (const result of results) {
    if (result.status === 'rejected') {
      console.error(result.reason)
      continue
    }
    try {
      hydratePreparedWake(result.value)
    } catch (error: unknown) {
      console.error(error)
    }
  }
}

void hydrateWakes()
