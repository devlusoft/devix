import type { DevAssetResolver, ViteManifest } from '@solidjs/vite-plugin'

export type ClientManifest = ViteManifest | DevAssetResolver

export interface WakeAssets {
  src: string
  styles: string[]
  modulePreloads: string[]
}

type ManifestChunk = ViteManifest[string]

function assetUrl(base: string | undefined, file: string): string {
  const root = !base ? '/' : base.endsWith('/') ? base : `${base}/`
  return root + file.replace(/^\//, '')
}

function chunkOf(manifest: ViteManifest, key: string): ManifestChunk {
  const chunk = manifest[key]
  if (!chunk) throw new Error(`devix: the client manifest has no entry for ${key}`)
  return chunk
}

function importedChunks(
  manifest: ViteManifest,
  chunk: ManifestChunk,
  seen: Set<string>,
): ManifestChunk[] {
  const chunks: ManifestChunk[] = []
  for (const key of chunk.imports ?? []) {
    if (seen.has(key)) continue
    seen.add(key)
    const imported = chunkOf(manifest, key)
    chunks.push(...importedChunks(manifest, imported, seen), imported)
  }
  return chunks
}

function resolveBuiltAssets(manifest: ViteManifest, moduleKey: string): WakeAssets {
  const base = manifest._base
  const entry = chunkOf(manifest, moduleKey)
  const imported = importedChunks(manifest, entry, new Set([moduleKey]))
  return {
    src: assetUrl(base, entry.file),
    styles: [entry, ...imported]
      .flatMap((chunk) => chunk.css ?? [])
      .map((file) => assetUrl(base, file)),
    modulePreloads: imported.map((chunk) => assetUrl(base, chunk.file)),
  }
}

function resolveDevAssets(resolver: DevAssetResolver, moduleKey: string): WakeAssets {
  const [src] = resolver.resolveSync(moduleKey).js
  if (!src) throw new Error(`devix: the dev server could not resolve ${moduleKey}`)
  return { src, styles: [], modulePreloads: [] }
}

export function resolveWakeAssets(manifest: ClientManifest, moduleKey: string): WakeAssets {
  return manifest.resolve
    ? resolveDevAssets(manifest, moduleKey)
    : resolveBuiltAssets(manifest, moduleKey)
}
