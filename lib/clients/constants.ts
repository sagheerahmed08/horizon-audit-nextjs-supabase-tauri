export const DEFAULT_BUSINESS_TYPES = [
  "Retail and wholesale",
  "Liquor store",
  "Petrol bunk",
  "Contractor",
  "Hotel and room",
] as const

export const FILING_TYPES = ["Monthly", "Quarterly", "VAT", "Composition"] as const

export const CLIENT_STATUS_OPTIONS = ["active", "inactive"] as const

export type FilingType = (typeof FILING_TYPES)[number]
export type ClientStatus = (typeof CLIENT_STATUS_OPTIONS)[number]

