import { paths } from '@devlusoft/devix/routes'
import type { ParentProps } from 'solid-js'

export default function RootLayout(props: ParentProps) {
  return (
    <>
      <nav aria-label="Principal">
        <a href={paths()}>Inicio</a> <a href={paths.products}>Productos</a>{' '}
        <a href={paths.docs}>Documentos</a> <a href={paths.about}>Acerca de</a>
      </nav>
      <main>{props.children}</main>
    </>
  )
}
