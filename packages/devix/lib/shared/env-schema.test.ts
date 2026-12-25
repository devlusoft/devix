import * as v from 'valibot'
import { describe, expect, test } from 'vitest'
import { findServerProblems, hideValidatorMessages } from './env-schema'

interface Validator {
  '~standard': { validate: (value: unknown) => unknown }
}

function createValidator(validate: (value: unknown) => unknown): Validator {
  return { '~standard': { validate } }
}

function validate(validator: unknown, value: unknown): unknown {
  const schema = hideValidatorMessages({ server: { DATABASE_URL: validator } }) as {
    server: { DATABASE_URL: Validator }
  }
  return schema.server.DATABASE_URL['~standard'].validate(value)
}

const NOT_VALID = { issues: [{ message: 'is not valid' }] }

describe('hideValidatorMessages', () => {
  test('keeps the value that the validator returns', () => {
    const port = v.pipe(v.string(), v.transform(Number))

    expect(validate(port, '4000')).toMatchObject({ value: 4000 })
  })

  test('says that a variable is missing', () => {
    expect(validate(v.string(), undefined)).toEqual({ issues: [{ message: 'is missing' }] })
  })

  test.each(['', 'example-secret'])('says that "%s" is not valid without repeating it', (value) => {
    expect(validate(v.pipe(v.string(), v.url()), value)).toEqual(NOT_VALID)
  })

  test('hides the error of a validator that throws', () => {
    const json = createValidator((value) => ({ value: JSON.parse(String(value)) as unknown }))

    expect(validate(json, 'example-secret')).toEqual(NOT_VALID)
  })

  test('hides the issues of an async validator', async () => {
    const rejected = createValidator((value) =>
      Promise.resolve({ issues: [{ message: `received ${String(value)}` }] }),
    )

    expect(await validate(rejected, 'example-secret')).toEqual(NOT_VALID)
  })

  test('hides the error of an async validator that fails', async () => {
    const failed = createValidator((value) => Promise.reject(new Error(String(value))))

    expect(await validate(failed, 'example-secret')).toEqual(NOT_VALID)
  })

  test('accepts a validator that is a function', () => {
    const validator = Object.assign(
      () => undefined,
      createValidator((value) => ({ value })),
    )

    expect(validate(validator, 'example')).toEqual({ value: 'example' })
  })

  test.each([
    undefined,
    { client: 'example' },
    { server: { DATABASE_URL: 'example' } },
    { shared: {} },
  ])('keeps %o so that the build reports its shape', (schema) => {
    expect(hideValidatorMessages(schema)).toEqual(schema)
  })
})

describe('findServerProblems', () => {
  const url = v.pipe(v.string(), v.url())

  test('names every invalid server variable without its value', () => {
    const schema = { server: { DATABASE_URL: url, CACHE_URL: url, API_URL: url } }
    const environment = { CACHE_URL: 'example-secret', API_URL: 'https://example.com' }

    expect(findServerProblems(schema, environment)).toEqual([
      'DATABASE_URL: is missing',
      'CACHE_URL: is not valid',
    ])
  })

  test('ignores the client variables, which the build already fixed', () => {
    expect(findServerProblems({ client: { PUBLIC_APP_NAME: v.string() } }, {})).toEqual([])
  })

  test('rejects an async schema instead of accepting its value', () => {
    const accepted = createValidator((value) => Promise.resolve({ value }))

    expect(findServerProblems({ server: { TOKEN: accepted } }, { TOKEN: 'example' })).toEqual([
      'TOKEN: needs a synchronous schema',
    ])
  })
})
