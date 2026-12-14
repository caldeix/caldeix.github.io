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

/** Próxima medianoche del Pacífico, en ISO (UTC) */
export function nextReset(now = new Date()): string {
  const parts = Object.fromEntries(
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
      .formatToParts(now)
      .map((part) => [part.type, Number(part.value)]),
  ) as Record<string, number>
  // Diferencia entre la hora del Pacífico y UTC en este momento
  const pacificAsUtc = Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  )
  const offset = pacificAsUtc - Math.floor(now.getTime() / 1000) * 1000
  const midnight = Date.UTC(parts.year!, parts.month! - 1, parts.day! + 1)
  return new Date(midnight - offset).toISOString()
}

/** Identificador del visitante: hash de su IP y del día, para no guardar IPs */
export async function visitorId(ip: string, day: string): Promise<string> {
  const data = new TextEncoder().encode(`${day}|${ip}`)
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', data))
  return Array.from(hash.slice(0, 12), (b) => b.toString(16).padStart(2, '0')).join('')
}

export class UsageCounter extends DurableObject {
  /** Si ha cambiado el día, empieza de cero */
  private async today(day: string): Promise<void> {
    if ((await this.ctx.storage.get<string>('day')) === day) return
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
    usage.user.used = Math.max(0, usage.user.used - 1)
    usage.global.used = Math.max(0, usage.global.used - 1)
    await this.ctx.storage.put({ [`u:${visitor}`]: usage.user.used, global: usage.global.used })
    return usage
  }
}
