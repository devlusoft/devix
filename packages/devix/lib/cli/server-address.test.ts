import { describe, expect, test } from 'vitest'
import { readServerAddress } from './server-address'

describe('readServerAddress', () => {
  test('reads PORT and HOST', () => {
    expect(readServerAddress({ PORT: '4100', HOST: '127.0.0.1' })).toEqual({
      ok: true,
      value: { port: 4100, host: '127.0.0.1' },
    })
  })

  test('leaves the address open when the variables are not set', () => {
    expect(readServerAddress({})).toEqual({ ok: true, value: {} })
  })

  test.each(['abc', '', '0', '65536', '0x10', '1e3', '80.5'])('rejects PORT=%o', (port) => {
    expect(readServerAddress({ PORT: port })).toEqual({
      ok: false,
      error: `Invalid environment variables\nPORT: received '${port}', expected an integer from 1 to 65535`,
    })
  })

  test('rejects an empty HOST', () => {
    expect(readServerAddress({ HOST: '' })).toEqual({
      ok: false,
      error:
        "Invalid environment variables\nHOST: received '', expected a host name or an IP address",
    })
  })
})
