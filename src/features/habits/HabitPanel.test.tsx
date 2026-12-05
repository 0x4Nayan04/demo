import { useState } from 'react'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { describe, expect, it, vi } from 'vitest'
import { defaultData } from '@/lib/storage'
import { HabitPanel } from './HabitPanel'

function Harness() {
  const [data, setData] = useState(defaultData)
  return <HabitPanel data={data} onDataChange={setData} />
}

describe('HabitPanel', () => {
  it('applies the chosen swatch to a new habit and closes the picker', async () => {
    const user = userEvent.setup()
    const { container } = render(<Harness />)
    await user.click(screen.getByLabelText('Habit color: coral'))
    await user.click(screen.getByRole('button', { name: 'Use mint' }))
    expect(container.querySelector('details')).not.toHaveAttribute('open')
    await user.type(screen.getByLabelText('Habit name'), 'Stretch')
    await user.click(screen.getByRole('button', { name: 'Add habit' }))
    expect(container.querySelector('.habit-row')).toHaveAttribute(
      'style',
      '--habit-color: var(--mint);',
    )
  })
  it('adds a habit and toggles its check-in', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    expect(screen.getByText('No habits yet. Add one you want to do every day.')).toBeInTheDocument()
    await user.type(screen.getByLabelText('Habit name'), 'Read')
    await user.click(screen.getByRole('button', { name: 'Add habit' }))
    expect(screen.getByText('Read')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Tick Read' }))
    expect(screen.getByRole('button', { name: 'Untick Read' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await user.click(screen.getByRole('button', { name: 'Untick Read' }))
    expect(screen.getByRole('button', { name: 'Tick Read' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })

  it('deletes a habit after confirmation', async () => {
    const confirm = vi.spyOn(window, 'confirm').mockReturnValue(true)
    const user = userEvent.setup()
    render(<Harness />)
    await user.type(screen.getByLabelText('Habit name'), 'Read')
    await user.click(screen.getByRole('button', { name: 'Add habit' }))
    await user.click(screen.getByRole('button', { name: 'Delete Read' }))
    expect(confirm).toHaveBeenCalled()
    expect(screen.queryByText('Read')).not.toBeInTheDocument()
    confirm.mockRestore()
  })

  it('asks for a name when the field is empty', async () => {
    const user = userEvent.setup()
    render(<Harness />)
    await user.click(screen.getByRole('button', { name: 'Add habit' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Use a name between 1 and 40 characters.')
  })
})
