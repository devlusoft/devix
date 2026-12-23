import MagicString, { type SourceMap } from 'magic-string'
import { findWakeChildren, type InvalidWakeChild, type WakeChild } from './wake-children'

export interface RewrittenModule {
  code: string
  map: SourceMap
}

export type ResolveModuleKey = (specifier: string) => Promise<string>
export type RewriteResult =
  | { ok: true; value: RewrittenModule | null }
  | {
      ok: false
      error: InvalidWakeChild
    }

function moduleProps(child: WakeChild, moduleKey: string): string {
  return ` devixComponent={${child.component}} devixModuleKey=${JSON.stringify(moduleKey)} devixExport=${JSON.stringify(child.exportName)} devixProps={${child.props}}`
}

interface KeyedWakeChild {
  child: WakeChild
  moduleKey: string
}

function keyWakeChildren(
  children: WakeChild[],
  resolveModuleKey: ResolveModuleKey,
): Promise<KeyedWakeChild[]> {
  const moduleKeys = new Map<string, Promise<string>>()
  return Promise.all(
    children.map(async (child) => {
      let moduleKey = moduleKeys.get(child.specifier)
      if (!moduleKey) {
        moduleKey = resolveModuleKey(child.specifier)
        moduleKeys.set(child.specifier, moduleKey)
      }
      return { child, moduleKey: await moduleKey }
    }),
  )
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
  for (const { child, moduleKey } of await keyWakeChildren(children, resolveModuleKey)) {
    source.remove(child.start, child.end)
    source.appendLeft(child.wakeNameEnd, moduleProps(child, moduleKey))
  }

  return {
    ok: true,
    value: { code: source.toString(), map: source.generateMap({ source: id, hires: true }) },
  }
}
