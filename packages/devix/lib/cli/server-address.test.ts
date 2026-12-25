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
      error: 'Invalid environment variables\nPORT: expected an integer from 1 to 65535',
    })
  })

  test.each(['localhost', 'my_app.example.com', '0.0.0.0', '::'])('accepts HOST=%o', (host) => {
    expect(readServerAddress({ HOST: host })).toEqual({ ok: true, value: { host } })
  })

  test.each(['', 'localhost:4000', 'localhostTOKEN=example-secret'])(
    'rejects HOST=%o without repeating it',
    (host) => {
      expect(readServerAddress({ HOST: host })).toEqual({
        ok: false,
        error: 'Invalid environment variables\nHOST: expected a host name or an IP address',
      })
    },
  )
})
