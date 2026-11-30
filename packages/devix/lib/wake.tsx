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

export function Wake(props: WakeProps): JSX.Element {
  const id = createUniqueId()
  const boot = useContext(WakeBootContext)
  const bootstrap = boot.claimBootstrap()

  useHead({
    tag: 'script',
    props: {
      type: 'module',
      src: boot.clientEntry,
    },
  })

  return (
    <devix-wake data-id={id} style="display:contents">
      {bootstrap && <HydrationScript/>}
      <Hydration id={id}>{props.children}</Hydration>
    </devix-wake>
  )
}
