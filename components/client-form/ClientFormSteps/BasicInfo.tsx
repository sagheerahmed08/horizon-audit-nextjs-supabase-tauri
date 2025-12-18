"use client"

import { ChangeEvent } from "react"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { ClientFormField } from "../ClientFormField"
import type { ClientFormValues } from "@/components/clients/form/schema"
import type { ClientFormErrors } from "../types"

interface BasicInfoStepProps {
  values: ClientFormValues
  errors: ClientFormErrors
  onChange: <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) => void
}

export function BasicInfoStep({ values, errors, onChange }: BasicInfoStepProps) {
  const handleChange = (field: keyof ClientFormValues) => (event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onChange(field, event.target.value as ClientFormValues[typeof field])
  }

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ClientFormField label="Client name" required error={errors.name}>
        <Input id="client-name" value={values.name} onChange={handleChange("name")} placeholder="Client Name" />
      </ClientFormField>
      <ClientFormField label="Email" required error={errors.email}>
        <Input id="client-email" type="email" value={values.email} onChange={handleChange("email")} placeholder="client@email.com" />
      </ClientFormField>
      <ClientFormField label="Primary phone" required error={errors.phone}>
        <Input id="client-phone" value={values.phone} onChange={handleChange("phone")} placeholder="Phone" />
      </ClientFormField>
      <ClientFormField label="Alternate phone" error={errors.altPhone}>
        <Input id="client-alt-phone" value={values.altPhone} onChange={handleChange("altPhone")} placeholder="Alternate" />
      </ClientFormField>
      <ClientFormField label="Address" className="sm:col-span-2" error={errors.address}>
        <Textarea id="client-address" value={values.address} onChange={handleChange("address")} placeholder="Address" className="min-h-[96px]" />
      </ClientFormField>
    </div>
  )
}
