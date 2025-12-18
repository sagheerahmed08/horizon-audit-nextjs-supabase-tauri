"use client"

import type { ClientFormValues } from "@/components/clients/form/schema"
import type { StepKey, ClientFormErrors, UserOption } from "./types"

export function formatUserDisplay(username: string, userOptions: UserOption[]) {
  if (!username) return ""
  const match = userOptions.find((user) => user.username === username)
  if (!match) return username
  return match.fullName ? `${match.fullName} (${match.username})` : match.username
}

export function mapErrorToStep(field?: keyof ClientFormValues): StepKey {
  switch (field) {
    case "name":
    case "email":
    case "phone":
    case "altPhone":
    case "address":
      return "basic"
    case "gstNumber":
    case "panNumber":
    case "filingType":
    case "businessType":
    case "reportBy":
      return "tax"
    case "bankName":
    case "mailId":
    case "mailPassword":
    case "userId":
    case "userPassword":
      return "access"
    case "status":
    default:
      return "other"
  }
}

export function clearFieldErrors(errors: ClientFormErrors, key: keyof ClientFormValues) {
  if (!errors[key]) return errors
  return { ...errors, [key]: undefined }
}
