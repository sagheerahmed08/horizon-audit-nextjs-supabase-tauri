export interface ClientDetailRecord {
  id: string
  name: string
  email: string
  phone: string
  altPhone: string
  address: string
  gstNumber: string
  panNumber: string
  aadharNumber: string
  filingType: string
  businessType: string
  bankName: string
  mailId: string
  mailPassword: string
  userId: string
  userPassword: string
  managedBy: string
  status: "active" | "inactive"
  joinDate: string
}
