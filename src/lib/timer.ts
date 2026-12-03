export function remainingMs(endsAt: number, now: number): number {
  const remaining = endsAt - now
  return remaining > 0 ? remaining : 0
}

export function endsAtFrom(now: number, durationMs: number): number {
  return now + durationMs
}

export function nextBreakKind(completedFocusBlocks: number): 'shortBreak' | 'longBreak' {
  return completedFocusBlocks % 3 === 0 ? 'longBreak' : 'shortBreak'
}
