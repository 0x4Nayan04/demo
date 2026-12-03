import { act, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defaultData } from '@/lib/storage'
import { TimerPanel } from './TimerPanel'

function Harness() {
  const [data, setData] = useState(() => {
    const initial = defaultData()
    initial.settings.focusMinutes = 1
    initial.settings.shortBreakMinutes = 0.5
    return initial
  })
  return (
    <>
      <TimerPanel data={data} onDataChange={setData} />
      <output data-testid="sessions">{JSON.stringify(data.sessions)}</output>
    </>
  )
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

describe('TimerPanel', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-04T10:00:00.000Z'))
    document.title = 'Focus Streak'
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts down and pauses without recording a session', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(10_000)
    expect(screen.getByText('00:50')).toBeInTheDocument()
    expect(screen.getByRole('progressbar')).toHaveAttribute('value', '17')
    expect(document.title).toBe('00:50 · Focus Streak')
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    advance(20_000)
    expect(screen.getByText('00:50')).toBeInTheDocument()
    expect(screen.getByTestId('sessions')).toHaveTextContent('[]')
  })

  it('records a completed focus session and transitions to a break', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(60_000)
    expect(screen.getByText('Short break')).toBeInTheDocument()
    expect(screen.getByText('00:30')).toBeInTheDocument()
    expect(screen.getByText('Short break ready')).toHaveAttribute('aria-live', 'polite')
    const sessions = JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')
    expect(sessions).toEqual([
      expect.objectContaining({
        kind: 'focus',
        completed: true,
        startedAt: '2026-12-04T10:00:00.000Z',
        endedAt: '2026-12-04T10:01:00.000Z',
      }),
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(30_000)
    expect(screen.getByText('Focus')).toBeInTheDocument()
    expect(screen.getByText('01:00')).toBeInTheDocument()
    const updated = JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')
    expect(updated).toHaveLength(2)
    expect(updated[1]).toMatchObject({ kind: 'shortBreak', completed: true })
  })
})
