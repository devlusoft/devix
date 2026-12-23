import type { ViteManifest } from '@solidjs/vite-plugin'
import { describe, expect, test } from 'vitest'
import { resolveWakeAssets } from './wake-assets'

const manifest: ViteManifest = {
  'app/counter.tsx': {
    file: 'assets/counter.js',
    css: ['assets/counter.css'],
    imports: ['_button.js', '_solid.js'],
  },
  '_button.js': {
    file: 'assets/button.js',
    css: ['assets/button.css'],
    imports: ['_solid.js'],
  },
  '_solid.js': { file: 'assets/solid.js' },
}

describe('resolveWakeAssets', () => {
  test('collects styles and preloads from every imported chunk once', () => {
    expect(resolveWakeAssets(manifest, 'app/counter.tsx')).toEqual({
      src: '/assets/counter.js',
      styles: ['/assets/counter.css', '/assets/button.css'],
      modulePreloads: ['/assets/solid.js', '/assets/button.js'],
    })
  })

  test('prefixes assets with the configured base', () => {
    const manifestWithBase = Object.assign({}, manifest, { _base: '/shop' })

    expect(resolveWakeAssets(manifestWithBase, 'app/counter.tsx').src).toBe(
      '/shop/assets/counter.js',
    )
  })

  test('names the module that is missing from the manifest', () => {
    expect(() => resolveWakeAssets(manifest, 'app/missing.tsx')).toThrow('app/missing.tsx')
  })
})
