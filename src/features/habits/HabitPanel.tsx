import { useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { Check, Pencil, Plus, Trash2 } from 'lucide-react'
import { createId } from '@/lib/storage'
import { localDateISO } from '@/lib/date'
import { currentStreak } from '@/lib/streak'
import type { HabitColor, StoredData } from '@/types'
type Props = { data: StoredData; onDataChange: Dispatch<SetStateAction<StoredData>> }
export function HabitPanel({ data, onDataChange }: Props) {
  const [name, setName] = useState('')
  const [color, setColor] = useState<HabitColor>('coral')
  const [error, setError] = useState('')
  const [today] = useState(() => localDateISO(new Date()))
  const habits = data.habits.filter((h) => !h.archivedAt)
  function add(e: FormEvent) {
    e.preventDefault()
    const title = name.trim()
    if (!title || title.length > 40) {
      setError('Use a name between 1 and 40 characters.')
      return
    }
    onDataChange((d) => ({
      ...d,
      habits: [
        ...d.habits,
        { id: createId(), name: title, color, createdAt: new Date().toISOString() },
      ],
    }))
    setName('')
    setError('')
  }
  function toggle(id: string) {
    onDataChange((d) => ({
      ...d,
      checkIns: d.checkIns.some((c) => c.habitId === id && c.date === today)
        ? d.checkIns.filter((c) => !(c.habitId === id && c.date === today))
        : [...d.checkIns, { habitId: id, date: today }],
    }))
  }
  return (
    <section aria-label="Habits" className="panel habits-panel">
      <div className="section-heading">
        <div>
          <h2>Daily habits</h2>
          <p>Small steps add up.</p>
        </div>
        <span className="pill">
          {
            habits.filter((h) => data.checkIns.some((c) => c.habitId === h.id && c.date === today))
              .length
          }{' '}
          / {habits.length} today
        </span>
      </div>
      {habits.length === 0 ? (
        <p className="empty">No habits yet. Add one you want to do every day.</p>
      ) : (
        <ul className="habit-list">
          {habits.map((h) => {
            const dates = data.checkIns.filter((c) => c.habitId === h.id).map((c) => c.date)
            const done = dates.includes(today)
            return (
              <li key={h.id}>
                <button
                  type="button"
                  className={`habit-check ${done ? 'checked' : ''}`}
                  aria-label={`${done ? 'Untick' : 'Tick'} ${h.name}`}
                  aria-pressed={done}
                  onClick={() => toggle(h.id)}
                >
                  {done && <Check size={15} />}
                </button>
                <span className="habit-color" style={{ background: `var(--${h.color})` }} />
                <div className="habit-info">
                  <strong>{h.name}</strong>
                  <small>{currentStreak(dates, today)} day streak</small>
                </div>
                <button
                  className="icon-action"
                  aria-label={`Rename ${h.name}`}
                  onClick={() => {
                    const value = window.prompt('Rename habit', h.name)?.trim()
                    if (value && value.length <= 40)
                      onDataChange((d) => ({
                        ...d,
                        habits: d.habits.map((item) =>
                          item.id === h.id ? { ...item, name: value } : item,
                        ),
                      }))
                  }}
                >
                  <Pencil size={15} />
                </button>
                <button
                  className="icon-action"
                  aria-label={`Delete ${h.name}`}
                  onClick={() => {
                    if (window.confirm(`Delete ${h.name}?`))
                      onDataChange((d) => ({
                        ...d,
                        habits: d.habits.filter((item) => item.id !== h.id),
                        checkIns: d.checkIns.filter((c) => c.habitId !== h.id),
                      }))
                  }}
                >
                  <Trash2 size={15} />
                </button>
              </li>
            )
          })}
        </ul>
      )}
      <form className="add-row" onSubmit={add}>
        <label className="sr-only" htmlFor="habit-name">
          Habit name
        </label>
        <input
          id="habit-name"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Add a daily habit"
          maxLength={40}
        />
        <label className="sr-only" htmlFor="habit-color">
          Habit color
        </label>
        <select
          id="habit-color"
          value={color}
          onChange={(e) => setColor(e.target.value as HabitColor)}
        >
          {['coral', 'mint', 'violet', 'amber', 'sky', 'pink'].map((c) => (
            <option key={c}>{c}</option>
          ))}
        </select>
        <button aria-label="Add habit" type="submit">
          <Plus size={18} />
        </button>
      </form>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </section>
  )
}
