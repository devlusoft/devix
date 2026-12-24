import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, onTestFinished, test } from 'vitest'
import { routeTypes, writeRouteTypes } from './route-types'

const COMPONENT = 'export default function Example() {\n  return <p>Example</p>\n}\n'

function createProject(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-route-types-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  for (const [file, source] of Object.entries(files)) {
    const path = join(root, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, source)
  }
  return root
}

describe('routeTypes', () => {
  test.each([
    ['app/page.tsx', 'PagePath'],
    ['app/(site)/about/page.tsx', '{ "about": PagePath }'],
    ['app/users/[id]/page.tsx', '{ "users": ((value: string | number) => PagePath) }'],
    [
      'app/docs/[...path]/page.tsx',
      '{ "docs": PagePath & ((value: string | number) => PagePath) }',
    ],
    [
      'app/users/[id]/edit/page.tsx',
      '{ "users": ((value: string | number) => { "edit": PagePath }) }',
    ],
  ])('types only the URL of %s as a page', (page, type) => {
    expect(routeTypes([page])).toContain(`export const paths: ${type}\n`)
  })

  test('joins the pages that share a folder', () => {
    const types = routeTypes([
      'app/products/[id]/page.tsx',
      'app/products/[slug]/edit/page.tsx',
      'app/products/new/page.tsx',
      'app/products/page.tsx',
    ])

    expect(types).toContain(
      'export const paths: { "products": PagePath & ' +
        '((value: string | number) => PagePath & { "edit": PagePath }) & ' +
        '{ "new": PagePath } }\n',
    )
  })

  test('types the parameters of each page', () => {
    const types = routeTypes([
      'app/(site)/docs/[...path]/page.tsx',
      'app/products/[id]/reviews/[review-id]/page.tsx',
      'app/products/page.tsx',
    ])

    expect(types).toContain(
      [
        'export interface PageParams {',
        '    "/docs/[...path]": { "path": string }',
        '    "/products/[id]/reviews/[review-id]": { "id": string; "review-id": string }',
        '  }',
      ].join('\n'),
    )
  })
})

describe('writeRouteTypes', () => {
  test('writes the types of the project pages', () => {
    const root = createProject({ 'app/about/page.tsx': COMPONENT })

    expect(writeRouteTypes(root)).toEqual({ ok: true })
    expect(readFileSync(join(root, '.devix/routes.d.ts'), 'utf8')).toBe(
      routeTypes(['app/about/page.tsx']),
    )
  })

  test('does not write types when a file in app is not valid', () => {
    const root = createProject({ 'app/[[id]]/page.tsx': COMPONENT })

    expect(writeRouteTypes(root)).toEqual({
      ok: false,
      error:
        'Invalid files in app\napp/[[id]]/page.tsx is in [[id]], but only [name] and [...name] are valid',
    })
    expect(existsSync(join(root, '.devix/routes.d.ts'))).toBe(false)
  })
})
