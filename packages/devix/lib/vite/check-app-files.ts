import { globSync } from 'node:fs'
import { join, sep } from 'node:path'
import { analyzeModule, getExportName, stripRouteGroups } from 'filesystem-routing'
import { APP_DIRECTORY, toRoutePath } from './app-routes'

const ROUTE_FILES = ['**/page.tsx', '**/layout.tsx']
const DOCUMENT_FILE = 'document.tsx'
const RESERVED_EXPORTS = ['route', 'metadata']

export type AppFilesResult = { ok: true } | { ok: false; error: string }

function findAppFiles(root: string, patterns: string[]): string[] {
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

function bracketFolders(files: string[]): string[] {
  return files
    .filter((file) => /[[\]]/.test(file))
    .map((file) => `${file} is in a folder with brackets, but URL parameters are not available yet`)
}

function publishedUrl(page: string): string {
  const routeFile = page.slice(APP_DIRECTORY.length, -'.tsx'.length)
  const url = stripRouteGroups(toRoutePath(routeFile) ?? routeFile)
  return url === '/' ? url : url.replace(/\/$/, '')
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
    ...bracketFolders(routeFiles),
    ...repeatedUrls(routeFiles),
  ]
  return problems.length === 0 ? { ok: true } : { ok: false, error: problems.join('\n') }
}
