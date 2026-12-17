// Contadores de uso del día: preguntas de cada visitante y total del chat.
// Viven en un Durable Object (uno solo para todo el chat), que guarda los datos en Cloudflare y
// atiende las peticiones de una en una, así que los contadores no se descuadran aunque pregunten
// varias personas a la vez. El día va con la hora del Pacífico porque es cuando Google reinicia la
// cuota gratuita de Gemini (las 9:00 en España, las 8:00 algunas semanas de primavera y otoño).
import { DurableObject } from 'cloudflare:workers'

export type Counter = { used: number; limit: number }
export type Usage = { user: Counter; global: Counter; resetsAt: string }
export type Limits = { user: number; global: number }

const TIME_ZONE = 'America/Los_Angeles'

/** Fecha de hoy (AAAA-MM-DD) en la hora del Pacífico */
export function usageDay(now = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now)
}

/** Fecha y hora del Pacífico en un momento dado, como números */
function pacificParts(moment: Date): Record<string, number> {
  return Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: TIME_ZONE,
      hourCycle: 'h23',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    })
      .formatToParts(moment)
      .map((part) => [part.type, Number(part.value)]),
  ) as Record<string, number>
}

/** Diferencia en milisegundos entre la hora del Pacífico y UTC en un momento dado */
function pacificOffset(moment: Date): number {
  const parts = pacificParts(moment)
  const pacificAsUtc = Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  )
  return pacificAsUtc - Math.floor(moment.getTime() / 1000) * 1000
}

/** Próxima medianoche del Pacífico, en ISO (UTC) */
export function nextReset(now = new Date()): string {
  const parts = pacificParts(now)
  const midnight = Date.UTC(parts.year!, parts.month! - 1, parts.day! + 1)
  // La diferencia horaria es la de esa medianoche: si la hora cambia antes, no es la de ahora
  const approximate = new Date(midnight - pacificOffset(now))
  return new Date(midnight - pacificOffset(approximate)).toISOString()
}

/**
 * Conexión a la que pertenece una IP. En IPv4 es la propia IP; en IPv6, su bloque /64, porque una
 * sola conexión doméstica tiene millones de direcciones y cada una contaría como otra persona.
 */
export function networkOf(ip: string): string {
  if (!ip.includes(':')) return ip
  const mapped = ip.match(/^::ffff:(\d+\.\d+\.\d+\.\d+)$/i)
  if (mapped) return mapped[1]!

  const [head = '', tail] = ip.toLowerCase().split('::')
  const left = head ? head.split(':') : []
  const right = tail ? tail.split(':') : []
  const zeros = tail === undefined ? 0 : Math.max(0, 8 - left.length - right.length)
  const groups = [...left, ...Array<string>(zeros).fill('0'), ...right]
  return groups
    .slice(0, 4)
    .map((group) => group.replace(/^0+(?=.)/, ''))
    .join(':')
}

/**
 * Identificador del visitante, para no guardar IPs: su conexión y el día, firmados con un secreto.
 * Sin el secreto se podría averiguar la IP probándolas todas.
 */
export async function visitorId(ip: string, day: string, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const algorithm = { name: 'HMAC', hash: 'SHA-256' }
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), algorithm, false, [
    'sign',
  ])
  const data = encoder.encode(`${day}|${networkOf(ip)}`)
  const hash = new Uint8Array(await crypto.subtle.sign('HMAC', key, data))
  return Array.from(hash.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
}

export class UsageCounter extends DurableObject {
  /** Si ha cambiado el día, empieza de cero. Una petición que empezó ayer no vuelve atrás el día */
  private async today(day: string): Promise<void> {
    const current = await this.ctx.storage.get<string>('day')
    if (current && current >= day) return
    await this.ctx.storage.deleteAll()
    await this.ctx.storage.put('day', day)
  }

  private async read(day: string, visitor: string, limits: Limits): Promise<Usage> {
    await this.today(day)
    const [user, global] = await Promise.all([
      this.ctx.storage.get<number>(`u:${visitor}`),
      this.ctx.storage.get<number>('global'),
    ])
    return {
      user: { used: user ?? 0, limit: limits.user },
      global: { used: global ?? 0, limit: limits.global },
      resetsAt: nextReset(),
    }
  }

  /** Uso actual, sin gastar nada */
  async snapshot(day: string, visitor: string, limits: Limits): Promise<Usage> {
    return this.read(day, visitor, limits)
  }

  /** Gasta una pregunta si quedan; si no, dice qué límite se ha alcanzado */
  async consume(
    day: string,
    visitor: string,
    limits: Limits,
  ): Promise<{ allowed: boolean; reason?: 'user_limit' | 'global_limit'; usage: Usage }> {
    const usage = await this.read(day, visitor, limits)
    if (usage.global.used >= limits.global) return { allowed: false, reason: 'global_limit', usage }
    if (usage.user.used >= limits.user) return { allowed: false, reason: 'user_limit', usage }

    usage.user.used += 1
    usage.global.used += 1
    await this.ctx.storage.put({ [`u:${visitor}`]: usage.user.used, global: usage.global.used })
    return { allowed: true, usage }
  }

  /** Devuelve la pregunta si al final no se pudo responder */
  async refund(day: string, visitor: string, limits: Limits): Promise<Usage> {
    const usage = await this.read(day, visitor, limits)
    // La pregunta era de ayer: los contadores de hoy no la incluyen
    if ((await this.ctx.storage.get<string>('day')) !== day) return usage
    usage.user.used = Math.max(0, usage.user.used - 1)
    usage.global.used = Math.max(0, usage.global.used - 1)
    await this.ctx.storage.put({ [`u:${visitor}`]: usage.user.used, global: usage.global.used })
    return usage
  }
}
