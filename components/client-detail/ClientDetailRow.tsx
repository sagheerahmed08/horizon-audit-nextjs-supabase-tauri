"use client"

interface ClientDetailRowProps {
  label: string
  value?: string | null
}

export function ClientDetailRow({ label, value }: ClientDetailRowProps) {
  return (
    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs uppercase tracking-wide text-muted-foreground/80">{label}</span>
      <span className="break-all text-sm font-medium text-foreground">{value && value.trim().length > 0 ? value : "—"}</span>
    </div>
  )
}
