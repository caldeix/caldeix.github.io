import { describe, expect, it } from 'vitest'
import { nextReset, usageDay } from '../src/usage'
import { createCounter } from './helpers'

const limits = { user: 10, global: 500 }

describe('día de uso', () => {
  it('cambia a medianoche del Pacífico', () => {
    expect(usageDay(new Date('2026-12-18T07:59:59Z'))).toBe('2026-12-17')
    expect(usageDay(new Date('2026-12-18T08:00:00Z'))).toBe('2026-12-18')
    expect(nextReset(new Date('2026-12-17T20:00:00Z'))).toBe('2026-12-18T08:00:00.000Z')
  })

  it('empieza de cero al cambiar de día', async () => {
    const { counter } = createCounter()
    await counter.consume('2026-12-17', 'ana', limits)
    const usage = await counter.snapshot('2026-12-18', 'ana', limits)
    expect(usage.user.used).toBe(0)
    expect(usage.global.used).toBe(0)
  })
})
