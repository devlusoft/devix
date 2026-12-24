import type { JSX } from '@solidjs/web/jsx-runtime'

interface WakeProps {
  when: 'load'
  children: JSX.Element
}

export function Wake(props: WakeProps): JSX.Element {
  return props.children
}
