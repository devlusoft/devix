import { Visitor, parseSync } from 'vite'

export const WAKE_MODULE = '@devlusoft/devix'
const RELATIVE_SPECIFIER = /^\.{1,2}\//

type Program = ReturnType<typeof parseSync>['program']
type ImportDeclaration = Extract<Program['body'][number], { type: 'ImportDeclaration' }>
type ImportSpecifier = ImportDeclaration['specifiers'][number]

interface ImportBinding {
  declaration: ImportDeclaration
  specifier: ImportSpecifier
}

export interface WakeChild {
  start: number
  end: number
  component: string
  specifier: string
  exportName: string
  importStart: number
  importEnd: number
  wakeNameEnd: number
}

function importedName(specifier: ImportSpecifier): string | undefined {
  switch (specifier.type) {
    case 'ImportDefaultSpecifier':
      return 'default'
    case 'ImportSpecifier':
      return specifier.imported.type === 'Identifier' ? specifier.imported.name : specifier.imported.value
    case 'ImportNamespaceSpecifier':
      return undefined
  }
}

function importedBindings(program: Program): Map<string, ImportBinding> {
  const bindings = new Map<string, ImportBinding>()
  for (const node of program.body) {
    if (node.type !== 'ImportDeclaration' || node.importKind === 'type') continue
    for (const specifier of node.specifiers) {
      bindings.set(specifier.local.name, { declaration: node, specifier })
    }
  }

  return bindings
}

export function findWakeChildren(code: string, id: string): WakeChild[] {
  const parsed = parseSync(id, code, { lang: 'tsx', sourceType: 'module' })
  if (parsed.errors.length) return []

  const bindings = importedBindings(parsed.program)
  const found: WakeChild[] = []

  new Visitor({
    JSXElement(node) {
      const name = node.openingElement.name
      if (name.type !== 'JSXIdentifier' || bindings.get(name.name)?.declaration.source.value !== WAKE_MODULE) return

      const children = node.children.filter((child) => child.type !== 'JSXText' || child.value.trim() !== '')
      const [child] = children
      if (children.length !== 1 || child?.type !== 'JSXElement') return

      const childName = child.openingElement.name
      if (childName.type !== 'JSXIdentifier') return

      const binding = bindings.get(childName.name)
      const exportName = binding && importedName(binding.specifier)
      if (!binding || !exportName || binding.declaration.specifiers.length !== 1) return

      const specifier = binding.declaration.source.value
      if (!RELATIVE_SPECIFIER.test(specifier)) return

      found.push({
        start: child.start,
        end: child.end,
        component: childName.name,
        specifier,
        exportName,
        importStart: binding.declaration.start,
        importEnd: binding.declaration.end,
        wakeNameEnd: name.end,
      })
    },
  }).visit(parsed.program)

  return found
}
