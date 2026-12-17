// Versión de la página que usa scripts/prerender.mjs para escribir su HTML al compilar
import { createSSRApp } from 'vue'
import { renderToString } from 'vue/server-renderer'
import App from './App.vue'
import { i18n } from './i18n'

export const render = () => renderToString(createSSRApp(App).use(i18n))
