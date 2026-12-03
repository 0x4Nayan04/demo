import { ThemeToggle } from '@/components/layout/ThemeToggle'

export default function App() {
  return (
    <main className="mx-auto max-w-5xl p-6">
      <header className="flex items-center justify-between gap-4 border-b border-border pb-4">
        <h1 className="text-2xl font-semibold">Focus Streak</h1>
        <ThemeToggle />
      </header>
    </main>
  )
}
