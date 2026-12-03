export type ThemeChoice = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'

const storageKey = 'focus-streak-theme'

export function readTheme(): ThemeChoice {
  const stored = localStorage.getItem(storageKey)
  switch (stored) {
    case 'light':
    case 'dark':
    case 'system':
      return stored
    default:
      return 'system'
  }
}

export function resolveTheme(choice: ThemeChoice): ResolvedTheme {
  switch (choice) {
    case 'light':
      return 'light'
    case 'dark':
      return 'dark'
    case 'system':
      return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
    default: {
      const unreachable: never = choice
      return unreachable
    }
  }
}

export function applyTheme(choice: ThemeChoice): ResolvedTheme {
  const resolved = resolveTheme(choice)
  const root = document.documentElement
  root.classList.toggle('dark', resolved === 'dark')
  root.dataset.theme = resolved
  localStorage.setItem(storageKey, choice)
  return resolved
}
