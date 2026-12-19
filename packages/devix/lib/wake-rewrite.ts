import MagicString, { type SourceMap } from 'magic-string'
import { findWakeChildren, type InvalidWakeChild, type WakeChild } from './wake-children'

const LAZY_IMPORT = 'import { lazy as __devixLazy } from \'solid-js\'\n'

export interface RewrittenModule {
  code: string
  map: SourceMap
}

export type ResolveModuleKey = (specifier: string) => Promise<string>
export type RewriteResult = { ok: true; value: RewrittenModule | null } | {
  ok: false;
  error: InvalidWakeChild
}

function lazyDeclaration(child: WakeChild, moduleKey: string): string {
  const options = child.exportName === 'default' ? '{}' : `{ export: ${JSON.stringify(child.exportName)} }`
  return `const ${child.component} = __devixLazy(() => import(${JSON.stringify(child.specifier)}), ${options}, ${JSON.stringify(moduleKey)})`
}

function moduleProps(child: WakeChild): string {
  return ` devixComponent={${child.component}} devixExport=${JSON.stringify(child.exportName)} devixProps={${child.props}}`
}

export async function rewriteWakeChildren(
  code: string,
  id: string,
  resolveModuleKey: ResolveModuleKey,
): Promise<RewriteResult> {
  const children: WakeChild[] = []
  for (const result of findWakeChildren(code, id)) {
    if (!result.ok) return result
    children.push(result.value)
  }
  if (!children.length) return { ok: true, value: null }

  const source = new MagicString(code)
  const lazyImports = new Map<number, WakeChild>()
  for (const child of children) {
    lazyImports.set(child.importStart, child)
    source.remove(child.start, child.end)
    source.appendLeft(child.wakeNameEnd, moduleProps(child))
  }
  for (const child of lazyImports.values()) {
    const moduleKey = await resolveModuleKey(child.specifier)
    source.overwrite(child.importStart, child.importEnd, lazyDeclaration(child, moduleKey))
  }
  source.prepend(LAZY_IMPORT)

  return {
    ok: true,
    value: { code: source.toString(), map: source.generateMap({ source: id, hires: true }) },
  }
}
