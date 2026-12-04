import {
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type FormEvent,
  type SetStateAction,
} from 'react'
import { Button } from '@/components/ui/button'
import { Check, Circle, Plus, Trash2 } from 'lucide-react'
import { localDateISO } from '@/lib/date'
import { createId } from '@/lib/storage'
import { currentStreak } from '@/lib/streak'
import type { Habit, StoredData } from '@/types'
import './habit-motion.css'

type HabitPanelProps = {
  data: StoredData
  onDataChange: Dispatch<SetStateAction<StoredData>>
}

export function HabitPanel({ data, onDataChange }: HabitPanelProps) {
  const [name, setName] = useState('')
  const [error, setError] = useState('')
  const [today, setToday] = useState(() => localDateISO(new Date()))
  useEffect(() => {
    const interval = window.setInterval(() => setToday(localDateISO(new Date())), 60_000)
    return () => window.clearInterval(interval)
  }, [])
  const habits = data.habits.filter((habit) => !habit.archivedAt)

  function addHabit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (name.length === 0) {
      setError("Name can't be empty.")
      return
    }
    const habit: Habit = {
      id: createId(),
      name,
      color: 'coral',
      createdAt: new Date().toISOString(),
    }
    onDataChange((previous) => ({ ...previous, habits: [...previous.habits, habit] }))
    setName('')
    setError('')
  }

  function toggleHabit(habitId: string) {
    onDataChange((previous) => {
      const done = previous.checkIns.some(
        (entry) => entry.habitId === habitId && entry.date === today,
      )
      return {
        ...previous,
        checkIns: done
          ? previous.checkIns.filter(
              (entry) => !(entry.habitId === habitId && entry.date === today),
            )
          : [...previous.checkIns, { habitId, date: today }],
      }
    })
  }

  function deleteHabit(habit: Habit) {
    if (window.confirm(`Delete ${habit.name}?`)) {
      onDataChange((previous) => ({
        ...previous,
        habits: previous.habits.filter((item) => item.id !== habit.id),
      }))
    }
  }

  return (
    <section
      aria-label="Habits"
      className="overflow-hidden rounded-lg border border-border bg-background"
    >
      <div className="flex items-center justify-between border-b border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
        <span>Habit</span>
        <div className="flex items-center gap-5">
          <span>Last 7 days</span>
          <span>Streak</span>
        </div>
      </div>
      {habits.length === 0 ? (
        <p className="px-4 py-6 text-muted-foreground">
          No habits yet. Add one you want to do every day.
        </p>
      ) : (
        <ul>
          {habits.map((habit, index) => {
            const dates = data.checkIns
              .filter((entry) => entry.habitId === habit.id)
              .map((entry) => entry.date)
            return (
              <HabitRow
                key={index}
                habit={habit}
                dates={dates}
                today={today}
                onToggle={() => toggleHabit(habit.id)}
                onDelete={() => deleteHabit(habit)}
              />
            )
          })}
        </ul>
      )}
      <form onSubmit={addHabit} className="border-t border-border p-4">
        <div className="flex gap-2">
          <label className="sr-only" htmlFor="habit-name">
            Habit name
          </label>
          <input
            id="habit-name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Habit name"
            aria-invalid={Boolean(error)}
            aria-describedby={error ? 'habit-name-error' : undefined}
            className="min-w-0 flex-1 rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
          />
          <Button type="submit">
            <Plus aria-hidden="true" />
            Add habit
          </Button>
        </div>
        {error && (
          <p id="habit-name-error" role="alert" className="mt-2 text-sm text-destructive">
            {error}
          </p>
        )}
      </form>
    </section>
  )
}

function HabitRow({
  habit,
  dates,
  today,
  onToggle,
  onDelete,
}: {
  habit: Habit
  dates: string[]
  today: string
  onToggle: () => void
  onDelete: () => void
}) {
  const done = dates.includes(today)
  const streak = currentStreak(dates, today)
  const previousStreak = useRef(streak)
  const [sweep, setSweep] = useState(false)
  useEffect(() => {
    const reachedSeven = previousStreak.current < 7 && streak === 7 && done
    previousStreak.current = streak
    if (!reachedSeven) return
    const start = window.setTimeout(() => setSweep(true), 0)
    const end = window.setTimeout(() => setSweep(false), 1000)
    return () => {
      window.clearTimeout(start)
      window.clearTimeout(end)
    }
  }, [done, streak])
  const [checked, setChecked] = useState(done)
  useEffect(() => {
    const timeout = window.setTimeout(() => setChecked(done), 0)
    return () => window.clearTimeout(timeout)
  }, [done])
  return (
    <li className="flex items-center gap-2 border-b border-border px-4 py-3 last:border-b-0 hover:bg-surface sm:gap-4">
      <span
        aria-hidden="true"
        className={`size-2 shrink-0 rounded-full motion-safe:transition-colors motion-safe:duration-200 ${checked ? 'bg-success' : 'border border-muted-foreground'}`}
      />
      <span className="min-w-0 flex-1 truncate">{habit.name}</span>
      <WeekStrip dates={dates} today={today} sweep={sweep} />
      <span
        className="w-6 text-right font-mono text-sm tabular-nums"
        aria-label={`${currentStreak(dates, today)} day streak`}
      >
        {currentStreak(dates, today)}
      </span>
      <Button
        type="button"
        variant="outline"
        size="sm"
        aria-label={`${checked ? 'Untick' : 'Tick'} ${habit.name}`}
        aria-pressed={checked}
        onClick={() => {
          setChecked(!checked)
          onToggle()
        }}
      >
        {checked ? <Check aria-hidden="true" /> : <Circle aria-hidden="true" />}
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-label={`Delete ${habit.name}`}
        onClick={onDelete}
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </li>
  )
}

function WeekStrip({ dates, today, sweep }: { dates: string[]; today: string; sweep: boolean }) {
  const [year, month, day] = today.split('-').map(Number)
  const days = Array.from({ length: 7 }, (_, index) =>
    new Date(Date.UTC(year!, month! - 1, day! - 7 + index)).toISOString().slice(0, 10),
  )
  return (
    <span className="flex shrink-0 gap-1" aria-label="Last seven days">
      {days.map((date, index) => (
        <span
          key={date}
          title={date}
          style={sweep ? { animationDelay: `${index * 70}ms` } : undefined}
          className={`${index < 4 ? 'hidden sm:block' : 'block'} size-2.5 rounded-[2px] ${dates.includes(date) ? 'bg-success' : 'bg-border'} ${sweep && dates.includes(date) ? 'habit-sweep' : ''}`}
        />
      ))}
    </span>
  )
}
