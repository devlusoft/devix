import { Hydration, createUniqueId, useContext, type Component } from 'solid-js'
import { HydrationScript, getHydrationWriter, useHead, type HeadTag } from '@solidjs/web'
import { WakeBootContext } from './wake-boot'
import { WakeBoundary, wakePropsKey, type WokenProps } from '../shared/wake-boundary'
import type { WakeAssets } from './wake-assets'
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
  when: 'load'
  children: JSX.Element
}

interface InjectedChild {
  devixComponent?: Component<WokenProps>
  devixModuleKey?: string
  devixExport: string
  devixProps?: WokenProps
}

function wakeHeadTags(clientEntry: string, assets: WakeAssets): HeadTag[] {
  return [
    ...assets.styles.map((href): HeadTag => ({ tag: 'link', props: { rel: 'stylesheet', href } })),
    { tag: 'script', props: { type: 'module', src: clientEntry } },
    ...[assets.src, ...assets.modulePreloads].map((href): HeadTag => ({
      tag: 'link',
      props: { rel: 'modulepreload', href },
    })),
  ]
}

export function Wake(props: WakeProps): JSX.Element {
  const id = createUniqueId()
  const boot = useContext(WakeBootContext)
  if (!boot) throw new Error('devix: Wake must render inside the devix document')
  const bootstrap = boot.claimBootstrap()

  const injected = props as WakeProps & InjectedChild
  const Woken = injected.devixComponent
  const moduleKey = injected.devixModuleKey
  const wokenProps = injected.devixProps
  if (!Woken || !moduleKey || !wokenProps) {
    throw new Error(
      'devix: Wake was not rewritten by the devix Vite plugin. Import Wake directly from "@devlusoft/devix" in the file that renders it',
    )
  }
  if (!getHydrationWriter()?.write(wakePropsKey(id), wokenProps)) {
    throw new Error('devix: Wake could not send its props to the client')
  }

  const assets = boot.assetsOf(moduleKey)
  useHead(wakeHeadTags(boot.clientEntry, assets))

  return (
    <devix-wake
      data-id={id}
      data-src={assets.src}
      data-export={injected.devixExport}
      style="display:contents"
    >
      {bootstrap && <HydrationScript />}
      <Hydration id={id}>
        <WakeBoundary>
          <Woken {...wokenProps} />
        </WakeBoundary>
      </Hydration>
    </devix-wake>
  )
}
