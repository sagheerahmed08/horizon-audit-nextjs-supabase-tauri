"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ClientFormField } from "../ClientFormField"
import type { ClientFormValues } from "@/components/clients/form/schema"
import type { ClientFormErrors } from "../types"
import { CLIENT_STATUS_OPTIONS } from "@/lib/clients/constants"

interface OtherDetailsStepProps {
  values: ClientFormValues
  errors: ClientFormErrors
  onChange: <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) => void
  canEditStatus: boolean
}

export function OtherDetailsStep({ values, errors, onChange, canEditStatus }: OtherDetailsStepProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:w-1/2">
      <ClientFormField label="Status" error={errors.status}>
        <Select value={values.status} onValueChange={(value: ClientFormValues["status"]) => onChange("status", value)} disabled={!canEditStatus}>
          <SelectTrigger>
            <SelectValue placeholder="Select status" />
          </SelectTrigger>
          <SelectContent>
            {CLIENT_STATUS_OPTIONS.map((status) => (
              <SelectItem key={status} value={status}>
                {status}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {!canEditStatus ? <p className="text-xs text-muted-foreground">Status updates can only be performed by a founder.</p> : null}
      </ClientFormField>
    </div>
  )
}
