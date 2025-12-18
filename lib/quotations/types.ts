import type { QuotationStatus } from "./utils"

export interface QuotationItem {
  id: string
  description: string
  amount: number
  period: string
  periodEnabled?: boolean
  periodFormat?: "month-year" | "fy" | "custom" | null // Internal: format being used
  periodData?: {
    startMonth?: string
    startYear?: string
    endMonth?: string
    endYear?: string
    customText?: string
  }
}

export interface QuotationRecord {
  id: string
  number: string
  client: string
  clientId: number | null
  amount: number
  status: QuotationStatus
  createdDate: string
  expiryDate: string
  items: QuotationItem[]
  notes: string
  createdBy: string | null
}

export interface OrganizationSettings {
  orgName: string
  address: string
  email: string
  phone: string
}

export interface QuotationFilters {
  search: string
  status: QuotationStatus | "all"
  createdBy: string
  datePreset: DatePreset
  issuedFrom: string
  issuedTo: string
}

export type DatePreset = "all" | "today" | "week" | "month" | "year" | "custom"

export interface QuotationStats {
  filteredTotal: number
  overallTotal: number
  acceptedTotal: number
  pendingTotal: number
  rejectedTotal: number
}

export interface CreatorSummaryEntry {
  username: string
  display: string
  count: number
  total: number
}

}
