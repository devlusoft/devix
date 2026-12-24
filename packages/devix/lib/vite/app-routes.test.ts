import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { createRouter } from '@solidjs/router'
import { type RouteTreeEntry, buildRouteTree } from 'filesystem-routing'
import { describe, expect, onTestFinished, test } from 'vitest'
import { AppRoutes } from './app-routes'

interface RouteNode {
  path: string
  children?: RouteNode[]
}

function createProject(files: string[]): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-routes-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  for (const file of files) {
    const path = join(root, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, 'export default function Example() {\n  return <p>Example</p>\n}\n')
  }
  return root
}

function toNode({ path, children }: RouteTreeEntry): RouteNode {
  return children ? { path, children: children.map(toNode) } : { path }
}

async function routeTree(files: string[]): Promise<RouteNode[]> {
  const routes = await new AppRoutes(createProject(files)).getRoutes()
  return buildRouteTree(routes).map(toNode)
}

describe('AppRoutes', () => {
  test.each([
    ['app/page.tsx', '/'],
    ['app/products/page.tsx', '/products/'],
    ['app/(site)/about/page.tsx', '/about/'],
    ['app/products/[id]/page.tsx', '/products/:id/'],
    ['app/docs/[...path]/page.tsx', '/docs/*path'],
    ['app/[...path]/page.tsx', '/*path'],
  ])('publishes %s at %s', async (file, path) => {
    expect(await routeTree([file])).toEqual([{ path }])
  })

  test('does not publish the files next to a page', async () => {
    const tree = await routeTree([
      'app/document.tsx',
      'app/products/page.tsx',
      'app/products/product-table.tsx',
      'app/products/home-page.tsx',
    ])

    expect(tree).toEqual([{ path: '/products/' }])
  })

  test('wraps the pages of a folder and its subfolders with their layouts', async () => {
    const tree = await routeTree([
      'app/layout.tsx',
      'app/page.tsx',
      'app/products/layout.tsx',
      'app/products/page.tsx',
      'app/products/new/page.tsx',
    ])

    expect(tree).toEqual([
      {
        path: '',
        children: [
          { path: '/' },
          { path: '/products', children: [{ path: '/' }, { path: '/new/' }] },
        ],
      },
    ])
  })

  test('applies the layout of a group only to the pages of that group', async () => {
    const tree = await routeTree([
      'app/page.tsx',
      'app/(site)/layout.tsx',
      'app/(site)/about/page.tsx',
    ])

    expect(tree).toEqual([{ path: '/' }, { path: '/', children: [{ path: '/about/' }] }])
  })

  test.each([
    ['/products/7', { id: '7' }],
    ['/products/ni%C3%B1o', { id: 'niño' }],
    ['/products/new', {}],
    ['/docs/a/b/c', { path: 'a/b/c' }],
    ['/docs', { path: '' }],
  ])('matches %s inside the layouts of its folders', async (url, params) => {
    const routes = await routeTree([
      'app/docs/[...path]/layout.tsx',
      'app/docs/[...path]/page.tsx',
      'app/products/[id]/layout.tsx',
      'app/products/[id]/page.tsx',
      'app/products/layout.tsx',
      'app/products/new/page.tsx',
    ])

    const page = createRouter({ routes }).match(url).at(-1)

    expect(page?.params).toEqual(params)
  })

  test('does not publish a layout without pages', async () => {
    const tree = await routeTree(['app/page.tsx', 'app/products/layout.tsx'])

    expect(tree).toEqual([{ path: '/' }])
  })

  test('uses a layout once its folder has a page', async () => {
    const root = createProject(['app/products/layout.tsx', 'app/products/new/page.tsx'])
    const page = join(root, 'app/products/new/page.tsx')
    const routes = new AppRoutes(root)
    await routes.getRoutes()

    routes.removeRoute(page)
    expect(await routes.getRoutes()).toEqual([])

    await routes.addRoute(page)
    expect(buildRouteTree(await routes.getRoutes()).map(toNode)).toEqual([
      { path: '/products', children: [{ path: '/new/' }] },
    ])
  })
})
