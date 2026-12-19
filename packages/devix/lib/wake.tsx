import { Hydration, createUniqueId, useContext, type Component } from 'solid-js'
import { HydrationScript, getHydrationWriter, useHead } from '@solidjs/web'
import { WakeBootContext, wakeBoundaryHydrationId, wakePropsKey, type WokenProps } from './wake-boot'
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

interface InjectedChild {
  devixComponent?: Component<WokenProps> & { moduleUrl?: string }
  devixExport: string
  devixProps?: WokenProps
}

export function Wake(props: WakeProps): JSX.Element {
  const id = createUniqueId()
  const boot = useContext(WakeBootContext)
  if (!boot) throw new Error('devix: Wake must render inside the devix document')
  const bootstrap = boot.claimBootstrap()

  const injected = props as WakeProps & InjectedChild
  const Woken = injected.devixComponent
  const wokenProps = injected.devixProps
  if (!Woken || !wokenProps) {
    throw new Error('devix: Wake was not rewritten by the devix Vite plugin. Import Wake directly from "@devlusoft/devix" in the file that renders it')
  }
  if (!getHydrationWriter()?.write(wakePropsKey(id), wokenProps)) {
    throw new Error('devix: Wake could not send its props to the client')
  }

  useHead({
    tag: 'script',
    props: {
      type: 'module',
      src: boot.clientEntry,
    },
  })

  return (
    <devix-wake data-id={id}
                data-src={Woken.moduleUrl}
                data-export={injected.devixExport}
                style="display:contents">
      {bootstrap && <HydrationScript/>}
      <Hydration id={wakeBoundaryHydrationId(id)}><Woken {...wokenProps}/></Hydration>
    </devix-wake>
  )
}
