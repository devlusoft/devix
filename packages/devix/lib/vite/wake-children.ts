import { Visitor, parseSync } from 'vite'
import { decodeHTMLStrict } from 'entities/decode'

export const WAKE_MODULE = '@devlusoft/devix'
const RELATIVE_SPECIFIER = /^\.{1,2}\//
const EXPECTED_FORM =
  'Wake expects exactly one component imported from a relative file, without children, such as <Wake when="load"><Counter label="Apples" start={3} /></Wake> with import { Counter } from "./counter"'

type Program = ReturnType<typeof parseSync>['program']
type ImportDeclaration = Extract<Program['body'][number], { type: 'ImportDeclaration' }>
type ImportSpecifier = ImportDeclaration['specifiers'][number]
type VisitorHandlers = NonNullable<ConstructorParameters<typeof Visitor>[0]>
type JSXElement = Parameters<NonNullable<VisitorHandlers['JSXElement']>>[0]

type JSXAttributeItem = JSXElement['openingElement']['attributes'][number]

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
  props: string
  wakeNameEnd: number
}

export interface InvalidWakeChild {
  position: number
  message: string
}

export type WakeChildResult =
  | { ok: true; value: WakeChild }
  | {
      ok: false
      error: InvalidWakeChild
    }

function importedName(specifier: ImportSpecifier): string | undefined {
  switch (specifier.type) {
    case 'ImportDefaultSpecifier':
      return 'default'
    case 'ImportSpecifier':
      return specifier.imported.type === 'Identifier'
        ? specifier.imported.name
        : specifier.imported.value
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

function invalid(position: number, problem: string): WakeChildResult {
  return { ok: false, error: { position, message: `${problem}. ${EXPECTED_FORM}` } }
}

function propEntry(code: string, attribute: JSXAttributeItem): string {
  if (attribute.type === 'JSXSpreadAttribute') {
    return `...(${code.slice(attribute.argument.start, attribute.argument.end)})`
  }

  const key = JSON.stringify(code.slice(attribute.name.start, attribute.name.end))
  const value = attribute.value
  if (!value) return `${key}: true`
  switch (value.type) {
    case 'Literal':
      return `${key}: ${JSON.stringify(decodeHTMLStrict(value.value))}`
    case 'JSXExpressionContainer':
      return `${key}: (${code.slice(value.expression.start, value.expression.end)})`
    default:
      return `${key}: (${code.slice(value.start, value.end)})`
  }
}

function propsObject(code: string, attributes: JSXAttributeItem[]): string {
  return `{ ${attributes.map((attribute) => propEntry(code, attribute)).join(', ')} }`
}

function classifyWakeChild(
  code: string,
  wake: JSXElement,
  bindings: Map<string, ImportBinding>,
): WakeChildResult {
  const children = wake.children.filter(
    (child) => child.type !== 'JSXText' || child.value.trim() !== '',
  )
  const [child] = children
  if (children.length !== 1 || !child)
    return invalid(wake.start, `Wake has ${children.length} children`)
  if (child.type === 'JSXText') return invalid(child.start, 'Wake wraps text')
  if (child.type !== 'JSXElement')
    return invalid(child.start, 'Wake wraps an expression or a fragment')

  const childName = child.openingElement.name
  if (childName.type !== 'JSXIdentifier')
    return invalid(child.start, 'Wake wraps a member or namespaced tag')
  if (/^[a-z]/.test(childName.name))
    return invalid(child.start, `Wake wraps the HTML element <${childName.name}>`)
  const childrenProp = child.openingElement.attributes.some(
    (attribute) =>
      attribute.type === 'JSXAttribute' &&
      attribute.name.type === 'JSXIdentifier' &&
      attribute.name.name === 'children',
  )
  if (child.children.length || childrenProp) {
    return invalid(
      child.start,
      `<${childName.name}> receives children, which Wake does not support yet`,
    )
  }

  const binding = bindings.get(childName.name)
  if (!binding) return invalid(child.start, `<${childName.name}> is not imported in this file`)

  const specifier = binding.declaration.source.value
  if (!RELATIVE_SPECIFIER.test(specifier)) {
    return invalid(child.start, `<${childName.name}> is imported from the package ${specifier}`)
  }

  const exportName = importedName(binding.specifier)
  if (!exportName) return invalid(child.start, `<${childName.name}> comes from a namespace import`)
  if (binding.declaration.specifiers.length !== 1) {
    return invalid(
      child.start,
      `<${childName.name}> must be the only name imported from ${specifier}`,
    )
  }

  return {
    ok: true,
    value: {
      start: child.start,
      end: child.end,
      component: childName.name,
      specifier,
      exportName,
      props: propsObject(code, child.openingElement.attributes),
      wakeNameEnd: wake.openingElement.name.end,
    },
  }
}

export function findWakeChildren(code: string, id: string): WakeChildResult[] {
  const parsed = parseSync(id, code, { lang: 'tsx', sourceType: 'module' })
  if (parsed.errors.length) return []

  const bindings = importedBindings(parsed.program)
  const results: WakeChildResult[] = []

  new Visitor({
    JSXElement(node) {
      const name = node.openingElement.name
      if (
        name.type !== 'JSXIdentifier' ||
        bindings.get(name.name)?.declaration.source.value !== WAKE_MODULE
      )
        return
      results.push(classifyWakeChild(code, node, bindings))
    },
  }).visit(parsed.program)

  return results
}

export function formatInvalidWakeChild(code: string, id: string, error: InvalidWakeChild): string {
  const before = code.slice(0, error.position)
  const line = before.split('\n').length
  const column = error.position - before.lastIndexOf('\n')
  return `${id}:${line}:${column} ${error.message}`
}
