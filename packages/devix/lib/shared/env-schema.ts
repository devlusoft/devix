export const ENV_LOAD_ERROR =
  'env.ts could not be loaded. Its error is hidden because it can contain the value of a variable.'

type ValidationResult =
  | { value: unknown; issues?: undefined }
  | { issues: readonly { message: string }[] }

interface StandardProps {
  validate: (value: unknown) => ValidationResult | Promise<ValidationResult>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function isStandardProps(value: unknown): value is StandardProps {
  return isRecord(value) && typeof value.validate === 'function'
}

function standardProps(validator: unknown): StandardProps | undefined {
  if (!isRecord(validator) && typeof validator !== 'function') return undefined
  const props: unknown = Reflect.get(validator, '~standard')
  return isStandardProps(props) ? props : undefined
}

function rejection(value: unknown): ValidationResult {
  return { issues: [{ message: value === undefined ? 'is missing' : 'is not valid' }] }
}

function withoutDetails(result: ValidationResult, value: unknown): ValidationResult {
  return result.issues ? rejection(value) : result
}

function validateWithoutDetails(
  props: StandardProps,
  value: unknown,
): ReturnType<StandardProps['validate']> {
  try {
    const result = props.validate(value)
    if (!(result instanceof Promise)) return withoutDetails(result, value)
    return result.then(
      (settled) => withoutDetails(settled, value),
      () => rejection(value),
    )
  } catch {
    return rejection(value)
  }
}

function hideDetails(validator: unknown): unknown {
  const props = standardProps(validator)
  if (!props) return validator
  return {
    '~standard': { validate: (value: unknown) => validateWithoutDetails(props, value) },
  }
}

function hideGroupDetails(group: unknown): unknown {
  if (!isRecord(group)) return group
  return Object.fromEntries(
    Object.entries(group).map(([name, validator]) => [name, hideDetails(validator)]),
  )
}

export function hideValidatorMessages(schema: unknown): unknown {
  if (!isRecord(schema)) return schema
  return Object.fromEntries(
    Object.entries(schema).map(([side, group]) => [side, hideGroupDetails(group)]),
  )
}

function findProblem(name: string, validator: unknown, value: unknown): string[] {
  const props = standardProps(validator)
  if (!props) return [`${name}: has no valid schema`]

  const result = validateWithoutDetails(props, value)
  if (result instanceof Promise) return [`${name}: needs a synchronous schema`]
  return (result.issues ?? []).map(({ message }) => `${name}: ${message}`)
}

export function findServerProblems(
  schema: unknown,
  environment: Record<string, string | undefined>,
): string[] {
  if (!isRecord(schema) || !isRecord(schema.server)) return []
  return Object.entries(schema.server).flatMap(([name, validator]) =>
    findProblem(name, validator, environment[name]),
  )
}
