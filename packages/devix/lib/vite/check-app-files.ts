import { globSync } from 'node:fs'
import { join, sep } from 'node:path'
import { analyzeModule, getExportName, stripRouteGroups } from 'filesystem-routing'
import { APP_DIRECTORY } from './app-routes'

const ROUTE_FILES = ['**/page.tsx', '**/layout.tsx']
const DOCUMENT_FILE = 'document.tsx'
const RESERVED_EXPORTS = ['route', 'metadata']
const PARAMETER_FOLDER = /^\[(?:\.\.\.)?([\w-]+)\]$/

export type AppFilesResult = { ok: true } | { ok: false; error: string }

export function findAppFiles(root: string, patterns: string[]): string[] {
  return globSync(patterns, { cwd: join(root, APP_DIRECTORY) })
    .map((file) => `${APP_DIRECTORY}/${file.split(sep).join('/')}`)
    .sort()
}

function exportNames(root: string, file: string): string[] {
  return analyzeModule(join(root, file)).map(getExportName)
}

function missingDefaultExports(root: string, files: string[]): string[] {
  return files
    .filter((file) => !exportNames(root, file).includes('default'))
    .map((file) => `${file} must export its component as default`)
}

function reservedExports(root: string, files: string[]): string[] {
  return files.flatMap((file) =>
    exportNames(root, file)
      .filter((name) => RESERVED_EXPORTS.includes(name))
      .map((name) => `${file} exports ${name}, which is not available yet`),
  )
}

export function parentFolders(file: string): string[] {
  return file.split('/').slice(1, -1)
}

export function parameterName(folder: string): string | undefined {
  return PARAMETER_FOLDER.exec(folder)?.[1]
}

function invalidParameters(files: string[]): string[] {
  return files.flatMap((file) =>
    parentFolders(file)
      .filter((folder) => /[[\]]/.test(folder) && !PARAMETER_FOLDER.test(folder))
      .map((folder) => `${file} is in ${folder}, but only [name] and [...name] are valid`),
  )
}

function foldersInsideCatchAll(files: string[]): string[] {
  return files.flatMap((file) =>
    parentFolders(file)
      .slice(0, -1)
      .filter((folder) => folder.startsWith('[...') && PARAMETER_FOLDER.test(folder))
      .map((folder) => `${file} is inside ${folder}, which must be the last folder of its route`),
  )
}

function repeatedParameters(files: string[]): string[] {
  return files.flatMap((file) => {
    const names = parentFolders(file).flatMap((folder) => parameterName(folder) ?? [])
    const repeated = new Set(names.filter((name, index) => names.indexOf(name) !== index))
    return [...repeated].map((name) => `${file} repeats the parameter ${name}`)
  })
}

function publishedUrl(page: string): string {
  const folder = page.slice(APP_DIRECTORY.length, -'/page.tsx'.length)
  const url = stripRouteGroups(folder)
    .replace(/\[\.\.\.[\w-]+\]/g, '[...]')
    .replace(/\[[\w-]+\]/g, '[]')
    .replace(/\/$/, '')
  return url === '' ? '/' : url
}

function repeatedUrls(files: string[]): string[] {
  const pages = files.filter((file) => file.endsWith('/page.tsx'))
  return [...Map.groupBy(pages, publishedUrl)]
    .filter(([, samePages]) => samePages.length > 1)
    .map(([url, samePages]) => `${samePages.join(' and ')} publish the same URL ${url}`)
}

export function checkAppFiles(root: string): AppFilesResult {
  const routeFiles = findAppFiles(root, ROUTE_FILES)
  const documentFiles = findAppFiles(root, [DOCUMENT_FILE])

  const problems = [
    ...missingDefaultExports(root, [...documentFiles, ...routeFiles]),
    ...reservedExports(root, routeFiles),
    ...invalidParameters(routeFiles),
    ...foldersInsideCatchAll(routeFiles),
    ...repeatedParameters(routeFiles),
    ...repeatedUrls(routeFiles),
  ]
  return problems.length === 0 ? { ok: true } : { ok: false, error: problems.join('\n') }
}
