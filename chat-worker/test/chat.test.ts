import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ask, createEnv, question } from './helpers'

beforeEach(() => {
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('peticiones', () => {
  it('rechaza las que no vienen del portfolio', async () => {
    const { env } = createEnv()
    expect((await ask(env, question('hola'), { origin: null })).status).toBe(403)
    expect((await ask(env, question('hola'), { origin: 'https://otra.test' })).status).toBe(403)
  })

  it.each([
    ['JSON roto', '{x'],
    ['cuerpo nulo', 'null'],
    ['rol desconocido', { messages: [{ role: 'system', text: 'x' }] }],
    ['pregunta vacía', question('   ')],
  ])('responde 400 con %s', async (_name, body) => {
    const { env, data } = createEnv()
    expect((await ask(env, body)).status).toBe(400)
    expect(data.get('global')).toBeUndefined()
  })

  it('recorta los mensajes a 1.000 caracteres y junta dos seguidos del mismo lado', async () => {
    const { env, asked } = createEnv()
    await ask(env, question('x'.repeat(5000)))
    expect(asked[0]?.messages[1]?.content).toHaveLength(1000)
    await ask(env, {
      messages: [
        { role: 'user', text: 'a' },
        { role: 'user', text: 'b' },
      ],
    })
    expect(asked[1]?.messages.slice(1)).toEqual([{ role: 'user', content: 'a\nb' }])
  })
})

describe('Gemini', () => {
  const gemini = { GEMINI_API_KEY: 'clave-de-prueba' }

  it('responde con Gemini si funciona', async () => {
    const reply = { candidates: [{ content: { parts: [{ text: ' Hola ' }] } }] }
    vi.stubGlobal('fetch', async () => Response.json(reply))
    const { env, asked } = createEnv(gemini)
    const { data } = await ask(env, question('a'))
    expect(data).toMatchObject({ reply: 'Hola', provider: 'gemini' })
    expect(asked).toHaveLength(0)
  })

  it('usa Workers AI si Gemini se queda colgado', async () => {
    const timeout = vi.spyOn(AbortSignal, 'timeout').mockReturnValue(AbortSignal.abort())
    vi.stubGlobal('fetch', (_url: string, { signal }: RequestInit) =>
      signal?.aborted ? Promise.reject(signal.reason) : new Promise(() => {}),
    )
    const { env } = createEnv(gemini)
    const { data } = await ask(env, question('a'))
    expect(data.provider).toBe('workers-ai')
    expect(timeout).toHaveBeenCalledWith(10_000)
  })
})

describe('límites', () => {
  it('deja 10 preguntas al día por persona', async () => {
    const { env } = createEnv()
    for (let i = 0; i < 10; i++) expect((await ask(env, question('a'))).status).toBe(200)
    const { status, data } = await ask(env, question('a'))
    expect(status).toBe(429)
    expect(data.error).toBe('user_limit')
    expect((await ask(env, question('a'), { ip: '203.0.113.2' })).status).toBe(200)
  })

  it('cuenta como una persona todas las direcciones de una conexión IPv6', async () => {
    const { env } = createEnv()
    let answered = 0
    for (let i = 0; i < 30; i++) {
      const { status } = await ask(env, question('a'), { ip: `2001:db8:1:2::${i.toString(16)}` })
      if (status === 200) answered++
    }
    expect(answered).toBe(10)
  })

  it('corta al llegar al total del día', async () => {
    const { env } = createEnv({ GLOBAL_DAILY_LIMIT: '2' })
    await ask(env, question('a'), { ip: '203.0.113.1' })
    await ask(env, question('a'), { ip: '203.0.113.2' })
    const { data } = await ask(env, question('a'), { ip: '203.0.113.3' })
    expect(data.error).toBe('global_limit')
  })

  it('no cuenta la pregunta si ninguna IA responde', async () => {
    const { env, data } = createEnv({ AI: { run: async () => Promise.reject(new Error('caída')) } })
    expect((await ask(env, question('a'))).status).toBe(503)
    expect(data.get('global')).toBe(0)
  })
})
