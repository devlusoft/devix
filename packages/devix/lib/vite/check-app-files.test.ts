import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { describe, expect, onTestFinished, test } from 'vitest'
import { checkAppFiles } from './check-app-files'

const COMPONENT = 'export default function Example() {\n  return <p>Example</p>\n}\n'
const NAMED_COMPONENT = 'export function Example() {\n  return <p>Example</p>\n}\n'

function createProject(files: Record<string, string>): string {
  const root = mkdtempSync(join(tmpdir(), 'devix-app-files-'))
  onTestFinished(() => rmSync(root, { recursive: true, force: true }))
  for (const [file, source] of Object.entries(files)) {
    const path = join(root, file)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, source)
  }
  return root
}

describe('checkAppFiles', () => {
  test('accepts pages, layouts and a document with a default export', () => {
    const root = createProject({
      'app/document.tsx': COMPONENT,
      'app/layout.tsx': COMPONENT,
      'app/page.tsx': COMPONENT,
      'app/(site)/about/page.tsx': COMPONENT,
      'app/products/product-table.tsx': NAMED_COMPONENT,
    })

    expect(checkAppFiles(root)).toEqual({ ok: true })
  })

  test.each(['app/document.tsx', 'app/products/layout.tsx', 'app/products/page.tsx'])(
    'names %s when it has no default export',
    (file) => {
      expect(checkAppFiles(createProject({ [file]: NAMED_COMPONENT }))).toEqual({
        ok: false,
        error: `${file} must export its component as default`,
      })
    },
  )

  test.each([
    ['app/page.tsx', 'route'],
    ['app/page.tsx', 'metadata'],
    ['app/layout.tsx', 'route'],
    ['app/layout.tsx', 'metadata'],
  ])('rejects %s when it exports %s', (file, name) => {
    const root = createProject({ [file]: `export const ${name} = {}\n${COMPONENT}` })

    expect(checkAppFiles(root)).toEqual({
      ok: false,
      error: `${file} exports ${name}, which is not available yet`,
    })
  })

  test('accepts parameters next to fixed pages', () => {
    const root = createProject({
      'app/docs/[...path]/layout.tsx': COMPONENT,
      'app/docs/[...path]/page.tsx': COMPONENT,
      'app/docs/page.tsx': COMPONENT,
      'app/products/[product-id]/reviews/[review_id]/page.tsx': COMPONENT,
      'app/products/new/page.tsx': COMPONENT,
    })

    expect(checkAppFiles(root)).toEqual({ ok: true })
  })

  test.each([
    ['app/products/[[id]]/page.tsx', '[[id]]'],
    ['app/products/item-[id]/page.tsx', 'item-[id]'],
    ['app/products/[id]/item-[id]/layout.tsx', 'item-[id]'],
    ['app/products/[]/page.tsx', '[]'],
    ['app/products/[id?]/page.tsx', '[id?]'],
    ['app/docs/[[...path]]/page.tsx', '[[...path]]'],
    ['app/([id])/page.tsx', '([id])'],
  ])('rejects %s because %s is not a valid parameter', (file, folder) => {
    expect(checkAppFiles(createProject({ [file]: COMPONENT }))).toEqual({
      ok: false,
      error: `${file} is in ${folder}, but only [name] and [...name] are valid`,
    })
  })

  test.each([
    'app/docs/[...path]/edit/page.tsx',
    'app/docs/[...path]/(group)/page.tsx',
    'app/docs/[...path]/edit/layout.tsx',
  ])('rejects %s because it is inside a catch-all', (file) => {
    expect(checkAppFiles(createProject({ [file]: COMPONENT }))).toEqual({
      ok: false,
      error: `${file} is inside [...path], which must be the last folder of its route`,
    })
  })

  test.each(['app/[id]/products/[id]/page.tsx', 'app/[id]/docs/[...id]/page.tsx'])(
    'rejects %s because it repeats a parameter',
    (file) => {
      expect(checkAppFiles(createProject({ [file]: COMPONENT }))).toEqual({
        ok: false,
        error: `${file} repeats the parameter id`,
      })
    },
  )

  test.each([
    ['app/(shop)/about/page.tsx', 'app/(site)/about/page.tsx', '/about'],
    ['app/(site)/page.tsx', 'app/page.tsx', '/'],
    ['app/products/[id]/page.tsx', 'app/products/[slug]/page.tsx', '/products/[]'],
    ['app/[id]/edit/page.tsx', 'app/[slug]/edit/page.tsx', '/[]/edit'],
    ['app/docs/[...all]/page.tsx', 'app/docs/[...path]/page.tsx', '/docs/[...]'],
  ])('rejects %s and %s because both publish %s', (first, second, url) => {
    const root = createProject({ [first]: COMPONENT, [second]: COMPONENT })

    expect(checkAppFiles(root)).toEqual({
      ok: false,
      error: `${first} and ${second} publish the same URL ${url}`,
    })
  })

  test('reports the problems of every file', () => {
    const root = createProject({
      'app/page.tsx': NAMED_COMPONENT,
      'app/products/page.tsx': `export const metadata = {}\n${COMPONENT}`,
    })

    expect(checkAppFiles(root)).toEqual({
      ok: false,
      error: [
        'app/page.tsx must export its component as default',
        'app/products/page.tsx exports metadata, which is not available yet',
      ].join('\n'),
    })
  })
})
