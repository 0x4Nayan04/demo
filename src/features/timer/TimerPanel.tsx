import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { Pause, Play, RotateCcw, SkipForward } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createId } from '@/lib/storage'
import { localDateISO } from '@/lib/date'
import { endsAtFrom, nextBreakKind, remainingMs } from '@/lib/timer'
import type { SessionKind, StoredData } from '@/types'

type TimerPanelProps = {
  data: StoredData
  onDataChange: Dispatch<SetStateAction<StoredData>>
}

const labels: Record<SessionKind, string> = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
}

function durationFor(kind: SessionKind, settings: StoredData['settings']) {
  const minutes =
    kind === 'focus'
      ? settings.focusMinutes
      : kind === 'shortBreak'
        ? settings.shortBreakMinutes
        : settings.longBreakMinutes
  return minutes * 60_000
}

function formatTime(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}

export function TimerPanel({ data, onDataChange }: TimerPanelProps) {
  const [kind, setKind] = useState<SessionKind>('focus')
  const [remaining, setRemaining] = useState(() => durationFor('focus', data.settings))
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle')
  const [announcement, setAnnouncement] = useState('Focus ready')
  const [habitId, setHabitId] = useState('')
  const sessionHabitId = useRef('')
  const endsAt = useRef(0)
  const startedAt = useRef('')
  const originalTitle = useRef(document.title)
  const focusCount = data.sessions.filter((session) => session.kind === 'focus').length
  const duration = durationFor(kind, data.settings)

  function advance(completed: boolean) {
    const endedAt = new Date().toISOString()
    const recordedKind = completed ? kind : 'focus'
    const linkedHabit = completed && kind === 'focus' ? sessionHabitId.current : ''
    const session = {
      id: createId(),
      kind: recordedKind,
      startedAt: startedAt.current || endedAt,
      endedAt,
      completed,
      ...(linkedHabit ? { habitId: linkedHabit } : {}),
    }
    const today = localDateISO(new Date())
    onDataChange((current) => {
      const done = current.checkIns.some(
        (entry) => entry.habitId === linkedHabit && entry.date === today,
      )
      return {
        ...current,
        sessions: [...current.sessions, session],
        checkIns: !linkedHabit
          ? current.checkIns
          : done
            ? current.checkIns.filter(
                (entry) => !(entry.habitId === linkedHabit && entry.date === today),
              )
            : [...current.checkIns, { habitId: linkedHabit, date: today }],
      }
    })
    const next = kind === 'focus' ? nextBreakKind(focusCount + 1) : 'focus'
    setKind(next)
    setRemaining(durationFor(next, data.settings))
    setStatus('idle')
    setAnnouncement(
      completed ? `${labels[kind]} complete. ${labels[next]} ready` : `${labels[next]} ready`,
    )
    startedAt.current = ''
    document.title = originalTitle.current
  }

  useEffect(() => {
    if (status !== 'running') return
    const interval = window.setInterval(() => {
      const left = remainingMs(endsAt.current, Date.now())
      setRemaining(left)
      if (left === 0) {
        window.clearInterval(interval)
        advance(true)
      }
    }, 250)
    return () => window.clearInterval(interval)
  })

  useEffect(() => {
    if (status === 'running' && kind === 'focus') {
      document.title = `${formatTime(remaining)} · Focus Streak`
    }
  }, [kind, remaining, status])

  function start() {
    if (!startedAt.current) {
      startedAt.current = new Date().toISOString()
      sessionHabitId.current = habitId
    }
    endsAt.current = endsAtFrom(Date.now(), duration)
    setRemaining(duration)
    setStatus('running')
    setAnnouncement(`${labels[kind]} started`)
  }

  function pause() {
    setRemaining(remainingMs(endsAt.current, Date.now()))
    setStatus('paused')
    setAnnouncement(`${labels[kind]} paused`)
  }

  function reset() {
    setStatus('idle')
    setRemaining(duration)
    startedAt.current = ''
    setAnnouncement(`${labels[kind]} ready`)
  }

  const progress = duration > 0 ? Math.max(0, Math.min(100, (1 - remaining / duration) * 100)) : 0
  const cycleLength = Math.max(1, data.settings.longBreakEvery)
  const cyclePosition = focusCount % cycleLength

  return (
    <section
      aria-label="Pomodoro timer"
      className="rounded-lg border border-border bg-background p-5 sm:p-6"
    >
      <div className="flex items-center justify-between">
        <h2 className="text-base font-semibold">Timer</h2>
        <span className="text-sm text-muted-foreground">{labels[kind]}</span>
      </div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      {announcement.includes('complete.') && (
        <p className="mt-3 text-sm text-foreground">{announcement}</p>
      )}
      <div className="py-8 text-center">
        <div className="font-mono text-[64px] leading-none font-medium tracking-[-0.05em] tabular-nums sm:text-[80px] lg:text-[96px]">
          {formatTime(remaining)}
        </div>
        <progress
          className="mt-7 block h-0.5 w-full appearance-none overflow-hidden [&::-moz-progress-bar]:bg-sky [&::-webkit-progress-bar]:bg-border [&::-webkit-progress-value]:bg-sky"
          aria-label="Timer progress"
          max={100}
          value={Math.round(progress)}
        />
        <fieldset
          className="mt-5 flex justify-center gap-2"
          aria-label={`${cyclePosition} of ${cycleLength} focus blocks in this cycle`}
        >
          {Array.from({ length: cycleLength }, (_, index) => (
            <span
              key={index}
              aria-hidden="true"
              className={`size-2 rounded-full ${index < cyclePosition ? 'bg-sky' : 'bg-border'}`}
            />
          ))}
        </fieldset>
      </div>
      <div className="flex items-center justify-center gap-2">
        {status === 'running' ? (
          <Button onClick={pause}>
            <Pause aria-hidden="true" />
            Pause
          </Button>
        ) : (
          <Button onClick={start}>
            <Play aria-hidden="true" />
            {status === 'paused' ? 'Resume' : 'Start'}
          </Button>
        )}
        <Button variant="outline" onClick={() => advance(false)}>
          <SkipForward aria-hidden="true" />
          Skip
        </Button>
        <Button variant="ghost" size="icon" onClick={reset}>
          <RotateCcw aria-hidden="true" />
        </Button>
      </div>
      <div className="mt-6 border-t border-border pt-4">
        <label htmlFor="timer-habit" className="mb-2 block text-sm text-muted-foreground">
          Tick when done
        </label>
        <select
          id="timer-habit"
          value={habitId}
          onChange={(event) => setHabitId(event.target.value)}
          className="w-full rounded-md border border-input bg-surface px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="">None</option>
          {data.habits
            .filter((habit) => !habit.archivedAt)
            .map((habit) => (
              <option key={habit.id} value={habit.id}>
                {habit.name}
              </option>
            ))}
        </select>
      </div>
    </section>
  )
}
