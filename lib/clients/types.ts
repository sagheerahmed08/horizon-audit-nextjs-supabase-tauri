import type { FilingType, ClientStatus } from "./constants"

export interface ClientRecord {
  id: string
  name: string
  email: string
  phone: string
  altPhone: string
  address: string
  gstNumber: string
  panNumber: string
  aadharNumber: string
  filingType: FilingType
  businessType: string
  bankName: string
  mailId: string
  mailPassword: string
  userId: string
  userPassword: string
  reportBy: string
  status: ClientStatus
  joinDate: string
}

export interface ClientFilterState {
  search: string
  businessType: string
  filing: string
  status: "all" | ClientStatus
  manager: string
}

