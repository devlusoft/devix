import * as v from 'valibot'

export const DEFAULT_PORT = 3000
const EXPECTED_PORT = 'an integer from 1 to 65535'

export const portSchema = v.message(
  v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(65535)),
  EXPECTED_PORT,
)

export const portVariableSchema = v.message(
  v.pipe(v.string(), v.digits(), v.transform(Number), portSchema),
  EXPECTED_PORT,
)
