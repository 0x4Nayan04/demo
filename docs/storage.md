# Storage

Focus Streak stores all data in the browser under the localStorage key `focus-streak:v1`.

The value is a `StoredData` object:

| Field | Shape |
| --- | --- |
| `version` | `1` |
| `habits` | `Habit[]` |
| `checkIns` | `CheckIn[]` |
| `sessions` | `FocusSession[]` |
| `settings` | `Settings` |

`Habit` has `id`, `name`, `color` (`coral`, `mint`, `violet`, `amber`, `sky`, or `pink`), `createdAt` (ISO timestamp), and optional `archivedAt`.

`CheckIn` has `habitId` and `date`.

`FocusSession` has `id`, `kind` (`focus`, `shortBreak`, or `longBreak`), `startedAt`, `endedAt`, `completed`, and optional `habitId`.

`Settings` has `focusMinutes` (default 25), `shortBreakMinutes` (default 5), `longBreakMinutes` (default 15), `longBreakEvery` (default 4), `theme` (`light`, `dark`, or `system`), and `sound` (default `true`).

Check-in dates are `YYYY-MM-DD`.
