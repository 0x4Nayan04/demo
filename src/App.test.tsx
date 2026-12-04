import { act, fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { defaultData, load, save } from '@/lib/storage'
import App from './App'

describe('App', () => {
  it('shows the app name', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Focus Streak' })).toBeInTheDocument()
  })

  it('shows Today and History tabs', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'History' })).toBeInTheDocument()
  })

  it('keeps a habit and its check-in after reloading the app', async () => {
    const user = userEvent.setup()
    const first = render(<App />)
    await user.type(screen.getByLabelText('Habit name'), 'Read 20 pages')
    await user.click(screen.getByRole('button', { name: 'Add habit' }))
    await user.click(screen.getByRole('button', { name: 'Tick Read 20 pages' }))
    first.unmount()

    render(<App />)
    expect(
      within(screen.getByRole('region', { name: 'Habits' })).getByText('Read 20 pages'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Untick Read 20 pages' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })

  it('records a focus session while the History tab is open', () => {
    vi.useFakeTimers()
    try {
      const data = defaultData()
      data.settings.focusMinutes = 1
      save(data)
      const app = render(<App />)
      fireEvent.click(screen.getByRole('button', { name: 'Start' }))
      fireEvent.click(screen.getByRole('button', { name: 'History' }))
      expect(screen.getByRole('button', { name: 'History' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      act(() => vi.advanceTimersByTime(60_000))
      expect(load().sessions).toHaveLength(1)
      expect(load().sessions[0]).toMatchObject({ kind: 'focus', completed: true })
      expect(screen.getByRole('row', { name: /Focus minutes/ })).toHaveTextContent('1')
      fireEvent.click(screen.getByRole('button', { name: 'Today' }))
      expect(screen.getByText('Short break')).toBeInTheDocument()
      app.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})

it('persists task changes and settings', async () => {
  const user = userEvent.setup()
  const app = render(<App />)
  await user.type(screen.getByLabelText('Task title'), 'Practice loops')
  await user.click(screen.getByRole('button', { name: 'Add task' }))
  expect(screen.getByRole('button', { name: /^Practice loopsActive$/ })).toHaveAttribute(
    'aria-pressed',
    'true',
  )
  await user.click(screen.getByRole('button', { name: 'Settings' }))
  await user.click(screen.getByRole('button', { name: '50 / 10' }))
  await user.click(screen.getByRole('button', { name: 'Save settings' }))
  app.unmount()
  render(<App />)
  expect(screen.getByText('50:00')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Practice loopsActive$/ })).toBeInTheDocument()
  await user.click(screen.getByRole('button', { name: 'Complete Practice loops' }))
  expect(load().tasks?.[0]?.completed).toBe(true)
})
