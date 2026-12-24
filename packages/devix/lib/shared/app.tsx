import { type RouteSectionProps, createRouter } from '@solidjs/router'
import { fileRoutes } from '@solidjs/router/fs'
import { httpStatus, isServer } from '@solidjs/web'
import type { JSX } from '@solidjs/web/jsx-runtime'
import { Show, isHydrating, onSettled } from 'solid-js'
import { pageRoutes } from 'virtual:devix/routes'

const Router = createRouter({
  routes: fileRoutes(pageRoutes),
  base: import.meta.env.BASE_URL,
})

function hasPage(pathname: string): boolean {
  return Router.match(`http://localhost${pathname}`).length > 0
}

function LoadFromServer(): JSX.Element {
  onSettled(() => window.location.reload())
  return null
}

function NotFound(): JSX.Element {
  httpStatus(404)
  return isServer || isHydrating() ? <h1>404 | Not Found</h1> : <LoadFromServer />
}

function CurrentPage(props: RouteSectionProps): JSX.Element {
  return (
    <Show when={hasPage(props.location.pathname)} fallback={<NotFound />}>
      {props.children}
    </Show>
  )
}

export default function App(): JSX.Element {
  return <Router>{CurrentPage}</Router>
}
