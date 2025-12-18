import type { InvoiceStatus } from "./utils"

export interface InvoiceItem {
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

export interface InvoiceRecord {
  id: string
  number: string
  client: string
  clientId: number | null
  amount: number
  status: InvoiceStatus
  createdDate: string
  modeOfPayment: string
  items: InvoiceItem[]
  notes: string
  createdBy: string | null
}

export interface OrganizationSettings {
  orgName: string
  address: string
  email: string
  phone: string
}

export interface InvoiceFilters {
  search: string
  status: InvoiceStatus | "all"
  createdBy: string
  datePreset: DatePreset
  issuedFrom: string
  issuedTo: string
}

export type DatePreset = "all" | "today" | "week" | "month" | "year" | "custom"

export interface InvoiceStats {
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
