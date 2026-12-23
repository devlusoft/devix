import { inspect } from 'node:util'
import * as v from 'valibot'

export function formatIssue(issue: v.BaseIssue<unknown>, rootName: string): string {
  const key = v.getDotPath(issue) ?? rootName
  const item = issue.path?.at(-1)
  const received = inspect(item ? item.value : issue.input, { depth: 0 })
  return `${key}: received ${received}, expected ${issue.message}`
}
