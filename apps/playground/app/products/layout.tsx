import type { ParentProps } from 'solid-js'
import { Counter } from '../components/counter'

export default function ProductsLayout(props: ParentProps) {
  return (
    <>
      <Counter label="Carrito" start={0} />
      {props.children}
    </>
  )
}
