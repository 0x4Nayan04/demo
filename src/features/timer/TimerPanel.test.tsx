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
    initial.habits = [
      { id: 'read', name: 'Read', color: 'coral', createdAt: '2026-12-01T00:00:00.000Z' },
      {
        id: 'old',
        name: 'Old',
        color: 'mint',
        createdAt: '2026-12-01T00:00:00.000Z',
        archivedAt: '2026-12-02T00:00:00.000Z',
      },
    ]
    return initial
  })
  return (
    <>
      <TimerPanel data={data} onDataChange={setData} />
      <output data-testid="sessions">{JSON.stringify(data.sessions)}</output>
      <output data-testid="check-ins">{JSON.stringify(data.checkIns)}</output>
    </>
  )
}

function advance(ms: number) {
  act(() => vi.advanceTimersByTime(ms))
}

describe('TimerPanel', () => {
  it('keeps a running countdown intact when exiting focus view with Escape', () => {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(10_000)
    fireEvent.click(screen.getByRole('button', { name: 'Focus view' }))
    expect(screen.getByRole('dialog', { name: 'Pomodoro timer' })).toBeInTheDocument()
    fireEvent.keyDown(window, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Focus view' })).toHaveFocus()
    expect(screen.getByText('00:50')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Pause' })).toBeInTheDocument()
  })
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
    expect(
      screen.getByText('Focus complete. Short break ready', { selector: '[aria-live]' }),
    ).toBeInTheDocument()
    const sessions = JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')
    expect(sessions).toEqual([
      expect.objectContaining({
        kind: 'focus',
        completed: true,
        startedAt: '2026-12-04T10:00:00.000Z',
        endedAt: '2026-12-04T10:01:00.000Z',
      }),
    ])
    expect(sessions[0]).not.toHaveProperty('habitId')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(30_000)
    expect(screen.getByText('Focus')).toBeInTheDocument()
    expect(screen.getByText('01:00')).toBeInTheDocument()
    const updated = JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')
    expect(updated).toHaveLength(2)
    expect(updated[1]).toMatchObject({ kind: 'shortBreak', completed: true })
    expect(screen.getByTestId('check-ins')).toHaveTextContent('[]')
  })

  it('links a completed focus to the selected active habit', () => {
    render(<Harness />)
    expect(screen.queryByRole('option', { name: 'Old' })).not.toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Tick when done'), { target: { value: 'read' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(60_000)
    expect(JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')[0]).toMatchObject({
      kind: 'focus',
      completed: true,
      habitId: 'read',
    })
    expect(JSON.parse(screen.getByTestId('check-ins').textContent ?? '[]')).toEqual([
      { habitId: 'read', date: '2026-12-04' },
    ])
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(30_000)
    expect(JSON.parse(screen.getByTestId('check-ins').textContent ?? '[]')).toHaveLength(1)
    expect(JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')[1]).not.toHaveProperty(
      'habitId',
    )
  })

  it('does not tick a selected habit when skipping', () => {
    render(<Harness />)
    fireEvent.change(screen.getByLabelText('Tick when done'), { target: { value: 'read' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }))
    expect(screen.getByTestId('check-ins')).toHaveTextContent('[]')
    expect(JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')[0]).not.toHaveProperty(
      'habitId',
    )
  })
})

it('resumes from the paused time and exposes a named reset control', () => {
  vi.useFakeTimers()
  try {
    render(<Harness />)
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    advance(10_000)
    fireEvent.click(screen.getByRole('button', { name: 'Pause' }))
    advance(20_000)
    fireEvent.click(screen.getByRole('button', { name: 'Resume' }))
    advance(50_000)
    expect(JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')).toHaveLength(1)
    expect(JSON.parse(screen.getByTestId('sessions').textContent ?? '[]')[0].durationMinutes).toBe(
      1,
    )
    expect(screen.getByRole('button', { name: 'Reset timer' })).toBeInTheDocument()
  } finally {
    vi.useRealTimers()
  }
})
