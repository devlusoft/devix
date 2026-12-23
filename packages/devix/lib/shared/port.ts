import * as v from 'valibot'

export const DEFAULT_PORT = 3000

export const portSchema = v.message(
  v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(65535)),
  'an integer from 1 to 65535',
)
