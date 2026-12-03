import { describe, expect, it, vi } from 'vitest'
import { applyTheme, readTheme } from './theme'

describe('applyTheme', () => {
  it('stores the choice and resolves system from the current color scheme', () => {
    vi.stubGlobal(
      'matchMedia',
      vi.fn((query: string) => ({
        matches: query === '(prefers-color-scheme: dark)',
        media: query,
      })),
    )

    expect(applyTheme('light')).toBe('light')
    expect(localStorage.getItem('focus-streak-theme')).toBe('light')
    expect(document.documentElement.classList.contains('dark')).toBe(false)
    expect(document.documentElement.dataset.theme).toBe('light')

    expect(applyTheme('dark')).toBe('dark')
    expect(readTheme()).toBe('dark')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')

    expect(applyTheme('system')).toBe('dark')
    expect(localStorage.getItem('focus-streak-theme')).toBe('system')
    expect(document.documentElement.classList.contains('dark')).toBe(true)
    expect(document.documentElement.dataset.theme).toBe('dark')
  })
})
