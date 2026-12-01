import { Hydration, createUniqueId, useContext } from 'solid-js'
import { HydrationScript, useHead } from '@solidjs/web'
import { WakeBootContext } from './wake-boot'
import type { JSX } from '@solidjs/web/jsx-runtime'

declare module '@solidjs/web/jsx-runtime' {
  namespace JSX {
    import HTMLAttributes = JSX.HTMLAttributes

    interface IntrinsicElements {
      'devix-wake': HTMLAttributes<HTMLElement>
    }
  }
}

interface WakeProps {
  when: 'load',
  children: JSX.Element
}

interface InjectedModule {
  devixComponent?: { moduleUrl?: string }
  devixExport?: string
}

export function Wake(props: WakeProps): JSX.Element {
  const id = createUniqueId()
  const boot = useContext(WakeBootContext)
  if (!boot) throw new Error('devix: Wake must render inside the devix document')
  const bootstrap = boot.claimBootstrap()

  const injected = props as WakeProps & InjectedModule
  const moduleUrl = injected.devixComponent?.moduleUrl

  useHead({
    tag: 'script',
    props: {
      type: 'module',
      src: boot.clientEntry,
    },
  })

  return (
    <devix-wake data-id={id}
                data-src={moduleUrl}
                data-export={injected.devixExport}
                style="display:contents">
      {bootstrap && <HydrationScript/>}
      <Hydration id={id}>{props.children}</Hydration>
    </devix-wake>
  )
}
