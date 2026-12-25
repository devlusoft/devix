import * as v from 'valibot'
import { describe, expect, test } from 'vitest'
import { hideValidatorMessages } from './env-schema'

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
