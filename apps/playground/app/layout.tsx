import type { ParentProps } from 'solid-js'

export default function RootLayout(props: ParentProps) {
  return (
    <>
      <nav aria-label="Principal">
        <a href="/">Inicio</a> <a href="/products">Productos</a> <a href="/docs">Documentos</a>{' '}
        <a href="/about">Acerca de</a>
      </nav>
      <main>{props.children}</main>
    </>
  )
}
