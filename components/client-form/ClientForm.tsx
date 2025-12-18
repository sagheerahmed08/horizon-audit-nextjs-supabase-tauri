"use client"

import { useEffect, useMemo, useState, useRef } from "react"
import { Tabs, TabsContent } from "@/components/ui/tabs"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { ClientFormSchema, type ClientFormValues } from "@/components/clients/form/schema"
import { FILING_TYPES } from "@/lib/clients/constants"
import { useToast } from "@/hooks/use-toast"
import { BasicInfoStep } from "./ClientFormSteps/BasicInfo"
import { TaxInfoStep } from "./ClientFormSteps/TaxInfo"
import { AccessInfoStep } from "./ClientFormSteps/AccessInfo"
import { OtherDetailsStep } from "./ClientFormSteps/OtherDetails"
import { formatUserDisplay, mapErrorToStep } from "./utils"
import { STEP_ORDER, type StepKey, type ClientFormErrors, type UserOption } from "./types"

export interface ClientFormProps {
  mode: "create" | "edit"
  initialValues?: Partial<ClientFormValues>
  submitting?: boolean
  businessTypeOptions?: string[]
  onCancelAction: () => void
  onSubmitAction: (values: ClientFormValues) => Promise<void> | void
  canEditReportBy?: boolean
  currentUserName?: string
  canEditStatus?: boolean
  userOptions?: UserOption[]
  onCreateBusinessType?: (value: string) => Promise<{ success: boolean; message?: string }>
}

const DEFAULT_VALUES: ClientFormValues = {
  name: "",
  email: "",
  phone: "",
  altPhone: "",
  address: "",
  gstNumber: "",
  panNumber: "",
  aadharNumber: "",
  filingType: FILING_TYPES[0] ?? "Monthly",
  businessType: "Retail and wholesale",
  bankName: "",
  mailId: "",
  mailPassword: "",
  userId: "",
  userPassword: "",
  reportBy: "",
  status: "active",
}

export function ClientForm({
  mode,
  initialValues,
  submitting = false,
  businessTypeOptions = [
    "Retail and wholesale",
    "Liquor store",
    "Petrol bunk",
    "Contractor",
    "Hotel and room",
  ],
  onCancelAction,
  onSubmitAction,
  canEditReportBy = false,
  currentUserName = "",
  canEditStatus = false,
  userOptions = [],
  onCreateBusinessType,
}: ClientFormProps) {
  const { toast } = useToast()

  const mergedInitial = useMemo(
    () => ({
      ...DEFAULT_VALUES,
      ...initialValues,
      reportBy: canEditReportBy ? initialValues?.reportBy ?? "" : currentUserName,
      status: canEditStatus ? initialValues?.status ?? "active" : "active",
    }),
    [initialValues, canEditReportBy, currentUserName, canEditStatus],
  )

  const [values, setValues] = useState<ClientFormValues>(mergedInitial)
  const [activeStep, setActiveStep] = useState<StepKey>(STEP_ORDER[0])
  const [errors, setErrors] = useState<ClientFormErrors>({})
  const [showUserPassword, setShowUserPassword] = useState(false)
  const [showMailPassword, setShowMailPassword] = useState(false)
  const [managerSearch, setManagerSearch] = useState("")
  const [managerMenuOpen, setManagerMenuOpen] = useState(false)
  const [businessTypeInput, setBusinessTypeInput] = useState("")
  const [businessTypeMessage, setBusinessTypeMessage] = useState<string | null>(null)
  const [addingBusinessType, setAddingBusinessType] = useState(false)
  
  // Use ref to track the last initialValues to detect actual changes
  const lastInitialValuesRef = useRef<string>("")

  const businessTypeSelectOptions = useMemo(
    () => Array.from(new Set((businessTypeOptions ?? []).map((option) => option.trim()).filter(Boolean))),
    [businessTypeOptions],
  )

  // Only reset values when initialValues actually changes (when switching clients or mode)
  // Use a ref to track the form's initial state to prevent unnecessary resets
  useEffect(() => {
    // Create a stable key from initialValues to detect actual changes
    const currentKey = `${mode}-${(initialValues as any)?.id || 'new'}-${initialValues?.name || ''}`
    const lastKey = lastInitialValuesRef.current
    
    // Only reset if this is a different form instance (different client or mode change)
    if (currentKey !== lastKey) {
      const merged = { ...DEFAULT_VALUES, ...initialValues }
      if (!canEditReportBy) merged.reportBy = currentUserName
      if (!canEditStatus) merged.status = "active"
      if (!merged.businessType && businessTypeSelectOptions.length) {
        merged.businessType = businessTypeSelectOptions[0]
      }
      setValues(merged)
      lastInitialValuesRef.current = currentKey
    }
  }, [initialValues, canEditReportBy, currentUserName, canEditStatus, businessTypeSelectOptions, mode])

  useEffect(() => {
    if (!canEditReportBy) {
      setManagerSearch(values.reportBy || currentUserName)
      return
    }
    const display = formatUserDisplay(values.reportBy, userOptions)
    setManagerSearch(display || values.reportBy || "")
  }, [values.reportBy, canEditReportBy, currentUserName, userOptions])

  useEffect(() => {
    if (!values.businessType && businessTypeSelectOptions.length) {
      setValues((prev) => ({ ...prev, businessType: businessTypeSelectOptions[0] }))
    }
  }, [businessTypeSelectOptions, values.businessType])

  const updateField = <K extends keyof ClientFormValues>(key: K, value: ClientFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: value }))
    setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const filteredUserOptions = useMemo(() => {
    if (!canEditReportBy) return []
    const search = managerSearch.trim().toLowerCase()
    if (!search) return userOptions.slice(0, 8)
    return userOptions
      .filter((option) => {
        const full = option.fullName?.toLowerCase() ?? ""
        const username = option.username.toLowerCase()
        return username.includes(search) || full.includes(search)
      })
      .slice(0, 8)
  }, [managerSearch, userOptions, canEditReportBy])

  const canAdvanceFromBasic =
    values.name.trim().length > 1 && values.email.trim().length > 0 && values.phone.trim().length > 0
  const canAdvanceFromTax =
    values.gstNumber.trim().length > 0 &&
    values.panNumber.trim().length > 0 &&
    values.aadharNumber.trim().length > 0 &&
    values.businessType.trim().length > 0 &&
    values.reportBy.trim().length > 0

  const validateAndSubmit = async () => {
    const parsed = ClientFormSchema.safeParse(values)
    if (!parsed.success) {
      const fieldErrors: ClientFormErrors = {}
      parsed.error.issues.forEach((issue) => {
        const key = issue.path[0] as keyof ClientFormValues
        fieldErrors[key] = issue.message
      })
      setErrors(fieldErrors)
      setActiveStep(mapErrorToStep(parsed.error.issues[0]?.path?.[0] as keyof ClientFormValues))
      toast({ title: "Please correct highlighted fields", variant: "destructive" })
      return
    }
    await onSubmitAction(parsed.data)
  }

  const handleAddBusinessType = async () => {
    if (!onCreateBusinessType) return
    const trimmed = businessTypeInput.trim()
    if (!trimmed) {
      setBusinessTypeMessage("Enter a business type")
      return
    }
    setAddingBusinessType(true)
    try {
      const result = await onCreateBusinessType(trimmed)
      if (result.success) {
        setBusinessTypeInput("")
        setBusinessTypeMessage("Business type added")
        updateField("businessType", trimmed)
      } else {
        setBusinessTypeMessage(result.message ?? "Unable to add business type")
      }
    } finally {
      setAddingBusinessType(false)
    }
  }

  const handleManagerSelect = (username: string) => {
    updateField("reportBy", username)
    setManagerSearch(formatUserDisplay(username, userOptions))
    setManagerMenuOpen(false)
  }

  return (
    <div className="space-y-6">
      <ProgressStepper activeStep={activeStep} />

      <Tabs value={activeStep} className="space-y-4">
        <TabsContent value="basic">
          <BasicInfoStep values={values} errors={errors} onChange={updateField} />
          <StepperActions
            onBack={onCancelAction}
            backLabel="Cancel"
            onNext={() => setActiveStep("tax")}
            nextDisabled={!canAdvanceFromBasic || submitting}
            nextLabel="Next: Tax Info"
          />
        </TabsContent>

        <TabsContent value="tax">
          <TaxInfoStep
            values={values}
            errors={errors}
            onChange={updateField}
            businessTypeOptions={businessTypeSelectOptions}
            businessTypeInput={businessTypeInput}
            onBusinessTypeInputChange={setBusinessTypeInput}
            onAddBusinessType={onCreateBusinessType ? handleAddBusinessType : undefined}
            businessTypeMessage={businessTypeMessage}
            setBusinessTypeMessage={setBusinessTypeMessage}
            addingBusinessType={addingBusinessType}
            canEditReportBy={canEditReportBy}
            managerSearch={managerSearch}
            onManagerSearchChange={setManagerSearch}
            managerMenuOpen={managerMenuOpen}
            setManagerMenuOpen={setManagerMenuOpen}
            userOptions={filteredUserOptions}
            onSelectManager={handleManagerSelect}
            currentUserName={currentUserName}
          />
          <StepperActions
            onBack={() => setActiveStep("basic")}
            backLabel="Back"
            onNext={() => setActiveStep("access")}
            nextDisabled={!canAdvanceFromTax || submitting}
            nextLabel="Next: Access Info"
            showCancel
            onCancel={onCancelAction}
            submitting={submitting}
          />
        </TabsContent>

        <TabsContent value="access">
          <AccessInfoStep
            values={values}
            errors={errors}
            onChange={updateField}
            showMailPassword={showMailPassword}
            toggleMailPassword={() => setShowMailPassword((prev) => !prev)}
            showUserPassword={showUserPassword}
            toggleUserPassword={() => setShowUserPassword((prev) => !prev)}
          />
          <StepperActions
            onBack={() => setActiveStep("tax")}
            backLabel="Back"
            onNext={() => setActiveStep("other")}
            nextLabel="Next: Other Details"
            showCancel
            onCancel={onCancelAction}
            submitting={submitting}
          />
        </TabsContent>

        <TabsContent value="other">
          <OtherDetailsStep values={values} errors={errors} onChange={updateField} canEditStatus={canEditStatus} />
        </TabsContent>
      </Tabs>

      {activeStep === "other" ? (
        <>
          <Separator />
          <div className="flex items-center justify-between">
            <Button type="button" variant="outline" onClick={onCancelAction} disabled={submitting}>
              Cancel
            </Button>
            <Button type="button" onClick={validateAndSubmit} disabled={submitting}>
              {submitting
                ? mode === "edit"
                  ? "Saving..."
                  : "Creating..."
                : mode === "edit"
                  ? "Save Changes"
                  : "Create Client"}
            </Button>
          </div>
        </>
      ) : null}
    </div>
  )
}

function ProgressStepper({ activeStep }: { activeStep: StepKey }) {
  const steps = [
    { key: "basic" as StepKey, label: "Basic" },
    { key: "tax" as StepKey, label: "Tax" },
    { key: "access" as StepKey, label: "Access" },
    { key: "other" as StepKey, label: "Other" },
  ]

  const activeIndex = steps.findIndex((step) => step.key === activeStep)

  return (
    <div className="flex items-center gap-3">
      {steps.map((step, index) => (
        <div key={step.key} className="flex-1">
          <div className={`h-2 rounded-full bg-muted ${index <= activeIndex ? "bg-primary" : ""}`.trim()}></div>
          <p className={`mt-2 text-xs text-muted-foreground ${index === activeIndex ? "text-foreground font-medium" : ""}`.trim()}>
            {step.label}
          </p>
        </div>
      ))}
    </div>
  )
}

interface StepperActionsProps {
  onBack: () => void
  backLabel: string
  onNext?: () => void
  nextLabel?: string
  nextDisabled?: boolean
  showCancel?: boolean
  onCancel?: () => void
  submitting?: boolean
}

function StepperActions({ onBack, backLabel, onNext, nextLabel, nextDisabled, showCancel, onCancel, submitting }: StepperActionsProps) {
  return (
    <div className="mt-6 flex items-center justify-between">
      <div className="flex gap-2">
        <Button type="button" variant="outline" onClick={onBack} disabled={submitting}>
          {backLabel}
        </Button>
        {showCancel && onCancel ? (
          <Button type="button" variant="outline" onClick={onCancel} disabled={submitting}>
            Cancel
          </Button>
        ) : null}
      </div>
      {onNext && nextLabel ? (
        <Button type="button" onClick={onNext} disabled={nextDisabled}>
          {nextLabel}
        </Button>
      ) : null}
    </div>
  )
}

export default ClientForm
