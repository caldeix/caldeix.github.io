// Muestra las instrucciones completas que recibe el asistente (npm run prompt) y las guarda en
// .wrangler/prompt.txt. Se generan desde src/locales/es.json y chat-worker/src/facts.ts.
import { writeFileSync } from 'node:fs'
import { buildSystemPrompt } from '../.wrangler/knowledge.mjs'

const prompt = buildSystemPrompt()
writeFileSync(new URL('../.wrangler/prompt.txt', import.meta.url), prompt)
console.log(prompt)
console.log(`\n— ${prompt.length} caracteres. Copia guardada en chat-worker/.wrangler/prompt.txt`)
