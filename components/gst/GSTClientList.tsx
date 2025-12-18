"use client"

import { memo } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableActions } from "@/components/ui/table-actions"
import { ChevronLeft, ChevronRight } from "lucide-react"

type Client = {
  id: number
  name: string
  managed_by: string | null
  filing_type: string | null
  mail_id?: string | null
  phone?: string | null
  gst_number?: string | null
  pan_number?: string | null
  aadhar_number?: string | null
  business_type?: string | null
}

export interface GSTClientListProps {
  clients: Client[]
  month: number
  year: number
  onView: (client: Client) => void
  statusByClient?: Map<number, { submitted?: string | null; gst3b?: string | null; gstr1?: string | null; bill_received?: string | null; bill_entered?: string | null; gst_fee_paid?: string | null }>
  onViewGst?: (client: Client) => void
  onEditGst?: (client: Client) => void
  onStatusChange?: (clientId: number, field: "submitted" | "gst3b" | "gstr1" | "bill_received" | "bill_entered" | "gst_fee_paid", value: string | null) => void
  currentPeriodLabel?: string
  onPrevPeriod?: () => void
  onNextPeriod?: () => void
}

export const GSTClientList = memo(function GSTClientList({ clients, month, year, onView, statusByClient, onViewGst, onEditGst, onStatusChange, currentPeriodLabel, onPrevPeriod, onNextPeriod }: GSTClientListProps) {
  const router = useRouter()
  
  const getStatusBadgeClasses = (value?: string | null) => {
    const v = (value || "").toLowerCase()
    if (v === "submitted") return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
    if (v === "challan") return "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30"
    if (v === "filed") return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
    if (v === "not filed") return "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
    if (v === "nil return filed") return "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30"
    if (v === "paid") return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
    if (v === "not_paid") return "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
    return "bg-muted/40 text-muted-foreground border-border"
  }

  const formatStatusValue = (value?: string | null) => {
    if (!value || (typeof value === "string" && value.trim() === "")) return undefined
    return value || undefined
  }
  
  const getCurrentPeriodForClient = (client: Client) => {
    const filingType = (client.filing_type || "monthly").toString().toLowerCase()
    const isQuarterly = filingType === "quarterly" || filingType === "composition"
    
    if (isQuarterly) {
      // For quarterly clients, show Q1, Q2, Q3, Q4
      const quarter = Math.floor((month - 1) / 3) + 1
      // Hide year if before 2023
      if (year < 2023) {
        return `Q${quarter}`
      }
      return `Q${quarter} ${year}`
    } else {
      // For monthly/VAT clients, show month and year (hide year if before 2023)
      if (year < 2023) {
        return new Date(year, month - 1, 1).toLocaleString(undefined, { month: "short" })
      }
      return new Date(year, month - 1, 1).toLocaleString(undefined, { month: "short", year: "numeric" })
    }
  }
  
  const getFilingTypeClasses = (filingType?: string | null) => {
    const type = (filingType || "monthly").toString().toLowerCase()
    
    if (type === "quarterly") {
      return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/50"
    } else if (type === "monthly") {
      return "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/50"
    } else if (type === "vat") {
      return "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/50"
    } else if (type === "composition") {
      return "bg-yellow-500/15 text-yellow-600 dark:text-yellow-400 border-yellow-500/50"
    }
    
    return "bg-muted/40 text-muted-foreground border-border"
  }
  
  return (
    <Card className="border border-border overflow-hidden">
      {/* Period Navigation Header */}
      {currentPeriodLabel && (
        <div className="flex items-center justify-between px-3 md:px-4 py-3 md:py-4 border-b border-border bg-muted/30">
          <Button
            variant="outline"
            size="default"
            onClick={onPrevPeriod}
            aria-label="Previous period"
            className="h-9 md:h-10 px-3 md:px-4"
          >
            <ChevronLeft className="h-4 w-4 md:h-5 md:w-5" />
            <span className="hidden sm:inline">Prev</span>
          </Button>
          <div className="px-4 md:px-6 py-2 font-bold text-lg md:text-xl text-foreground dark:text-foreground text-center flex-1">
            {(() => {
              // Split the period label to make month and year clickable
              const isMonthly = currentPeriodLabel?.includes(" ") && !currentPeriodLabel.startsWith("Q")
              if (isMonthly && year >= 2023) {
                const parts = currentPeriodLabel.split(" ")
                const month = parts[0]
                const yearPart = parts[1]
                // Get month number from month name
                const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
                return (
                  <span>
                    {month} {yearPart}
                  </span>
                )
              } else if (!isMonthly && year >= 2023) {
                // For quarterly: "Q1 2025"
                return currentPeriodLabel
              }
              return currentPeriodLabel
            })()}
          </div>
          <Button
            variant="outline"
            size="default"
            onClick={onNextPeriod}
            aria-label="Next period"
            className="h-9 md:h-10 px-3 md:px-4"
          >
            <span className="hidden sm:inline">Next</span>
            <ChevronRight className="h-4 w-4 md:h-5 md:w-5" />
          </Button>
        </div>
      )}
      
      <div className="overflow-x-auto">
        <table className="w-full text-sm md:text-base table-fixed min-w-[800px]">
        <thead className="bg-muted/50 border-b border-border">
          <tr>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[10%]">Client</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[10%]">Filing / Managed By</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[6%]">Current Period</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[11%]">Bill Received</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[11%]">Bill Entered</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[9%]">Submitted</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[9%]">GST3B</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[9%]">GSTR1</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[9%]">GST Fee</th>
            <th className="px-3 md:px-4 py-3 md:py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground w-[5%]">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {clients.map((c) => (
            <tr key={c.id} className="hover:bg-muted/30 transition-colors">
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <Button
                  variant="link"
                  className="font-medium text-left block text-sm truncate max-w-full p-0 h-auto"
                  onClick={() => onView(c)}
                  aria-label={`View ${c.name}`}
                  title={c.name}
                >
                  {c.name}
                </Button>
                {c.mail_id && (
                  <div className="text-xs text-muted-foreground mt-0.5 truncate" title={c.mail_id}>{c.mail_id}</div>
                )}
                {c.phone && (
                  <div className="text-xs text-muted-foreground mt-0.5 truncate" title={c.phone}>{c.phone}</div>
                )}
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <div className="flex flex-col gap-1">
                  <span className={`text-xs px-1.5 py-0.5 rounded-full border capitalize w-fit font-medium ${getFilingTypeClasses(c.filing_type)}`}>
                    {c.filing_type || "monthly"}
                  </span>
                  <span className="text-xs text-muted-foreground truncate" title={`Managed by: ${c.managed_by || "-"}`}>
                    {c.managed_by ? `by: ${c.managed_by}` : "-"}
                  </span>
                </div>
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 text-muted-foreground align-top text-sm">
                {getCurrentPeriodForClient(c)}
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <input
                  type="date"
                  value={(() => {
                    const dateValue = statusByClient?.get(c.id)?.bill_received
                    if (!dateValue) return ""
                    try {
                      // Handle both ISO string format and date format
                      const date = new Date(dateValue)
                      if (isNaN(date.getTime())) return ""
                      return date.toISOString().split('T')[0]
                    } catch {
                      return ""
                    }
                  })()}
                  onChange={(e) => {
                    console.log("Bill received date changed:", { clientId: c.id, oldValue: statusByClient?.get(c.id)?.bill_received, newValue: e.target.value })
                    onStatusChange?.(c.id, "bill_received", e.target.value || null)
                  }}
                  disabled={!onStatusChange}
                  className="w-full h-9 md:h-10 px-2 md:px-3 py-1.5 md:py-2 text-sm border border-border rounded-md bg-background text-foreground disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-primary/20"
                  title="Bill received date"
                  aria-label="Bill received date"
                />
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <input
                  type="date"
                  value={(() => {
                    const dateValue = statusByClient?.get(c.id)?.bill_entered
                    if (!dateValue) return ""
                    try {
                      // Handle both ISO string format and date format
                      const date = new Date(dateValue)
                      if (isNaN(date.getTime())) return ""
                      return date.toISOString().split('T')[0]
                    } catch {
                      return ""
                    }
                  })()}
                  onChange={(e) => {
                    console.log("Bill entered date changed:", { clientId: c.id, oldValue: statusByClient?.get(c.id)?.bill_entered, newValue: e.target.value })
                    onStatusChange?.(c.id, "bill_entered", e.target.value || null)
                  }}
                  disabled={!onStatusChange}
                  className="w-full h-9 md:h-10 px-2 md:px-3 py-1.5 md:py-2 text-sm border border-border rounded-md bg-background text-foreground disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-1 focus:ring-primary/20"
                  title="Bill entered date"
                  aria-label="Bill entered date"
                />
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <Select
                  value={formatStatusValue(statusByClient?.get(c.id)?.submitted) || undefined}
                  onValueChange={(value) => {
                    console.log("Select value changed:", { clientId: c.id, field: "submitted", oldValue: statusByClient?.get(c.id)?.submitted, newValue: value })
                    onStatusChange?.(c.id, "submitted", value === "__clear__" ? null : value)
                  }}
                  disabled={!onStatusChange}
                >
                  <SelectTrigger className={`w-full h-9 md:h-10 text-sm border ${getStatusBadgeClasses(statusByClient?.get(c.id)?.submitted)}`}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border">
                    <SelectItem value="__clear__">—</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="challan">Challan</SelectItem>
                  </SelectContent>
                </Select>
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <Select
                  value={formatStatusValue(statusByClient?.get(c.id)?.gst3b)}
                  onValueChange={(value) => {
                    console.log("GST3B value changed:", { clientId: c.id, oldValue: statusByClient?.get(c.id)?.gst3b, newValue: value })
                    onStatusChange?.(c.id, "gst3b", value === "__clear__" ? null : value)
                  }}
                  disabled={!onStatusChange}
                >
                  <SelectTrigger className={`w-full h-9 md:h-10 text-sm border ${getStatusBadgeClasses(statusByClient?.get(c.id)?.gst3b)}`}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border">
                    <SelectItem value="__clear__">—</SelectItem>
                    <SelectItem value="filed">Filed</SelectItem>
                    <SelectItem value="not filed">Not Filed</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="nil return filed">Nil Return Filed</SelectItem>
                  </SelectContent>
                </Select>
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <Select
                  value={formatStatusValue(statusByClient?.get(c.id)?.gstr1)}
                  onValueChange={(value) => {
                    console.log("GSTR1 value changed:", { clientId: c.id, oldValue: statusByClient?.get(c.id)?.gstr1, newValue: value })
                    onStatusChange?.(c.id, "gstr1", value === "__clear__" ? null : value)
                  }}
                  disabled={!onStatusChange}
                >
                  <SelectTrigger className={`w-full h-9 md:h-10 text-sm border ${getStatusBadgeClasses(statusByClient?.get(c.id)?.gstr1)}`}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border">
                    <SelectItem value="__clear__">—</SelectItem>
                    <SelectItem value="submitted">Submitted</SelectItem>
                    <SelectItem value="not filed">Not Filed</SelectItem>
                    <SelectItem value="nil return filed">Nil Return Filed</SelectItem>
                  </SelectContent>
                </Select>
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                <Select
                  value={formatStatusValue(statusByClient?.get(c.id)?.gst_fee_paid)}
                  onValueChange={(value) => {
                    console.log("GST Fee Paid value changed:", { clientId: c.id, oldValue: statusByClient?.get(c.id)?.gst_fee_paid, newValue: value })
                    onStatusChange?.(c.id, "gst_fee_paid", value === "__clear__" ? null : value)
                  }}
                  disabled={!onStatusChange}
                >
                  <SelectTrigger className={`w-full h-9 md:h-10 text-sm border ${getStatusBadgeClasses(statusByClient?.get(c.id)?.gst_fee_paid)}`}>
                    <SelectValue placeholder="—" />
                  </SelectTrigger>
                  <SelectContent className="bg-card border border-border">
                    <SelectItem value="__clear__">—</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="not_paid">Not Paid</SelectItem>
                  </SelectContent>
                </Select>
              </td>
              <td className="px-3 md:px-4 py-3 md:py-4 text-right align-top">
                <TableActions
                  actions={[
                    {
                      label: "View details",
                      onClick: () => onViewGst?.(c),
                    },
                    ...(onEditGst
                      ? [
                          {
                            label: "Edit",
                            onClick: () => onEditGst(c),
                          },
                        ]
                      : []),
                  ]}
                />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </Card>
  )
})




