"use client"

import { useState } from "react"
import { Switch } from "@/components/ui/switch"
import { cn } from "@/lib/utils"

interface UserStatusToggleProps {
  checked: boolean
  onChange: (value: boolean) => Promise<void>
  disabled?: boolean
  className?: string
}

export function UserStatusToggle({ checked, onChange, disabled, className }: UserStatusToggleProps) {
  const [pending, setPending] = useState(false)

  const handleToggle = async (value: boolean) => {
    setPending(true)
    try {
      await onChange(value)
    } catch (error) {
      console.error("Failed to toggle user status", error)
    } finally {
      setPending(false)
    }
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Switch
        checked={checked}
        disabled={disabled || pending}
        onCheckedChange={handleToggle}
        aria-label={checked ? "Deactivate user" : "Activate user"}
        className={pending ? "opacity-70" : undefined}
      />
      <span className="text-xs text-muted-foreground">{checked ? "Active" : "Inactive"}</span>
    </div>
  )
}
