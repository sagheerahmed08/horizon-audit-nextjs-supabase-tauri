export interface IncomeTaxClient {
  id: number
  file_number: string
  name: string
  address: string
  pan: string
  father_name: string
  dob: string // Date as ISO string
  ph_no: string
  created_at: string
  updated_at: string
}

export interface IncomeTaxClientYear {
  id: number
  client_id: number
  year: string // Format: "2024-25"
  last_file: string | null // ISO timestamp string
  fees: number | null
  payment_status: "paid" | "not_paid"
  created_at: string
  updated_at: string
}

export interface IncomeTaxClientWithYear extends IncomeTaxClient {
  yearData?: IncomeTaxClientYear
}




