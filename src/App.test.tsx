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
    expect(screen.getByRole('tab', { name: 'Today' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'History' })).toBeInTheDocument()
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
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'History' }), { button: 0 })
      expect(screen.getByRole('tab', { name: 'History' })).toHaveAttribute('aria-selected', 'true')
      act(() => vi.advanceTimersByTime(60_000))
      expect(load().sessions).toHaveLength(1)
      expect(load().sessions[0]).toMatchObject({ kind: 'focus', completed: true })
      expect(screen.getByRole('row', { name: /Focus minutes/ })).toHaveTextContent('1')
      fireEvent.mouseDown(screen.getByRole('tab', { name: 'Today' }), { button: 0 })
      expect(screen.getByText('Short break')).toBeInTheDocument()
      app.unmount()
    } finally {
      vi.useRealTimers()
    }
  })
})
