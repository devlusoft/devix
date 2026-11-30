import MagicString, { type SourceMap } from 'magic-string'
import { findWakeChildren, type WakeChild } from './wake-children'

const LAZY_IMPORT = 'import { lazy as __devixLazy } from \'solid-js\'\n'

export interface RewrittenModule {
  code: string
  map: SourceMap
}

function lazyDeclaration(child: WakeChild): string {
  const options = child.exportName === 'default' ? '' : `, { export: ${JSON.stringify(child.exportName)} }`
  return `const ${child.component} = __devixLazy(() => import(${JSON.stringify(child.specifier)})${options})`
}

function moduleProps(child: WakeChild): string {
  return ` devixComponent={${child.component}} devixExport=${JSON.stringify(child.exportName)}`
}

export function rewriteWakeChildren(code: string, id: string): RewrittenModule | null {
  const children = findWakeChildren(code, id)
  if (!children.length) return null

  const source = new MagicString(code)
  for (const child of children) {
    source.overwrite(child.importStart, child.importEnd, lazyDeclaration(child))
    source.appendLeft(child.wakeNameEnd, moduleProps(child))
  }
  source.prepend(LAZY_IMPORT)

  return { code: source.toString(), map: source.generateMap({ source: id, hires: true }) }
}
