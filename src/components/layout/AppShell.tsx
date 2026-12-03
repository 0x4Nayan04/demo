import { useEffect, useState, type Dispatch, type SetStateAction } from 'react'
import { ThemeToggle } from '@/components/layout/ThemeToggle'
import { HabitPanel } from '@/features/habits/HabitPanel'
import { TimerPanel } from '@/features/timer/TimerPanel'
import { load, save } from '@/lib/storage'
import type { StoredData } from '@/types'
import { Toaster } from '@/components/ui/sonner'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'

type ShellView = 'today' | 'history'

function toShellView(value: string): ShellView {
  switch (value) {
    case 'today':
    case 'history':
      return value
    default:
      return 'today'
  }
}

function AppHeader({ view }: { view: ShellView }) {
  const [today] = useState(() => new Date().toLocaleDateString('en-US'))

  return (
    <header className="border-b border-border pb-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">Focus Streak</h1>
        <div className="flex flex-wrap items-center gap-3">
          <TabsList variant="line" aria-label="Views">
            <TabsTrigger value="today">Today</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
          </TabsList>
          <ThemeToggle />
        </div>
      </div>
      {view === 'today' ? <p className="pt-3 text-sm">{today}</p> : null}
    </header>
  )
}

function TodayView({
  data,
  onDataChange,
}: {
  data: StoredData
  onDataChange: Dispatch<SetStateAction<StoredData>>
}) {
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
      <div className="order-2 min-w-0 lg:order-1">
        <HabitPanel data={data} onDataChange={onDataChange} />
      </div>
      <div className="order-1 min-w-0 lg:order-2">
        <TimerPanel data={data} onDataChange={onDataChange} />
      </div>
    </div>
  )
}

function HistoryView() {
  return (
    <section className="rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
      <p>History will go here.</p>
    </section>
  )
}

export function AppShell() {
  const [view, setView] = useState<ShellView>('today')
  const [data, setData] = useState(load)
  useEffect(() => {
    save(data)
  }, [data])

  return (
    <>
      <Tabs
        value={view}
        onValueChange={(value) => setView(toShellView(value))}
        className="mx-auto min-h-svh w-full max-w-[1080px] bg-background px-4 py-6 sm:px-6"
      >
        <AppHeader view={view} />
        <TabsContent value="today" forceMount className="pt-6 data-[state=inactive]:hidden">
          <TodayView data={data} onDataChange={setData} />
        </TabsContent>
        <TabsContent value="history" className="pt-6">
          <HistoryView />
        </TabsContent>
      </Tabs>
      <Toaster />
    </>
  )
}
