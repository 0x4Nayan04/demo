export function remainingMs(endsAt: number, now: number): number {
  return Math.max(0, endsAt - now)
}
export function endsAtFrom(now: number, durationMs: number): number {
  return now + durationMs
}
export function nextBreakKind(
  completedFocusBlocks: number,
  cadence = 4,
): 'shortBreak' | 'longBreak' {
  return completedFocusBlocks % cadence === 0 ? 'longBreak' : 'shortBreak'
}
