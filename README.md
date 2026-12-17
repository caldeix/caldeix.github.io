# Portfolio de Luis Miguel Caldeiro

Código de [caldeix.github.io](https://caldeix.github.io/): mi portfolio, con un chat que responde
sobre mi experiencia, mis proyectos y mi formación.

- **Web**: Vue 3, TypeScript, Vite y Tailwind CSS. Se publica en GitHub Pages.
- **Chat**: un Cloudflare Worker (`chat-worker/`) que pregunta a Gemini y, si falla o tarda más de
  10 segundos, a Workers AI.

## Empezar

Hace falta Node.js 22.18 o posterior.

```sh
npm install
npm run dev
```

La web queda en `http://localhost:5173`. Ese es el único puerto local que acepta el Worker, y el
chat de desarrollo usa el Worker publicado: las preguntas de prueba gastan del límite diario.

| Comando              | Qué hace                                                               |
| -------------------- | ---------------------------------------------------------------------- |
| `npm run dev`        | Arranca la web en desarrollo                                           |
| `npm run build`      | Comprueba los tipos, compila en `dist/` y escribe el HTML de la página |
| `npm run preview`    | Sirve lo compilado, tal como se publica                                |
| `npm run type-check` | Solo comprueba los tipos                                               |

## Cambiar el contenido

| Qué                                                | Dónde                                   |
| -------------------------------------------------- | --------------------------------------- |
| Textos                                             | `src/locales/es.json`                   |
| Fechas, enlaces, tecnologías, proyectos y contacto | `src/data/portfolio.ts`                 |
| Logos, insignias y capturas                        | El resto de `src/data/` y `src/assets/` |
| CV                                                 | `public/assets/cv.pdf`                  |
| Título y vista previa al compartir                 | `index.html`                            |
| Cómo se comporta el chat                           | `chat-worker/src/knowledge.ts`          |

El chat se alimenta de los dos primeros, así que después de cambiarlos hay que volver a publicar
el Worker.

## Publicar

**La web** se publica sola con cada push a `master` (`.github/workflows/deploy.yml`).

**El Worker** se publica a mano:

```sh
cd chat-worker
npm install
npm test
npm run type-check
npm run deploy
```

`npm run prompt` muestra las instrucciones completas que recibe la IA, sin publicar nada.

El Worker necesita dos secretos, que se guardan en Cloudflare y nunca en el repositorio:

| Secreto          | Para qué sirve                                                               |
| ---------------- | ---------------------------------------------------------------------------- |
| `GEMINI_API_KEY` | Clave de Gemini. Sin ella responde solo Workers AI                           |
| `VISITOR_SECRET` | Texto largo aleatorio con el que se firma el identificador de cada visitante |

Se ponen con `npx wrangler secret put <nombre>`.

## Límites y privacidad del chat

- 10 preguntas por persona y día, 500 en total al día y 5 por minuto. Se reinician a medianoche
  del Pacífico, como la cuota de Gemini. Se cambian en `chat-worker/wrangler.jsonc`.
- Las conversaciones no se guardan. Para contar las preguntas se usa un código firmado que cambia
  cada día y no permite saber la IP.
