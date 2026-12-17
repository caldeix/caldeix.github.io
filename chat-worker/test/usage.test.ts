import { describe, expect, it } from 'vitest'
import { networkOf, nextReset, usageDay, visitorId } from '../src/usage'
import { createCounter } from './helpers'

const limits = { user: 10, global: 500 }

describe('conexión del visitante', () => {
  it.each([
    ['203.0.113.7', '203.0.113.7'],
    ['::ffff:203.0.113.7', '203.0.113.7'],
    ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2'],
    ['2001:0DB8:0001:0002::ff', '2001:db8:1:2'],
    ['2001:db8::1', '2001:db8:0:0'],
    ['::1', '0:0:0:0'],
  ])('%s → %s', (ip, network) => expect(networkOf(ip)).toBe(network))
})

describe('identificador del visitante', () => {
  it('es estable en el día y cambia con el día, la conexión y el secreto', async () => {
    const id = await visitorId('203.0.113.7', '2026-12-17', 'a')
    expect(id).toMatch(/^[0-9a-f]{24}$/)
    expect(await visitorId('203.0.113.7', '2026-12-17', 'a')).toBe(id)
    expect(await visitorId('203.0.113.7', '2026-12-18', 'a')).not.toBe(id)
    expect(await visitorId('203.0.113.8', '2026-12-17', 'a')).not.toBe(id)
    expect(await visitorId('203.0.113.7', '2026-12-17', 'b')).not.toBe(id)
  })
})

describe('día de uso', () => {
  it('cambia a medianoche del Pacífico', () => {
    expect(usageDay(new Date('2026-12-18T07:59:59Z'))).toBe('2026-12-17')
    expect(usageDay(new Date('2026-12-18T08:00:00Z'))).toBe('2026-12-18')
    expect(nextReset(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18T08:00:00.000Z')
  })

  it.each([
    ['antes de adelantar la hora', '2027-03-14T09:00:00Z', '2027-03-15T07:00:00.000Z'],
    ['después de adelantarla', '2027-03-14T11:00:00Z', '2027-03-15T07:00:00.000Z'],
    ['antes de atrasar la hora', '2026-11-01T08:00:00Z', '2026-11-02T08:00:00.000Z'],
    ['después de atrasarla', '2026-11-01T11:00:00Z', '2026-11-02T08:00:00.000Z'],
  ])('acierta el reinicio el día del cambio de hora, %s', (_name, now, reset) => {
    expect(nextReset(new Date(now))).toBe(reset)
  })

  it('una devolución de ayer no toca los contadores de hoy', async () => {
    const { counter } = createCounter()
    await counter.consume('2026-12-17', 'ana', limits)
    for (const visitor of ['ana', 'luis']) await counter.consume('2026-12-18', visitor, limits)
    await counter.refund('2026-12-17', 'ana', limits)
    const usage = await counter.snapshot('2026-12-18', 'ana', limits)
    expect(usage.user.used).toBe(1)
    expect(usage.global.used).toBe(2)
  })

  it('empieza de cero al cambiar de día', async () => {
    const { counter } = createCounter()
    await counter.consume('2026-12-17', 'ana', limits)
    const usage = await counter.snapshot('2026-12-18', 'ana', limits)
    expect(usage.user.used).toBe(0)
    expect(usage.global.used).toBe(0)
  })
})
