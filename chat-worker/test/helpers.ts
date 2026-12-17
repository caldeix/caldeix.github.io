import worker, { UsageCounter } from '../src/index'

export const ORIGIN = 'https://caldeix.github.io'

/** Contador con el almacenamiento en memoria */
export function createCounter() {
  const data = new Map<string, unknown>()
  const storage = {
    get: async (key: string) => data.get(key),
    put: async (key: string | Record<string, unknown>, value?: unknown) => {
      if (typeof key === 'string') data.set(key, value)
      else for (const [k, v] of Object.entries(key)) data.set(k, v)
    },
    deleteAll: async () => data.clear(),
  }
  const counter = new UsageCounter({ storage } as never, {} as never)
  return { counter, data }
}

type AiInput = { messages: { role: string; content: string }[] }

/** Entorno del Worker sin Gemini: responde la IA de reserva, simulada */
export function createEnv(overrides: Record<string, unknown> = {}) {
  const { counter, data } = createCounter()
  const asked: AiInput[] = []
  const env = {
    AI: {
      run: async (_model: string, input: AiInput) => {
        asked.push(input)
        return { response: 'Respuesta de prueba' }
      },
    },
    RATE_LIMITER: { limit: async () => ({ success: true }) },
    USAGE: { idFromName: (name: string) => name, get: () => counter },
    VISITOR_SECRET: 'secreto-de-prueba',
    GEMINI_MODEL: 'gemini',
    WORKERS_AI_MODEL: 'llama',
    ALLOWED_ORIGINS: ORIGIN,
    USER_DAILY_LIMIT: '10',
    GLOBAL_DAILY_LIMIT: '500',
    ...overrides,
  }
  return { env: env as never, data, asked }
}

export async function ask(
  env: never,
  body: unknown,
  { ip = '203.0.113.1', origin = ORIGIN as string | null } = {},
) {
  const headers: Record<string, string> = { 'CF-Connecting-IP': ip }
  if (origin) headers.Origin = origin
  const response = await worker.fetch(
    new Request('https://chat.test/', {
      method: 'POST',
      headers,
      body: typeof body === 'string' ? body : JSON.stringify(body),
    }) as never,
    env,
  )
  return { status: response.status, data: (await response.json()) as Record<string, any> }
}

export const question = (text: string) => ({ messages: [{ role: 'user', text }] })
