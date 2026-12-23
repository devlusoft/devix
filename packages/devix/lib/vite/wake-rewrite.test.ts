import { describe, expect, test } from 'vitest'
import { rewriteWakeChildren } from './wake-rewrite'

const PAGE_ID = '/project/app/page.tsx'

function pageWith(jsx: string): string {
  return `import { Wake } from '@devlusoft/devix'
import { Counter } from './counter'

export function Page() {
  return <main>${jsx}</main>
}
`
}

describe('rewriteWakeChildren', () => {
  test('moves the component and its props onto Wake', async () => {
    const source = pageWith('<Wake when="load"><Counter label="Apples" start={3} /></Wake>')

    const result = await rewriteWakeChildren(source, PAGE_ID, () =>
      Promise.resolve('app/counter.tsx'),
    )

    expect(result.ok && result.value?.code).toContain(
      '<Wake devixComponent={Counter} devixModuleKey="app/counter.tsx" devixExport="Counter" devixProps={{ "label": "Apples", "start": (3) }} when="load"></Wake>',
    )
  })

  test('resolves a component used by several Wakes once', async () => {
    const source = pageWith(
      '<Wake when="load"><Counter start={1} /></Wake><Wake when="load"><Counter start={2} /></Wake>',
    )
    const resolved: string[] = []

    await rewriteWakeChildren(source, PAGE_ID, (specifier) => {
      resolved.push(specifier)
      return Promise.resolve('app/counter.tsx')
    })

    expect(resolved).toEqual(['./counter'])
  })

  test('points to the child that Wake cannot wrap', async () => {
    const source = pageWith('<Wake when="load">Apples</Wake>')

    const result = await rewriteWakeChildren(source, PAGE_ID, () =>
      Promise.resolve('app/counter.tsx'),
    )

    expect(result).toMatchObject({ ok: false, error: { position: source.indexOf('Apples') } })
  })

  test('leaves a module without Wake untouched', async () => {
    const result = await rewriteWakeChildren(pageWith('<Counter start={1} />'), PAGE_ID, () =>
      Promise.resolve('app/counter.tsx'),
    )

    expect(result).toEqual({ ok: true, value: null })
  })
})
