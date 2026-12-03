import type { Settings, StoredData } from '@/types'

const STORAGE_KEY = 'focus-streak:v1'

export function createId(): string {
  return crypto.randomUUID()
}

export function defaultData(): StoredData {
  return {
    version: 1,
    habits: [],
    checkIns: [],
    sessions: [],
    settings: defaultSettings(),
  }
}

export function load(): StoredData {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (raw === null) {
    return defaultData()
  }
  return migrate(JSON.parse(raw))
}

export function save(data: StoredData): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(data))
}

export function migrate(raw: unknown): StoredData {
  const incoming = raw as {
    habits?: StoredData['habits']
    checkIns?: StoredData['checkIns']
    sessions?: StoredData['sessions']
    settings: Settings
  }
  const settings = incoming.settings
  return {
    version: 1,
    habits: incoming.habits ?? [],
    checkIns: incoming.checkIns ?? [],
    sessions: incoming.sessions ?? [],
    settings: {
      focusMinutes: settings.focusMinutes,
      shortBreakMinutes: settings.shortBreakMinutes,
      longBreakMinutes: settings.longBreakMinutes,
      longBreakEvery: settings.longBreakEvery,
      theme: settings.theme,
      sound: settings.sound,
    },
  }
}

function defaultSettings(): Settings {
  return {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakEvery: 4,
    theme: 'system',
    sound: true,
  }
}
