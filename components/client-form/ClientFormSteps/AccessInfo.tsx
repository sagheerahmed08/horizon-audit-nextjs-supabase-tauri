"use client"

import { ChangeEvent } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ClientFormField } from "../ClientFormField"
import type { ClientFormValues } from "@/components/clients/form/schema"
import type { ClientFormErrors } from "../types"

interface AccessInfoStepProps {
  values: ClientFormValues
  errors: ClientFormErrors
  onChange: <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) => void
  showMailPassword: boolean
  toggleMailPassword: () => void
  showUserPassword: boolean
  toggleUserPassword: () => void
}

export function AccessInfoStep({
  values,
  errors,
  onChange,
  showMailPassword,
  toggleMailPassword,
  showUserPassword,
  toggleUserPassword,
}: AccessInfoStepProps) {
  const handleChange = (field: keyof ClientFormValues) => (event: ChangeEvent<HTMLInputElement>) => {
    onChange(field, event.target.value as ClientFormValues[typeof field])
  }

  return (
    <div className="grid grid-cols-1 gap-4">
      <ClientFormField label="Bank Name" error={errors.bankName}>
        <Input value={values.bankName} onChange={handleChange("bankName")} placeholder="Bank name" />
      </ClientFormField>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ClientFormField label="Mail ID" error={errors.mailId}>
          <Input value={values.mailId} onChange={handleChange("mailId")} placeholder="finance@client.com" />
        </ClientFormField>
        <ClientFormField label="Mail Password" error={errors.mailPassword}>
          <div className="flex gap-2">
            <Input
              value={values.mailPassword}
              type={showMailPassword ? "text" : "password"}
              onChange={handleChange("mailPassword")}
              placeholder="••••••"
            />
            <Button type="button" variant="outline" size="icon" onClick={toggleMailPassword}>
              <span className="sr-only">Toggle mail password visibility</span>
              {showMailPassword ? "🙈" : "👁"}
            </Button>
          </div>
        </ClientFormField>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ClientFormField label="User ID" error={errors.userId}>
          <Input value={values.userId} onChange={handleChange("userId")} placeholder="client.portal" />
        </ClientFormField>
        <ClientFormField label="User Password" error={errors.userPassword}>
          <div className="flex gap-2">
            <Input
              value={values.userPassword}
              type={showUserPassword ? "text" : "password"}
              onChange={handleChange("userPassword")}
              placeholder="••••••"
            />
            <Button type="button" variant="outline" size="icon" onClick={toggleUserPassword}>
              <span className="sr-only">Toggle user password visibility</span>
              {showUserPassword ? "🙈" : "👁"}
            </Button>
          </div>
        </ClientFormField>
      </div>
    </div>
  )
}
