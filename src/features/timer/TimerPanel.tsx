import { useEffect, useRef, useState, type Dispatch, type SetStateAction } from 'react'
import { ChevronDown, Pause, Play, RotateCcw, SkipForward, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { createId } from '@/lib/storage'
import { localDateISO } from '@/lib/date'
import { nextBreakKind, remainingMs } from '@/lib/timer'
import type { SessionKind, StoredData } from '@/types'

type Props = { data: StoredData; onDataChange: Dispatch<SetStateAction<StoredData>> }
const labels: Record<SessionKind, string> = {
  focus: 'Focus',
  shortBreak: 'Short break',
  longBreak: 'Long break',
}
const durationFor = (kind: SessionKind, settings: StoredData['settings']) =>
  (kind === 'focus'
    ? settings.focusMinutes
    : kind === 'shortBreak'
      ? settings.shortBreakMinutes
      : settings.longBreakMinutes) * 60_000
function formatTime(ms: number) {
  const seconds = Math.ceil(ms / 1000)
  return `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`
}
export function TimerPanel({ data, onDataChange }: Props) {
  const [kind, setKind] = useState<SessionKind>('focus')
  const [remaining, setRemaining] = useState(() => durationFor('focus', data.settings))
  const [status, setStatus] = useState<'idle' | 'running' | 'paused'>('idle')
  const [announcement, setAnnouncement] = useState('Focus ready')
  const [habitId, setHabitId] = useState('')
  const [full, setFull] = useState(false)
  const focusToggle = useRef<HTMLButtonElement>(null)
  const timerPanel = useRef<HTMLElement>(null)
  useEffect(() => {
    if (!full) return
    const returnFocus = focusToggle.current
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    timerPanel.current?.querySelector<HTMLButtonElement>('.timer-actions button')?.focus()
    function handleFocusKeys(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setFull(false)
        return
      }
      if (event.key !== 'Tab') return
      const controls = Array.from(
        timerPanel.current?.querySelectorAll<HTMLElement>('button, select, [tabindex="0"]') ?? [],
      ).filter((element) => element.offsetParent !== null && !element.hasAttribute('disabled'))
      const first = controls[0],
        last = controls.at(-1)
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last?.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first?.focus()
      }
    }
    window.addEventListener('keydown', handleFocusKeys)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', handleFocusKeys)
      returnFocus?.focus()
    }
  }, [full])
  const endsAt = useRef(0)
  const startedAt = useRef('')
  const audio = useRef<AudioContext | null>(null)
  const originalTitle = useRef(document.title)
  const focusCount = data.sessions.filter((s) => s.kind === 'focus' && s.completed).length
  const duration = durationFor(kind, data.settings)
  const activeTask = (data.tasks ?? []).find((t) => t.id === data.activeTaskId && !t.completed)
  useEffect(() => {
    if (status === 'idle') {
      const timeout = window.setTimeout(() => setRemaining(duration), 0)
      return () => window.clearTimeout(timeout)
    }
  }, [duration, status])
  function unlockSound() {
    if (!data.settings.sound || typeof AudioContext === 'undefined') return
    try {
      audio.current ??= new AudioContext()
      void audio.current.resume()
    } catch {
      /* Audio is optional. */
    }
  }
  function tone() {
    const ctx = audio.current
    if (!ctx || !data.settings.sound) return
    try {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.frequency.value = 660
      gain.gain.setValueAtTime(0.08, ctx.currentTime)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start()
      osc.stop(ctx.currentTime + 0.35)
    } catch {
      /* Audio is optional. */
    }
  }
  function advance(completed: boolean) {
    const endedAt = new Date().toISOString()
    const linkedHabit = completed && kind === 'focus' ? habitId : ''
    const session = {
      id: createId(),
      kind,
      startedAt: startedAt.current || endedAt,
      endedAt,
      completed,
      durationMinutes: completed
        ? duration / 60_000
        : Math.max(
            0,
            (duration -
              (status === 'running' ? remainingMs(endsAt.current, Date.now()) : remaining)) /
              60_000,
          ),
      ...(linkedHabit ? { habitId: linkedHabit } : {}),
      ...(kind === 'focus' && activeTask ? { taskTitle: activeTask.title } : {}),
    }
    const today = localDateISO(new Date())
    onDataChange((current) => ({
      ...current,
      sessions: [...current.sessions, session],
      checkIns:
        linkedHabit &&
        !current.checkIns.some((entry) => entry.habitId === linkedHabit && entry.date === today)
          ? [...current.checkIns, { habitId: linkedHabit, date: today }]
          : current.checkIns,
    }))
    const next =
      kind === 'focus'
        ? nextBreakKind(focusCount + (completed ? 1 : 0), data.settings.longBreakEvery)
        : 'focus'
    const nextDuration = durationFor(next, data.settings)
    const auto =
      completed && (next === 'focus' ? data.settings.autoStartFocus : data.settings.autoStartBreaks)
    setKind(next)
    setRemaining(nextDuration)
    setStatus(auto ? 'running' : 'idle')
    setAnnouncement(
      completed ? `${labels[kind]} complete. ${labels[next]} ready` : `${labels[next]} ready`,
    )
    startedAt.current = auto ? endedAt : ''
    endsAt.current = auto ? Date.now() + nextDuration : 0
    if (completed) tone()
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
    document.title =
      status === 'running' ? `${formatTime(remaining)} · Focus Streak` : originalTitle.current
    return () => {
      document.title = originalTitle.current
    }
  }, [remaining, status])
  function start() {
    unlockSound()
    if (!startedAt.current) startedAt.current = new Date().toISOString()
    endsAt.current = Date.now() + remaining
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
    endsAt.current = 0
    setAnnouncement(`${labels[kind]} ready`)
  }
  function choose(next: SessionKind) {
    setKind(next)
    setStatus('idle')
    setRemaining(durationFor(next, data.settings))
    startedAt.current = ''
    endsAt.current = 0
    setAnnouncement(`${labels[next]} ready`)
  }
  useEffect(() => {
    function key(event: KeyboardEvent) {
      const target = event.target as HTMLElement
      if (
        event.code !== 'Space' ||
        event.repeat ||
        /INPUT|TEXTAREA|SELECT|BUTTON/.test(target.tagName) ||
        target.isContentEditable
      )
        return
      event.preventDefault()
      if (status === 'running') pause()
      else start()
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })
  const progress = duration > 0 ? Math.max(0, Math.min(100, (1 - remaining / duration) * 100)) : 0
  const cycle = Math.max(1, data.settings.longBreakEvery)
  const position = focusCount % cycle
  return (
    <section
      ref={timerPanel}
      role={full ? 'dialog' : undefined}
      aria-modal={full ? true : undefined}
      aria-label="Pomodoro timer"
      className={`timer-card ${kind !== 'focus' ? 'timer-break' : ''} ${full ? 'timer-expanded' : ''}`}
    >
      <div className="radio-screen">
        <div className="timer-top">
          <div className="timer-intro">
            <h2>On Air</h2>
            <p>{labels[kind]} session</p>
          </div>
          {full && <span className="focus-session-label">{labels[kind]} session</span>}
          <button
            ref={focusToggle}
            className="text-button focus-view-toggle"
            onClick={() => setFull(!full)}
          >
            {full && <X size={16} aria-hidden="true" />}
            {full ? 'Exit focus view' : 'Focus view'}
          </button>
        </div>
        <p aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <div className="radio-mascot" aria-hidden="true" />
        <div className="timer-center">
          <div
            className="timer-ring"
            style={{
              background: full
                ? 'none'
                : `conic-gradient(var(${kind === 'focus' ? '--primary' : '--warning'}) ${progress}%, var(--timer-track) ${progress}%)`,
            }}
          >
            <div className="timer-inner">
              <span>
                {status === 'running' ? 'Running' : status === 'paused' ? 'Paused' : 'Ready'}
              </span>
              <strong
                className={formatTime(remaining).length > 5 ? 'timer-long-readout' : undefined}
              >
                {formatTime(remaining)}
              </strong>
            </div>
          </div>
          <progress
            className="sr-only"
            aria-label="Timer progress"
            max={100}
            value={Math.round(progress)}
          />
        </div>
        <p className="current-focus">
          {activeTask && kind === 'focus'
            ? activeTask.title
            : kind === 'focus'
              ? 'No active task'
              : 'Break time'}
        </p>
      </div>
      <div className="radio-controls">
        <fieldset className="mode-switch" aria-label="Timer mode">
          {(Object.keys(labels) as SessionKind[]).map((mode) => (
            <button
              key={mode}
              type="button"
              aria-pressed={kind === mode}
              onClick={() => choose(mode)}
            >
              {labels[mode]}
            </button>
          ))}
        </fieldset>
        <div className="timer-actions">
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
          <Button variant="outline" size="icon" aria-label="Reset timer" onClick={reset}>
            <RotateCcw aria-hidden="true" />
          </Button>
        </div>
      </div>
      {full && (
        <p className="focus-keyboard-hint">
          Space to {status === 'running' ? 'pause' : 'start'} <span aria-hidden="true">·</span> Esc
          to exit
        </p>
      )}
      <div className="timer-footer">
        <div>
          <span className="muted">Cycle progress</span>
          <fieldset
            className="cycle-dots"
            aria-label={`${position} of ${cycle} focus blocks in this cycle`}
          >
            {Array.from({ length: cycle }, (_, i) => (
              <span key={i} className={i < position ? 'filled' : ''} />
            ))}{' '}
            <small>
              {position} / {cycle} sessions
            </small>
          </fieldset>
        </div>
        <label>
          Tick when done
          <span className="habit-link-control">
            <select value={habitId} onChange={(e) => setHabitId(e.target.value)}>
              <option value="">No linked habit</option>
              {data.habits
                .filter((h) => !h.archivedAt)
                .map((h) => (
                  <option key={h.id} value={h.id}>
                    {h.name}
                  </option>
                ))}
            </select>
            <ChevronDown size={16} aria-hidden="true" />
          </span>
        </label>
      </div>
    </section>
  )
}
