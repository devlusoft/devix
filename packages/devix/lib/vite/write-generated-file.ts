import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname } from 'node:path'

export function writeGeneratedFile(file: string, content: string): void {
  if (existsSync(file) && readFileSync(file, 'utf8') === content) return

  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, content)
}
