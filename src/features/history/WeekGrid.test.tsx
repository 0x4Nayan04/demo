import { render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defaultData } from '@/lib/storage'
import type { FocusSession } from '@/types'
import { WeekGrid } from './WeekGrid'

afterEach(() => vi.useRealTimers())

describe('WeekGrid', () => {
  it('shows an empty state when there is no history', () => {
    render(<WeekGrid data={defaultData()} />)
    expect(screen.getByText(/No history yet/)).toBeInTheDocument()
  })

  it('shows a habit check-in for its date', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T12:00:00Z'))
    const data = defaultData()
    data.habits = [{ id: 'read', name: 'Read', color: 'coral', createdAt: '2026-12-01' }]
    data.checkIns = [{ habitId: 'read', date: '2026-12-04' }]
    render(<WeekGrid data={data} />)
    const row = screen.getByRole('row', { name: /Read/ })
    expect(within(row).getByLabelText('Checked in')).toBeInTheDocument()
    expect(screen.getByRole('columnheader', { name: '12-04' })).toBeInTheDocument()
  })

  it('totals completed focus sessions and excludes incomplete sessions and breaks', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T12:00:00Z'))
    const data = defaultData()
    const session = (id: string, overrides: Partial<FocusSession> = {}): FocusSession => ({
      id,
      kind: 'focus',
      startedAt: '2026-12-04T10:00:00Z',
      endedAt: '2026-12-04T10:25:00Z',
      completed: true,
      ...overrides,
    })
    data.sessions = [
      session('1'),
      session('2'),
      session('skipped', { completed: false }),
      session('break', { kind: 'shortBreak' }),
    ]
    render(<WeekGrid data={data} />)
    const row = screen.getByRole('row', { name: /Focus minutes/ })
    expect(within(row).getByText('50')).toBeInTheDocument()
  })
})
