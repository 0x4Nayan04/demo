import { describe, expect, it } from 'vitest'
import { currentStreak, longestStreak } from './streak'

describe('currentStreak', () => {
  it('returns 3 for a 3-day streak ending today', () => {
    const dates = ['2026-12-01', '2026-12-02', '2026-12-03']
    expect(currentStreak(dates, '2026-12-03')).toBe(3)
  })

  it('resets when a gap breaks the run', () => {
    const dates = ['2026-12-01', '2026-12-03']
    expect(currentStreak(dates, '2026-12-03')).toBe(1)
  })
})

describe('longestStreak', () => {
  it('returns the longest consecutive run', () => {
    const dates = ['2026-12-01', '2026-12-02', '2026-12-04', '2026-12-05', '2026-12-06']
    expect(longestStreak(dates)).toBe(3)
  })
})
