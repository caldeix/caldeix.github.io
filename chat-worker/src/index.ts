// Worker del chat del portfolio.
// GET  /usage                                                 →  { usage }
// POST /  { messages: [{ role: 'user' | 'assistant', text }] }  →  { reply, provider, usage }
// Primero pregunta a Gemini; si no hay clave, falla o se acaba la cuota gratuita, usa Workers AI.
// Cada visitante tiene un máximo de preguntas al día y el chat entero otro (ver usage.ts).
import { buildSystemPrompt } from './knowledge'
import { type Limits, type UsageCounter, usageDay, visitorId } from './usage'

export { UsageCounter } from './usage'

interface Env {
  AI: { run(model: string, input: unknown): Promise<{ response?: string }> }
  RATE_LIMITER: { limit(options: { key: string }): Promise<{ success: boolean }> }
  USAGE: DurableObjectNamespace<UsageCounter>
  GEMINI_API_KEY?: string
  /** Texto aleatorio con el que se firma el identificador de cada visitante (usage.ts) */
  VISITOR_SECRET?: string
  GEMINI_MODEL: string
  WORKERS_AI_MODEL: string
  ALLOWED_ORIGINS: string
  USER_DAILY_LIMIT: string
  GLOBAL_DAILY_LIMIT: string
}

type Message = { role: 'user' | 'assistant'; text: string }

const MAX_MESSAGES = 12
const MAX_LENGTH = 1000
const MAX_OUTPUT_TOKENS = 600
/** Si Gemini tarda más, responde Workers AI: la web deja de esperar a los 25 s */
const GEMINI_TIMEOUT_MS = 10_000

const SYSTEM_PROMPT = buildSystemPrompt()

function json(body: unknown, status: number, origin: string | null): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors(origin) },
  })
}

function cors(origin: string | null): Record<string, string> {
  if (!origin) return {}
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  }
}

/**
 * Se queda con la conversación válida más reciente: alterna turnos y acaba en una pregunta.
 *
 * Riesgo aceptado: la conversación la guarda el navegador, así que alguien puede inventarse turnos
 * del asistente para intentar sacarlo de su papel. Solo cambia la respuesta que ve esa persona,
 * que sigue teniendo los mismos límites, y las instrucciones no contienen nada secreto.
 */
function parseMessages(body: unknown): Message[] | null {
  const raw = (body as { messages?: unknown })?.messages
  if (!Array.isArray(raw)) return null

  const messages: Message[] = []
  for (const item of raw.slice(-MAX_MESSAGES)) {
    const role = (item as Message)?.role
    const text = (item as Message)?.text
    if ((role !== 'user' && role !== 'assistant') || typeof text !== 'string') return null
    const trimmed = text.trim().slice(0, MAX_LENGTH)
    if (!trimmed) continue
    // Dos mensajes seguidos del mismo lado se juntan en uno
    const last = messages[messages.length - 1]
    if (last?.role === role) last.text += `\n${trimmed}`
    else messages.push({ role, text: trimmed })
  }

  // Gemini exige que la conversación empiece por el usuario
  while (messages[0]?.role === 'assistant') messages.shift()
  if (messages[messages.length - 1]?.role !== 'user') return null
  return messages
}

async function askGemini(env: Env, messages: Message[]): Promise<string> {
  if (!env.GEMINI_API_KEY) throw new Error('Falta el secreto GEMINI_API_KEY')

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${env.GEMINI_MODEL}:generateContent`,
    {
      method: 'POST',
      signal: AbortSignal.timeout(GEMINI_TIMEOUT_MS),
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: messages.map((m) => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.text }],
        })),
        generationConfig: { temperature: 0.4, maxOutputTokens: MAX_OUTPUT_TOKENS },
      }),
    },
  )
  if (!response.ok) {
    throw new Error(`Gemini ${response.status}: ${(await response.text()).slice(0, 300)}`)
  }

  const data = (await response.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[]
  }
  const reply = data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text ?? '')
    .join('')
    .trim()
  if (!reply) throw new Error('Gemini no ha devuelto texto')
  return reply
}

async function askWorkersAi(env: Env, messages: Message[]): Promise<string> {
  const result = await env.AI.run(env.WORKERS_AI_MODEL, {
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...messages.map((m) => ({ role: m.role, content: m.text })),
    ],
    max_tokens: MAX_OUTPUT_TOKENS,
    temperature: 0.4,
  })
  const reply = result.response?.trim()
  if (!reply) throw new Error('Workers AI no ha devuelto texto')
  return reply
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const allowed = env.ALLOWED_ORIGINS.split(',').map((o) => o.trim())
    const origin = request.headers.get('Origin')
    const allowedOrigin = origin && allowed.includes(origin) ? origin : null

    const path = new URL(request.url).pathname

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: allowedOrigin ? 204 : 403, headers: cors(allowedOrigin) })
    }
    if (request.method === 'GET' && path === '/') {
      return json({ ok: true, gemini: Boolean(env.GEMINI_API_KEY) }, 200, allowedOrigin)
    }
    // Solo responde a la web del portfolio, para que nadie use el Worker como IA gratis
    if (!allowedOrigin) return json({ error: 'origin' }, 403, null)

    const limits: Limits = {
      user: Number(env.USER_DAILY_LIMIT),
      global: Number(env.GLOBAL_DAILY_LIMIT),
    }
    const day = usageDay()
    if (!env.VISITOR_SECRET) console.warn('Falta el secreto VISITOR_SECRET')
    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown'
    const visitor = await visitorId(ip, day, env.VISITOR_SECRET || 'sin-secreto')
    const counter = env.USAGE.get(env.USAGE.idFromName('chat'))

    if (request.method === 'GET' && path === '/usage') {
      return json({ usage: await counter.snapshot(day, visitor, limits) }, 200, allowedOrigin)
    }
    if (request.method !== 'POST' || path !== '/')
      return json({ error: 'not_found' }, 404, allowedOrigin)

    const { success } = await env.RATE_LIMITER.limit({ key: visitor })
    if (!success) return json({ error: 'rate_limit' }, 429, allowedOrigin)

    let messages: Message[] | null = null
    try {
      messages = parseMessages(await request.json())
    } catch {
      // cuerpo que no es JSON
    }
    if (!messages) return json({ error: 'bad_request' }, 400, allowedOrigin)

    const quota = await counter.consume(day, visitor, limits)
    if (!quota.allowed) return json({ error: quota.reason, usage: quota.usage }, 429, allowedOrigin)
    const usage = quota.usage

    try {
      const reply = await askGemini(env, messages)
      return json({ reply, provider: 'gemini', usage }, 200, allowedOrigin)
    } catch (error) {
      console.warn('Gemini no disponible, se usa Workers AI:', String(error))
    }
    try {
      const reply = await askWorkersAi(env, messages)
      return json({ reply, provider: 'workers-ai', usage }, 200, allowedOrigin)
    } catch (error) {
      console.error('Workers AI tampoco responde:', String(error))
      // Sin respuesta, la pregunta no cuenta
      const refunded = await counter.refund(day, visitor, limits)
      return json({ error: 'unavailable', usage: refunded }, 503, allowedOrigin)
    }
  },
}
