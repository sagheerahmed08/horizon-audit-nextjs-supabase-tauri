"use client"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import { FILING_TYPES, type FilingType } from "@/lib/clients/constants"
import { ClientFormField } from "../ClientFormField"
import type { ClientFormValues } from "@/components/clients/form/schema"
import type { ClientFormErrors, UserOption } from "../types"
import { formatUserDisplay } from "../utils"

interface TaxInfoStepProps {
  values: ClientFormValues
  errors: ClientFormErrors
  onChange: <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) => void
  businessTypeOptions: string[]
  businessTypeInput: string
  onBusinessTypeInputChange: (value: string) => void
  onAddBusinessType?: () => void
  businessTypeMessage: string | null
  setBusinessTypeMessage: (value: string | null) => void
  addingBusinessType: boolean
  canEditReportBy: boolean
  managerSearch: string
  onManagerSearchChange: (value: string) => void
  managerMenuOpen: boolean
  setManagerMenuOpen: (state: boolean) => void
  userOptions: UserOption[]
  onSelectManager: (username: string) => void
  currentUserName: string
}

export function TaxInfoStep({
  values,
  errors,
  onChange,
  businessTypeOptions,
  businessTypeInput,
  onBusinessTypeInputChange,
  onAddBusinessType,
  businessTypeMessage,
  setBusinessTypeMessage,
  addingBusinessType,
  canEditReportBy,
  managerSearch,
  onManagerSearchChange,
  managerMenuOpen,
  setManagerMenuOpen,
  userOptions,
  onSelectManager,
  currentUserName,
}: TaxInfoStepProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ClientFormField label="GST Number" required error={errors.gstNumber}>
          <Input value={values.gstNumber} onChange={(event) => onChange("gstNumber", event.target.value)} placeholder="22ABCDE1234F1Z5" />
        </ClientFormField>
        <ClientFormField label="PAN Number" required error={errors.panNumber}>
          <Input value={values.panNumber} onChange={(event) => onChange("panNumber", event.target.value)} placeholder="ABCDE1234F" />
        </ClientFormField>
        <ClientFormField label="Aadhar Number" required error={errors.aadharNumber}>
          <Input value={values.aadharNumber} onChange={(event) => onChange("aadharNumber", event.target.value)} placeholder="1234 5678 9012" maxLength={12} />
        </ClientFormField>
        <ClientFormField label="Filing type" required error={errors.filingType}>
          <Select value={values.filingType} onValueChange={(value: FilingType) => onChange("filingType", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select filing type" />
            </SelectTrigger>
            <SelectContent>
              {FILING_TYPES.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </ClientFormField>
        <ClientFormField label="Business type" required error={errors.businessType}>
          <Select value={values.businessType} onValueChange={(value) => onChange("businessType", value)}>
            <SelectTrigger>
              <SelectValue placeholder="Select business type" />
            </SelectTrigger>
            <SelectContent>
              {businessTypeOptions.map((type) => (
                <SelectItem key={type} value={type}>
                  {type}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {onAddBusinessType ? (
            <>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row sm:items-center">
                <Input
                  value={businessTypeInput}
                  onChange={(event) => {
                    onBusinessTypeInputChange(event.target.value)
                    setBusinessTypeMessage(null)
                  }}
                  placeholder="Add new business type"
                  className="sm:w-72"
                />
                <Button
                  type="button"
                  onClick={onAddBusinessType}
                  disabled={addingBusinessType || businessTypeInput.trim().length === 0}
                >
                  {addingBusinessType ? "Adding..." : "Add"}
                </Button>
              </div>
              {businessTypeMessage ? (
                <p className={cn("mt-1 text-xs", businessTypeMessage.includes("added") ? "text-green-500" : "text-red-500")}>
                  {businessTypeMessage}
                </p>
              ) : null}
            </>
          ) : null}
        </ClientFormField>
      </div>

      {canEditReportBy ? (
        <div className="relative space-y-2">
          <Label htmlFor="client-report-by">Managed by *</Label>
          <Input
            id="client-report-by"
            value={managerSearch}
            onFocus={() => setManagerMenuOpen(true)}
            onBlur={() => setTimeout(() => setManagerMenuOpen(false), 150)}
            onChange={(event) => {
              onManagerSearchChange(event.target.value)
              onChange("reportBy", "")
            }}
            placeholder="Search team members"
          />
          {managerMenuOpen && userOptions.length > 0 ? (
            <div className="absolute z-20 mt-2 max-h-48 w-full overflow-y-auto rounded-md border border-border bg-background shadow-lg">
              {userOptions.map((user) => (
                <button
                  key={user.username}
                  type="button"
                  className="w-full px-3 py-2 text-left text-sm hover:bg-muted"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => onSelectManager(user.username)}
                >
                  <span className="font-medium text-foreground">{user.fullName ?? user.username}</span>
                  <span className="block text-xs text-muted-foreground">{user.username}</span>
                </button>
              ))}
            </div>
          ) : null}
          {values.reportBy ? (
            <p className="text-xs text-muted-foreground">
              Assigned to: <span className="font-semibold text-foreground">{formatUserDisplay(values.reportBy, userOptions)}</span>
            </p>
          ) : null}
          {errors.reportBy ? <p className="text-xs text-red-500">{errors.reportBy}</p> : null}
        </div>
      ) : (
        <ClientFormField label="Managed by" error={errors.reportBy}>
          <Input value={values.reportBy || currentUserName} readOnly disabled className="bg-muted/40" />
          <p className="text-xs text-muted-foreground">Assigned automatically to your account.</p>
        </ClientFormField>
      )}
    </div>
  )
}
