import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: {
    'cli/main': 'lib/cli/main.ts',
    'vite/config': 'lib/vite/config.ts',
    'vite/plugin': 'lib/vite/plugin.ts',
  },
  format: ['esm'],
  platform: 'node',
  fixedExtension: false,
  target: 'node22',
  sourcemap: false,
  minify: true,
  treeshake: true,
  dts: true,
})
