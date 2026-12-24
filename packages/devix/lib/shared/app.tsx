import { type RouteDefinition, createRouter, useLocation } from '@solidjs/router'
import { fileRoutes } from '@solidjs/router/fs'
import { httpStatus, isServer } from '@solidjs/web'
import type { JSX } from '@solidjs/web/jsx-runtime'
import { isHydrating, onSettled } from 'solid-js'
import { pageRoutes } from 'virtual:devix/routes'

function LoadFromServer(): JSX.Element {
  const location = useLocation()
  onSettled(() => {
    window.location.assign(`${location.pathname}${location.search}${location.hash}`)
  })
  return null
}

function NotFound(): JSX.Element {
  httpStatus(404)
  return isServer || isHydrating() ? <h1>404 | Not Found</h1> : <LoadFromServer />
}

const routes: RouteDefinition[] = [...fileRoutes(pageRoutes), { path: '*', component: NotFound }]
const Router = createRouter({ routes, base: import.meta.env.BASE_URL })

export default function App(): JSX.Element {
  return <Router />
}
