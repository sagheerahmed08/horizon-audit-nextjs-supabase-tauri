"use client"

import type { PropsWithChildren } from "react"
import { Label } from "@/components/ui/label"
import { cn } from "@/lib/utils"

interface ClientFormFieldProps extends PropsWithChildren {
  label: string
  required?: boolean
  error?: string
  className?: string
}

export function ClientFormField({ label, required, error, className, children }: ClientFormFieldProps) {
  return (
    <div className={cn(className)}>
      <Label className="text-sm font-medium text-foreground">
        {label} {required ? <span className="text-red-500">*</span> : null}
      </Label>
      <div className="mt-2 space-y-2">{children}</div>
      {error ? <p className="mt-1 text-xs text-red-500">{error}</p> : null}
    </div>
  )
}
