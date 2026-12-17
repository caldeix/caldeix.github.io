import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vitest/config'

// Los tests corren en Node: el módulo de Cloudflare se sustituye por uno mínimo
export default defineConfig({
  resolve: {
    alias: {
      'cloudflare:workers': fileURLToPath(new URL('./test/cloudflare-workers.ts', import.meta.url)),
    },
  },
  test: { include: ['test/**/*.test.ts'] },
})
