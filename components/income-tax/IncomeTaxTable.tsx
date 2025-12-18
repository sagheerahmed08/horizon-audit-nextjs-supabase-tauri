"use client"

import { memo, useState, useMemo, useCallback, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { TableRow } from "./TableRow"
import { useTaxEditing } from "@/hooks/useTaxEditing"
import { formatDateForInput, formatDateTimeForInput } from "@/lib/income-tax/utils/date"
import type { IncomeTaxClientWithYear } from "@/lib/income-tax/types"
import { ArrowUpDown, ArrowUp, ArrowDown } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface IncomeTaxTableProps {
  clients: IncomeTaxClientWithYear[]
  isEditMode: boolean
  savingKey?: string | null
  year: string
  onUpdateClient: (clientId: number, field: string, value: any) => Promise<void>
  onUpdateYear: (clientId: number, year: string, field: string, value: any) => Promise<void>
}

type SortField = 
  | "file_number"
  | "name"
  | "pan"
  | "father_name"
  | "fees"
  | "payment_status"
  | "last_file"

type SortDirection = "asc" | "desc" | null

const COLUMNS = [
  { key: "file_number", label: "File No", width: "min-w-[100px]" },
  { key: "name_address", label: "Name & Address", width: "min-w-[200px]" },
  { key: "pan_phone", label: "PAN & Phone", width: "min-w-[150px]" },
  { key: "father_name", label: "Father Name", width: "min-w-[130px]" },
  { key: "dob", label: "DOB", width: "min-w-[110px]" },
  { key: "last_file", label: "Last Filed", width: "min-w-[150px]" },
  { key: "fees", label: "Fees", width: "min-w-[100px]" },
  { key: "payment_status", label: "Payment Status", width: "min-w-[130px]" },
] as const

export const IncomeTaxTable = memo(function IncomeTaxTable({
  clients,
  isEditMode,
  savingKey,
  year,
  onUpdateClient,
  onUpdateYear,
}: IncomeTaxTableProps) {
  const [sortField, setSortField] = useState<SortField | null>(null)
  const [sortDirection, setSortDirection] = useState<SortDirection>(null)

  const editing = useTaxEditing({
    onSave: async (clientId, field, value, isYearField) => {
      if (isYearField) {
        const updateValue = field === "fees" && value !== "" ? parseInt(value, 10) : value === "" ? null : value
        await onUpdateYear(clientId, year, field, updateValue)
      } else {
        await onUpdateClient(clientId, field, value)
      }
    },
  })

  // Focus input when editing starts
  useEffect(() => {
    if (editing.editingCell && editing.inputRef.current && isEditMode) {
      setTimeout(() => {
        editing.inputRef.current.current?.focus()
        editing.inputRef.current.current?.select()
      }, 50)
    }
  }, [editing.editingCell, isEditMode, editing.inputRef])

  const handleSort = useCallback((field: SortField) => {
    if (sortField === field) {
      // Cycle: asc -> desc -> null
      if (sortDirection === "asc") {
        setSortDirection("desc")
      } else if (sortDirection === "desc") {
        setSortField(null)
        setSortDirection(null)
      } else {
        setSortDirection("asc")
      }
    } else {
      setSortField(field)
      setSortDirection("asc")
    }
  }, [sortField, sortDirection])

  const sortedClients = useMemo(() => {
    if (!sortField || !sortDirection) return clients

    return [...clients].sort((a, b) => {
      let aValue: any
      let bValue: any

      const isYearField = ["last_file", "fees", "payment_status"].includes(sortField)
      
      if (isYearField) {
        aValue = a.yearData?.[sortField as keyof typeof a.yearData]
        bValue = b.yearData?.[sortField as keyof typeof b.yearData]
      } else {
        aValue = a[sortField as keyof IncomeTaxClientWithYear]
        bValue = b[sortField as keyof IncomeTaxClientWithYear]
      }

      // Handle null/undefined values
      if (aValue == null && bValue == null) return 0
      if (aValue == null) return 1
      if (bValue == null) return -1

      // Convert to comparable values
      let compareA: string | number = aValue
      let compareB: string | number = bValue

      if (sortField === "fees") {
        compareA = Number(aValue) || 0
        compareB = Number(bValue) || 0
      } else {
        compareA = String(aValue).toLowerCase()
        compareB = String(bValue).toLowerCase()
      }

      const result = compareA < compareB ? -1 : compareA > compareB ? 1 : 0
      return sortDirection === "asc" ? result : -result
    })
  }, [clients, sortField, sortDirection])

  const handleCellClick = useCallback((clientId: number, field: string, currentValue: any, isYearField: boolean) => {
    if (!isEditMode) return

    let valueForEdit = currentValue
    if (field === "payment_status") {
      valueForEdit = (currentValue as string) ?? "not_paid"
    }

    let formattedValue = ""
    if (field === "dob") {
      formattedValue = formatDateForInput(valueForEdit)
    } else if (field === "last_file") {
      formattedValue = formatDateTimeForInput(valueForEdit)
    } else {
      formattedValue = valueForEdit?.toString() ?? ""
    }

    editing.startEditing(clientId, field, valueForEdit, formattedValue)
  }, [isEditMode, editing])

  const handleSave = useCallback(async (clientId: number, field: string, value: string, isYearField: boolean) => {
    await editing.saveEdit(clientId, field, value, isYearField)
  }, [editing])

  const handleCancel = useCallback(() => {
    editing.stopEditing()
  }, [editing])

  const getSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
    }
    if (sortDirection === "asc") {
      return <ArrowUp className="h-3.5 w-3.5" />
    }
    if (sortDirection === "desc") {
      return <ArrowDown className="h-3.5 w-3.5" />
    }
    return <ArrowUpDown className="h-3.5 w-3.5 opacity-50" />
  }

  if (clients.length === 0) {
    return (
      <Card className="p-12 text-center border border-border/60 bg-card/50 backdrop-blur-sm rounded-xl">
        <div className="text-muted-foreground space-y-2">
          <p className="text-base font-medium">No income tax clients found</p>
          <p className="text-sm">Click "Add Client" to add a new client for this year</p>
        </div>
      </Card>
    )
  }

  return (
    <Card className="border border-border/60 bg-card/50 backdrop-blur-sm rounded-xl overflow-hidden shadow-lg">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="sticky top-0 z-20 bg-muted/80 backdrop-blur-md border-b border-border/60 shadow-sm">
            <tr>
              {COLUMNS.map((col) => {
                // Map combined columns to their primary sort field
                const sortFieldMap: Record<string, SortField> = {
                  name_address: "name",
                  pan_phone: "pan",
                }
                const sortField = sortFieldMap[col.key] || (col.key as SortField)
                const canSort = ["file_number", "name", "pan", "father_name", "fees", "payment_status", "last_file"].includes(sortField)
                return (
                  <th
                    key={col.key}
                    className={`px-4 py-4 text-left font-semibold text-xs uppercase tracking-wider ${col.width} ${
                      canSort ? "cursor-pointer select-none hover:bg-muted/60 transition-colors" : ""
                    }`}
                    onClick={() => canSort && handleSort(sortField)}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-foreground/80">{col.label}</span>
                      {canSort && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-5 w-5 p-0 hover:bg-transparent"
                          onClick={(e) => {
                            e.stopPropagation()
                            handleSort(sortField)
                          }}
                        >
                          {getSortIcon(sortField)}
                        </Button>
                      )}
                    </div>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody className="divide-y divide-border/30 bg-background/50">
            {sortedClients.map((client) => {
              const isFieldSaving = (field: string, isYearField: boolean) => {
                // Check if this specific field is being saved
                const checkKey = `${isYearField ? "year" : "client"}-${client.id}-${field}`
                if (savingKey && savingKey.includes(checkKey)) return true
                return editing.isSaving(client.id, field, isYearField)
              }

              return (
                <TableRow
                  key={client.id}
                  client={client}
                  year={year}
                  isEditMode={isEditMode}
                  editingCell={editing.editingCell}
                  tempValue={editing.tempValue}
                  isSaving={(field, isYearField) => isFieldSaving(field, isYearField)}
                  inputRef={editing.inputRef}
                  onCellClick={(field) => {
                    const isYearField = ["last_file", "fees", "payment_status"].includes(field)
                    let value = isYearField 
                      ? client.yearData?.[field as keyof typeof client.yearData]
                      : client[field as keyof IncomeTaxClientWithYear]
                    if (field === "payment_status") {
                      value = (value as string) ?? "not_paid"
                    }
                    handleCellClick(client.id, field, value, isYearField)
                  }}
                  onValueChange={editing.setTempValue}
                  onSave={(field, value, isYearField) => handleSave(client.id, field, value, isYearField)}
                  onCancel={handleCancel}
                />
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
})
