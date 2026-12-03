function SlotFrame({ label }: { label: string }) {
  return (
    <section className="rounded-lg border border-border bg-background p-4 text-sm text-muted-foreground">
      <p>{label}</p>
    </section>
  )
}

export function HabitsSlot() {
  return <SlotFrame label="Habits will go here." />
}

export function TimerSlot() {
  return <SlotFrame label="Timer will go here." />
}
