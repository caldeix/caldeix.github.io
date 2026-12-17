import { createHash } from 'node:crypto'
import { fileURLToPath, URL } from 'node:url'

import { defineConfig, loadEnv, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import tailwindcss from '@tailwindcss/vite'

/**
 * Política de seguridad (CSP) en la página publicada: solo se cargan cosas de la propia web y el
 * único sitio al que se conecta es el Worker del chat. Va en un <meta> porque GitHub Pages no deja
 * poner cabeceras, y solo al compilar, porque en desarrollo Vite necesita sus propios scripts.
 */
function contentSecurityPolicy(chatUrl: string): Plugin {
  return {
    name: 'content-security-policy',
    apply: 'build',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        // Los scripts escritos en el HTML se permiten por su huella (los JSON-LD no se ejecutan)
        const hashes = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(([, code = '']) => {
          const hash = createHash('sha256').update(code.replace(/\r\n/g, '\n')).digest('base64')
          return `'sha256-${hash}'`
        })
        const policy = [
          "default-src 'self'",
          `script-src 'self' ${hashes.join(' ')}`,
          "style-src 'self' 'unsafe-inline'",
          "img-src 'self' data:",
          `connect-src 'self' ${new URL(chatUrl).origin}`,
          "object-src 'none'",
          "base-uri 'none'",
          "form-action 'none'",
        ].join('; ')
        const charset = '<meta charset="UTF-8">'
        if (!html.includes(charset)) throw new Error('index.html ya no tiene el meta charset')
        return html.replace(
          charset,
          () => `${charset}\n    <meta http-equiv="Content-Security-Policy" content="${policy}">`,
        )
      },
    },
  }
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, fileURLToPath(new URL('.', import.meta.url)))
  if (!env.VITE_CHAT_URL) throw new Error('Falta VITE_CHAT_URL en .env')

  return {
    plugins: [vue(), tailwindcss(), contentSecurityPolicy(env.VITE_CHAT_URL)],
    // Los logos van en su fichero y no dentro del código: salen varias veces en la página, y así
    // se descargan una sola vez y solo al acercarse a ellos
    build: { assetsInlineLimit: 0 },
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  }
})
