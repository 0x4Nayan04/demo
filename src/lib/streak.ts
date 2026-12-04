export function currentStreak(dates: string[], today: string): number {
  if (dates.length === 0) {
    return 0
  }

  const present = new Set(dates)
  let cursor = present.has(today) ? today : dayBefore(today)
  let count = 0
  while (present.has(cursor)) {
    count += 1
    cursor = dayBefore(cursor)
  }
  return count
}

export function longestStreak(dates: string[]): number {
  const unique = [...new Set(dates)].sort()
  const first = unique[0]
  if (first === undefined) {
    return 0
  }

  let longest = 1
  let run = 1
  for (let index = 1; index < unique.length; index += 1) {
    const previous = unique[index - 1]
    const current = unique[index]
    if (previous !== undefined && current !== undefined && dayBefore(current) === previous) {
      run += 1
      if (run > longest) {
        longest = run
      }
    } else {
      run = 1
    }
  }
  return longest
}

function dayBefore(iso: string): string {
  const [year, month, day] = iso.split('-')
  const utc = Date.UTC(Number(year), Number(month) - 1, Number(day) - 1)
  return new Date(utc).toISOString().slice(0, 10)
}
