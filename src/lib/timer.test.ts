import { describe, expect, it } from 'vitest'
import { endsAtFrom, nextBreakKind, remainingMs } from './timer'

describe('timer', () => {
  it('computes an end timestamp and remaining time', () => {
    const now = 1_000
    const endsAt = endsAtFrom(now, 25_000)
    expect(endsAt).toBe(26_000)
    expect(remainingMs(endsAt, now)).toBe(25_000)
    expect(remainingMs(endsAt, endsAt + 500)).toBe(0)
  })

  it('returns a short break after one focus block', () => {
    expect(nextBreakKind(1)).toBe('shortBreak')
  })
})
