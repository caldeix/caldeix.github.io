// Escribe el contenido de la página dentro de dist/index.html, después de compilar.
// Así se ve sin JavaScript (buscadores, redes, conexiones lentas) y aparece antes. Al cargar, la
// aplicación de Vue lo sustituye por la versión interactiva, que es igual.
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { build } from 'vite'

const root = new URL('../', import.meta.url)
const path = (relative) => fileURLToPath(new URL(relative, root))
const outDir = path('node_modules/.tmp/prerender')

await build({
  root: fileURLToPath(root),
  logLevel: 'warn',
  build: { ssr: path('src/prerender.ts'), outDir, emptyOutDir: true, copyPublicDir: false },
})

// Lo mínimo del navegador que miran los componentes al crearse: modo oscuro, sin animaciones y
// pantalla estrecha
globalThis.window = {
  matchMedia: (query) => ({ matches: query.includes('prefers-reduced-motion') }),
}
globalThis.document = {
  createElement: () => ({}),
  documentElement: { classList: { contains: () => false } },
}

const { render } = await import(pathToFileURL(`${outDir}/prerender.js`).href)
const content = await render()

// Las imágenes tienen que ser las mismas que ha generado la compilación de la web
for (const [, file] of content.matchAll(/(?:src|href)="(\/assets\/[^"]+)"/g)) {
  if (!existsSync(path(`dist${file}`))) throw new Error(`El HTML usa ${file} y no está en dist`)
}

const page = path('dist/index.html')
const html = readFileSync(page, 'utf8')
const container = '<div id="app"></div>'
if (!html.includes(container)) throw new Error(`dist/index.html no tiene ${container}`)
writeFileSync(
  page,
  html.replace(container, () => `<div id="app">${content}</div>`),
)
console.log(
  `✓ HTML de la página escrito en dist/index.html (${Math.round(content.length / 1024)} kB)`,
)
