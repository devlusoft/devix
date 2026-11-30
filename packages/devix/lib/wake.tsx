import { Hydration, createUniqueId } from 'solid-js'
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

  return (
    <devix-wake data-id={id} style="display:contents">
      <Hydration id={id}>{props.children}</Hydration>
    </devix-wake>
  )
}
