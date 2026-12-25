import { describe, expect, test } from 'vitest'
import { parseConfig } from './parse-config'

describe('parseConfig', () => {
  test('uses port 3000 when the config is empty', () => {
    expect(parseConfig({})).toEqual({
      ok: true,
      value: { devServer: { port: 3000 }, vite: {} },
    })
  })

  test('keeps the configured port and Vite options', () => {
    const plugin = { name: 'example' }

    const result = parseConfig({
      devServer: { port: 4000 },
      vite: { plugins: [plugin], build: { sourcemap: true } },
    })

    expect(result).toEqual({
      ok: true,
      value: {
        devServer: { port: 4000 },
        vite: { plugins: [plugin], build: { sourcemap: true } },
      },
    })
  })

  test.each([1, 65535])('accepts port %s', (port) => {
    expect(parseConfig({ devServer: { port } })).toMatchObject({ ok: true })
  })

  test.each([
    ['abc', "'abc'"],
    ['4000', "'4000'"],
    [0, '0'],
    [65536, '65536'],
    [-1.5, '-1.5'],
  ])('rejects port %o', (port, received) => {
    expect(parseConfig({ devServer: { port } })).toEqual({
      ok: false,
      error: `devServer.port: received ${received}, expected an integer from 1 to 65535`,
    })
  })

  test.each([
    [{ port: 4000 }, 'port: received 4000, expected one of these keys instead: devServer, vite'],
    [
      { devServer: { prot: 4000 } },
      'devServer.prot: received 4000, expected one of these keys instead: port',
    ],
  ])('rejects the unknown key in %o', (config, error) => {
    expect(parseConfig(config)).toEqual({ ok: false, error })
  })

  test.each([
    [
      { root: 'web' },
      "vite.root: received 'web', expected no value, devix uses the directory where it runs",
    ],
    [
      { configFile: 'vite.config.ts' },
      "vite.configFile: received 'vite.config.ts', expected no value, devix.config.ts replaces it",
    ],
    [
      { envDir: 'config' },
      "vite.envDir: received 'config', expected no value, devix reads .env.local from the project root",
    ],
    [
      { envPrefix: 'APP_' },
      "vite.envPrefix: received 'APP_', expected no value, devix always uses PUBLIC_",
    ],
    [
      { build: { outDir: 'build' } },
      "vite.build.outDir: received 'build', expected no value, devix always builds to dist",
    ],
    [
      { server: { port: 4000 } },
      'vite.server.port: received 4000, expected no value, set devServer.port instead',
    ],
    [
      { server: { host: true } },
      'vite.server.host: received true, expected no value, set the HOST environment variable instead',
    ],
  ])('rejects the reserved Vite option in %o', (vite, error) => {
    expect(parseConfig({ vite })).toEqual({ ok: false, error })
  })

  test('reports every invalid key', () => {
    const result = parseConfig({ devServer: { port: 'abc' }, vite: { root: 'web' } })

    expect(result).toEqual({
      ok: false,
      error: [
        "devServer.port: received 'abc', expected an integer from 1 to 65535",
        "vite.root: received 'web', expected no value, devix uses the directory where it runs",
      ].join('\n'),
    })
  })

  test('rejects a config that is not an object', () => {
    expect(parseConfig(undefined)).toEqual({
      ok: false,
      error: 'default export: received undefined, expected an object',
    })
  })
})
