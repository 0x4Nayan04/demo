import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it } from 'vitest'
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
    expect(screen.getByText('Read 20 pages')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Untick Read 20 pages' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
  })
})
