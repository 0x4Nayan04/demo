import { useEffect, useState, type Dispatch, type FormEvent, type SetStateAction } from 'react'
import { Check, Clock3, ListTodo, Plus, Settings2, Trash2 } from 'lucide-react'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { HabitPanel } from '@/features/habits/HabitPanel'
import { TimerPanel } from '@/features/timer/TimerPanel'
import { WeekGrid } from '@/features/history/WeekGrid'
import { createId, defaultData, load, migrate, save } from '@/lib/storage'
import { localDateISO } from '@/lib/date'
import type { Settings, StoredData } from '@/types'
type Props = { data: StoredData; onDataChange: Dispatch<SetStateAction<StoredData>> }
function minutes(s: StoredData['sessions'][number]) {
  return (
    s.durationMinutes ??
    Math.max(0, (new Date(s.endedAt).getTime() - new Date(s.startedAt).getTime()) / 60_000)
  )
}
function Tasks({ data, onDataChange }: Props) {
  const [title, setTitle] = useState('')
  function add(e: FormEvent) {
    e.preventDefault()
    const value = title.trim()
    if (!value) return
    const id = createId()
    onDataChange((d) => ({
      ...d,
      tasks: [...(d.tasks ?? []), { id, title: value, completed: false }],
      activeTaskId: d.activeTaskId || id,
    }))
    setTitle('')
  }
  return (
    <section className="panel tasks-panel" aria-label="Task queue">
      <div className="section-heading">
        <div>
          <h2>Up next</h2>
          <p>Give your focus a direction.</p>
        </div>
        <ListTodo size={20} />
      </div>
      {!(data.tasks ?? []).length && (
        <p className="empty">Your list is clear. Add a task to get started.</p>
      )}
      <ul className="task-list">
        {(data.tasks ?? []).map((t) => (
          <li key={t.id}>
            <button
              className={`habit-check ${t.completed ? 'checked' : ''}`}
              aria-label={`${t.completed ? 'Reopen' : 'Complete'} ${t.title}`}
              onClick={() =>
                onDataChange((d) => ({
                  ...d,
                  tasks: (d.tasks ?? []).map((x) =>
                    x.id === t.id ? { ...x, completed: !x.completed } : x,
                  ),
                  activeTaskId: d.activeTaskId === t.id && !t.completed ? '' : d.activeTaskId,
                }))
              }
            >
              {t.completed && <Check size={15} />}
            </button>
            <button
              className={`task-name ${t.completed ? 'done' : ''}`}
              disabled={t.completed}
              aria-pressed={data.activeTaskId === t.id}
              onClick={() => onDataChange((d) => ({ ...d, activeTaskId: t.id }))}
            >
              {t.title}
              {data.activeTaskId === t.id && !t.completed && <small>Active</small>}
            </button>
            <button
              className="icon-action"
              aria-label={`Delete task ${t.title}`}
              onClick={() =>
                onDataChange((d) => ({
                  ...d,
                  tasks: (d.tasks ?? []).filter((x) => x.id !== t.id),
                  activeTaskId: d.activeTaskId === t.id ? '' : d.activeTaskId,
                }))
              }
            >
              <Trash2 size={15} />
            </button>
          </li>
        ))}
      </ul>
      <form className="add-row" onSubmit={add}>
        <label className="sr-only" htmlFor="task-title">
          Task title
        </label>
        <input
          id="task-title"
          placeholder="What are you working on?"
          value={title}
          maxLength={100}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" aria-label="Add task">
          <Plus size={18} />
        </button>
      </form>
    </section>
  )
}
function SettingsPanel({ data, onDataChange }: Props) {
  const [draft, setDraft] = useState(data.settings)
  const [message, setMessage] = useState('')
  function update<K extends keyof Settings>(key: K, value: Settings[K]) {
    setDraft((d) => ({ ...d, [key]: value }))
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    const nums = [
      draft.focusMinutes,
      draft.shortBreakMinutes,
      draft.longBreakMinutes,
      draft.longBreakEvery,
      draft.dailyGoal ?? 0,
    ]
    if (
      nums.some((n) => !Number.isInteger(n) || n < 1) ||
      draft.focusMinutes > 180 ||
      draft.shortBreakMinutes > 60 ||
      draft.longBreakMinutes > 120 ||
      draft.longBreakEvery > 12 ||
      (draft.dailyGoal ?? 0) > 1440
    ) {
      setMessage('Enter whole numbers within the ranges shown.')
      return
    }
    onDataChange((d) => ({ ...d, settings: draft }))
    setMessage('Settings saved.')
  }
  return (
    <section className="panel settings-panel">
      <div className="section-heading">
        <div>
          <h2>Settings</h2>
          <p>Make your sessions fit the way you work.</p>
        </div>
        <Settings2 size={20} />
      </div>
      <div className="preset-row">
        <span>Quick presets</span>
        <button onClick={() => setDraft((d) => ({ ...d, focusMinutes: 25, shortBreakMinutes: 5 }))}>
          25 / 5
        </button>
        <button
          onClick={() => setDraft((d) => ({ ...d, focusMinutes: 50, shortBreakMinutes: 10 }))}
        >
          50 / 10
        </button>
      </div>
      <form onSubmit={submit}>
        <div className="settings-grid">
          {(
            [
              ['focusMinutes', 'Focus minutes', '1–180'],
              ['shortBreakMinutes', 'Short break minutes', '1–60'],
              ['longBreakMinutes', 'Long break minutes', '1–120'],
              ['longBreakEvery', 'Long break every sessions', '1–12'],
              ['dailyGoal', 'Daily goal in minutes', '1–1440'],
            ] as const
          ).map(([key, label, range]) => (
            <label key={key}>
              {label} <small>{range}</small>
              <input
                type="number"
                min="1"
                value={draft[key] ?? ''}
                onChange={(e) => update(key, Number(e.target.value))}
              />
            </label>
          ))}
        </div>
        <div className="settings-toggles">
          {(
            [
              ['sound', 'Play a sound on completion'],
              ['autoStartBreaks', 'Start breaks automatically'],
              ['autoStartFocus', 'Start focus automatically'],
            ] as const
          ).map(([key, label]) => (
            <label key={key}>
              <input
                type="checkbox"
                checked={Boolean(draft[key])}
                onChange={(e) => update(key, e.target.checked)}
              />
              {label}
            </label>
          ))}
        </div>
        <button className="primary-button" type="submit">
          Save settings
        </button>
        {message && <output>{message}</output>}
      </form>
      <div className="data-tools">
        <h3>Your data</h3>
        <p>Stored on this device. Export a backup to keep it safe.</p>
        <button
          onClick={() => {
            const url = URL.createObjectURL(
              new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }),
            )
            const a = document.createElement('a')
            a.href = url
            a.download = 'focus-streak-backup.json'
            a.click()
            URL.revokeObjectURL(url)
          }}
        >
          Export data
        </button>
        <label className="file-button">
          Import data
          <input
            type="file"
            accept="application/json,.json"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              if (!file) return
              try {
                const parsed = migrate(JSON.parse(await file.text()))
                if (window.confirm('Replace current data with this backup?')) {
                  onDataChange(parsed)
                  setDraft(parsed.settings)
                  setMessage('Backup imported.')
                }
              } catch {
                setMessage('Could not import this backup. Check the file and try again.')
              }
              e.target.value = ''
            }}
          />
        </label>
        <button
          onClick={() => {
            if (window.confirm('Delete all Focus Streak data on this device?')) {
              const fresh = defaultData()
              onDataChange(fresh)
              setDraft(fresh.settings)
              setMessage('Data reset.')
            }
          }}
        >
          Reset all data
        </button>
      </div>
    </section>
  )
}
export function AppShell() {
  const [view, setView] = useState<'today' | 'history' | 'settings'>('today')
  const [loadError, setLoadError] = useState('')
  const [now] = useState(() => new Date())
  const [data, setData] = useState(() => {
    try {
      return load()
    } catch {
      return null
    }
  })
  useEffect(() => {
    if (!data) return
    try {
      save(data)
    } catch {
      window.setTimeout(() => setLoadError('Changes could not be saved on this device.'), 0)
    }
  }, [data])
  if (!data)
    return (
      <main className="fatal">
        <h1>Could not open your data</h1>
        <p>Your saved data could not be read. It has not been overwritten.</p>
      </main>
    )
  const updateData: Dispatch<SetStateAction<StoredData>> = (value) =>
    setData((current) =>
      current ? (typeof value === 'function' ? value(current) : value) : current,
    )
  const today = localDateISO(now)
  const sessions = data.sessions.filter(
    (s) => s.kind === 'focus' && s.completed && localDateISO(new Date(s.endedAt)) === today,
  )
  const total = sessions.reduce((n, s) => n + minutes(s), 0)
  const goal = data.settings.dailyGoal ?? 120
  return (
    <main className="app-shell">
      <header className="app-header">
        <div className="brand">
          <img
            className="brand-mark"
            src={`${import.meta.env.BASE_URL}logo.svg`}
            alt=""
            width={48}
            height={48}
          />
          <div>
            <h1>Focus Streak</h1>
            <span>A little focus, every day</span>
          </div>
        </div>
        <nav aria-label="Main navigation">
          {(['today', 'history', 'settings'] as const).map((v) => (
            <button
              key={v}
              aria-current={view === v ? 'page' : undefined}
              onClick={() => setView(v)}
            >
              {v[0]!.toUpperCase() + v.slice(1)}
            </button>
          ))}
        </nav>
        <ThemeToggle />
      </header>
      {loadError && (
        <p role="alert" className="error">
          {loadError}
        </p>
      )}
      <div className="page-intro">
        <div>
          <p>
            {now.toLocaleDateString(undefined, {
              weekday: 'long',
              day: 'numeric',
              month: 'long',
            })}
          </p>
          <h2>
            {view === 'today'
              ? 'Let’s make today count.'
              : view === 'history'
                ? 'Your progress, in perspective.'
                : 'Make it yours.'}
          </h2>
        </div>
        <span>Made for the work that matters ✦</span>
      </div>
      <div hidden={view !== 'today'}>
        <div className="workspace">
          <div className="workspace-main">
            <TimerPanel data={data} onDataChange={updateData} />
            <Tasks data={data} onDataChange={updateData} />
          </div>
          <aside className="workspace-side">
            <section className="progress-panel">
              <div className="section-heading">
                <div>
                  <h2>Today’s progress</h2>
                  <p>Every minute counts.</p>
                </div>
                <span className="progress-icon">
                  <Clock3 size={18} />
                </span>
              </div>
              <div className="progress-number">
                {Math.round(total)} <span>min</span>
              </div>
              <p>of {goal} minute goal</p>
              <progress aria-label="Daily focus goal" max={goal} value={Math.min(total, goal)} />
              <div className="progress-stats">
                <div>
                  <strong>{sessions.length}</strong>
                  <span>sessions finished</span>
                </div>
                <div>
                  <strong>{Math.min(100, Math.round((total / goal) * 100))}%</strong>
                  <span>of daily goal</span>
                </div>
              </div>
            </section>
            <HabitPanel data={data} onDataChange={updateData} />
          </aside>
        </div>
      </div>
      {view === 'history' && (
        <div className="history-view">
          <div className="section-heading">
            <div>
              <h2>Last seven days</h2>
              <p>Your check-ins and completed focus time.</p>
            </div>
          </div>
          <WeekGrid data={data} />
          <section className="panel log-panel">
            <div className="section-heading">
              <div>
                <h2>Session log</h2>
                <p>A record of the time you made for yourself.</p>
              </div>
            </div>
            {data.sessions.length === 0 ? (
              <p className="empty">Complete a session and it will appear here.</p>
            ) : (
              <ul>
                {[...data.sessions].reverse().map((s) => (
                  <li key={s.id}>
                    <div>
                      <strong>
                        {s.kind === 'focus'
                          ? 'Focus'
                          : s.kind === 'shortBreak'
                            ? 'Short break'
                            : 'Long break'}
                      </strong>
                      <span>
                        {s.taskTitle ||
                          (s.habitId ? data.habits.find((h) => h.id === s.habitId)?.name : '') ||
                          'No task linked'}
                      </span>
                    </div>
                    <div>
                      <strong>{Math.round(minutes(s))} min</strong>
                      <span>
                        {s.completed ? 'Completed' : 'Skipped'} ·{' '}
                        {new Date(s.endedAt).toLocaleDateString()}
                      </span>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
      {view === 'settings' && <SettingsPanel data={data} onDataChange={updateData} />}
    </main>
  )
}
