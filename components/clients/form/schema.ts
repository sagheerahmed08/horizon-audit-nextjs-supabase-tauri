import { z } from "zod"
import { CLIENT_STATUS_OPTIONS, FILING_TYPES } from "@/lib/clients/constants"

const FILING_TYPES_ENUM = z.enum(FILING_TYPES as [string, ...string[]])
const STATUS_ENUM = z.enum(CLIENT_STATUS_OPTIONS as ["active", "inactive"])

export const ClientFormSchema = z.object({
  name: z.string().min(2, "Client name is required"),
  email: z.string().email("Enter a valid email"),
  phone: z.string().min(6, "Phone number looks too short"),
  altPhone: z.string().optional().default(""),
  address: z.string().min(5, "Address is required"),
  gstNumber: z.string().min(10, "GST number looks invalid"),
  panNumber: z.string().min(10, "PAN number looks invalid"),
  aadharNumber: z.string().min(12, "Aadhar number must be 12 digits").max(12, "Aadhar number must be 12 digits"),
  filingType: FILING_TYPES_ENUM,
  businessType: z.string().min(2, "Business type is required"),
  bankName: z.string().optional().default(""),
  mailId: z.string().email("Invalid mail id").optional().or(z.literal("")),
  mailPassword: z.string().optional().or(z.literal("")),
  userId: z.string().optional().or(z.literal("")),
  userPassword: z.string().optional().or(z.literal("")),
  reportBy: z.string().min(1, "Select a manager"),
  status: STATUS_ENUM,
})

export type ClientFormValues = z.infer<typeof ClientFormSchema>

