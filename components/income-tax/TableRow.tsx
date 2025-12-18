"use client"

import { memo } from "react"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { formatDisplayDate, formatDisplayDateTime, formatDateForInput, formatDateTimeForInput } from "@/lib/income-tax/utils/date"
import type { IncomeTaxClientWithYear } from "@/lib/income-tax/types"

interface TableRowProps {
  client: IncomeTaxClientWithYear
  year: string
  isEditMode: boolean
  editingCell: { clientId: number; field: string } | null
  tempValue: string
  isSaving: (field: string, isYearField: boolean) => boolean
  inputRef: React.RefObject<HTMLInputElement>
  onCellClick: (field: string) => void
  onValueChange: (value: string) => void
  onSave: (field: string, value: string, isYearField: boolean) => Promise<void>
  onCancel: () => void
}

export const TableRow = memo(function TableRow({
  client,
  year,
  isEditMode,
  editingCell,
  tempValue,
  isSaving,
  inputRef,
  onCellClick,
  onValueChange,
  onSave,
  onCancel,
}: TableRowProps) {
  const isFieldEditing = (field: string) => editingCell?.clientId === client.id && editingCell?.field === field

  const renderCell = (field: string, isYearField: boolean = false) => {
    const clientId = client.id
    const isEditing = isFieldEditing(field)
    const saving = isSaving(field, isYearField)

    let displayValue: string
    let actualValue: any

    if (isYearField) {
      actualValue = client.yearData?.[field as keyof typeof client.yearData]
      if (field === "last_file") {
        displayValue = actualValue ? formatDisplayDateTime(actualValue) : ""
      } else if (field === "fees") {
        displayValue = actualValue?.toString() ?? ""
      } else if (field === "payment_status") {
        const statusValue = (actualValue as string) ?? "not_paid"
        actualValue = statusValue
        displayValue = statusValue === "paid" ? "Paid" : "Not Paid"
      } else {
        displayValue = actualValue ?? ""
      }
    } else {
      actualValue = client[field as keyof IncomeTaxClientWithYear]
      if (field === "dob") {
        displayValue = actualValue ? formatDisplayDate(actualValue) : ""
      } else {
        displayValue = actualValue?.toString() ?? ""
      }
    }

    // Read-only mode
    if (!isEditMode) {
      return (
        <td className="px-4 py-3 text-sm border-b border-border/50">
          <div className="text-foreground">{displayValue || <span className="text-muted-foreground">-</span>}</div>
        </td>
      )
    }

    // Edit mode - currently editing
    if (isEditing) {
      if (field === "payment_status") {
        return (
          <td className="px-4 py-3 border-b border-border/50">
            <Select
              value={tempValue || (actualValue as string) || "not_paid"}
              onValueChange={async (value) => {
                await onSave(field, value, true)
              }}
              onOpenChange={(open) => {
                if (!open && !saving) onCancel()
              }}
            >
              <SelectTrigger className="h-8 border-border/60 bg-background/80 backdrop-blur-sm">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card/95 backdrop-blur-md border-border/60">
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="not_paid">Not Paid</SelectItem>
              </SelectContent>
            </Select>
          </td>
        )
      }

      if (field === "last_file") {
        return (
          <td className="px-4 py-3 border-b border-border/50">
            <Input
              ref={inputRef}
              type="datetime-local"
              value={tempValue}
              onChange={(e) => onValueChange(e.target.value)}
              onBlur={() => onSave(field, tempValue, true)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  onSave(field, tempValue, true)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
              disabled={saving}
            />
          </td>
        )
      }

      if (field === "dob") {
        return (
          <td className="px-4 py-3 border-b border-border/50">
            <Input
              ref={inputRef}
              type="date"
              value={tempValue}
              onChange={(e) => onValueChange(e.target.value)}
              onBlur={() => onSave(field, tempValue, false)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault()
                  onSave(field, tempValue, false)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
              disabled={saving}
            />
          </td>
        )
      }

      return (
        <td className="px-4 py-3 border-b border-border/50">
          <Input
            ref={inputRef}
            type={field === "fees" ? "number" : "text"}
            value={tempValue}
            onChange={(e) => {
              const value = e.target.value
              if (field === "father_name" && value.length > 25) return
              onValueChange(value)
            }}
            onBlur={() => {
              const isYearField = ["last_file", "fees", "payment_status"].includes(field)
              onSave(field, tempValue, isYearField)
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault()
                const isYearField = ["last_file", "fees", "payment_status"].includes(field)
                onSave(field, tempValue, isYearField)
              } else if (e.key === "Escape") {
                onCancel()
              }
            }}
            className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
            disabled={saving}
            maxLength={field === "father_name" ? 25 : undefined}
          />
        </td>
      )
    }

    // Edit mode - clickable cell
    return (
      <td
        className="px-4 py-3 text-sm border-b border-border/50 cursor-pointer hover:bg-muted/40 transition-all duration-200 group"
        onClick={() => onCellClick(field)}
      >
        <div className="flex items-center justify-between">
          <span className="text-foreground group-hover:text-primary transition-colors">
            {saving ? (
              <span className="text-muted-foreground italic">Saving...</span>
            ) : (
              displayValue || <span className="text-muted-foreground">-</span>
            )}
          </span>
          {!saving && (
            <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity text-xs">
              Click to edit
            </span>
          )}
        </div>
      </td>
    )
  }

  // Combined cell renderers
  const renderNameAddressCell = () => {
    const nameEditing = isFieldEditing("name")
    const addressEditing = isFieldEditing("address")
    const nameValue = client.name || ""
    const addressValue = client.address || ""

    if (!isEditMode) {
      return (
        <td className="px-4 py-3 text-sm border-b border-border/50">
          <div className="space-y-1">
            <div className="text-foreground font-medium">{nameValue || <span className="text-muted-foreground">-</span>}</div>
            <div className="text-muted-foreground text-xs">{addressValue || <span className="text-muted-foreground">-</span>}</div>
          </div>
        </td>
      )
    }

    // Edit mode - show individual inputs when editing
    if (nameEditing) {
      return (
        <td className="px-4 py-3 border-b border-border/50">
          <div className="space-y-2">
            <Input
              ref={inputRef}
              type="text"
              value={isFieldEditing("name") ? tempValue : nameValue}
              onChange={(e) => {
                if (isFieldEditing("name")) onValueChange(e.target.value)
              }}
              onBlur={() => {
                if (isFieldEditing("name")) onSave("name", tempValue, false)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isFieldEditing("name")) {
                  e.preventDefault()
                  onSave("name", tempValue, false)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
              disabled={isSaving("name", false)}
              placeholder="Name"
            />
            <div className="text-xs text-muted-foreground">{addressValue || "-"}</div>
          </div>
        </td>
      )
    }

    if (addressEditing) {
      return (
        <td className="px-4 py-3 border-b border-border/50">
          <div className="space-y-2">
            <div className="text-sm font-medium text-foreground">{nameValue || "-"}</div>
            <Input
              ref={inputRef}
              type="text"
              value={isFieldEditing("address") ? tempValue : addressValue}
              onChange={(e) => {
                if (isFieldEditing("address")) onValueChange(e.target.value)
              }}
              onBlur={() => {
                if (isFieldEditing("address")) onSave("address", tempValue, false)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isFieldEditing("address")) {
                  e.preventDefault()
                  onSave("address", tempValue, false)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
              disabled={isSaving("address", false)}
              placeholder="Address"
            />
          </div>
        </td>
      )
    }

    // Clickable cell in edit mode
    return (
      <td className="px-4 py-3 text-sm border-b border-border/50 cursor-pointer hover:bg-muted/40 transition-all duration-200 group">
        <div className="space-y-1">
          <div
            className="flex items-center justify-between"
            onClick={() => onCellClick("name")}
          >
            <span className="text-foreground font-medium group-hover:text-primary transition-colors">
              {isSaving("name", false) ? (
                <span className="text-muted-foreground italic">Saving...</span>
              ) : (
                nameValue || <span className="text-muted-foreground">-</span>
              )}
            </span>
            {!isSaving("name", false) && (
              <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity text-xs">
                Click to edit
              </span>
            )}
          </div>
          <div
            className="flex items-center justify-between"
            onClick={() => onCellClick("address")}
          >
            <span className="text-muted-foreground text-xs group-hover:text-primary transition-colors">
              {isSaving("address", false) ? (
                <span className="text-muted-foreground italic">Saving...</span>
              ) : (
                addressValue || <span className="text-muted-foreground">-</span>
              )}
            </span>
            {!isSaving("address", false) && (
              <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity text-xs">
                Click to edit
              </span>
            )}
          </div>
        </div>
      </td>
    )
  }

  const renderPanPhoneCell = () => {
    const panEditing = isFieldEditing("pan")
    const phoneEditing = isFieldEditing("ph_no")
    const panValue = client.pan || ""
    const phoneValue = client.ph_no || ""

    if (!isEditMode) {
      return (
        <td className="px-4 py-3 text-sm border-b border-border/50">
          <div className="space-y-1">
            <div className="text-foreground">{panValue || <span className="text-muted-foreground">-</span>}</div>
            <div className="text-muted-foreground text-xs">{phoneValue || <span className="text-muted-foreground">-</span>}</div>
          </div>
        </td>
      )
    }

    // Edit mode - show individual inputs when editing
    if (panEditing) {
      return (
        <td className="px-4 py-3 border-b border-border/50">
          <div className="space-y-2">
            <Input
              ref={inputRef}
              type="text"
              value={isFieldEditing("pan") ? tempValue : panValue}
              onChange={(e) => {
                if (isFieldEditing("pan")) onValueChange(e.target.value.toUpperCase())
              }}
              onBlur={() => {
                if (isFieldEditing("pan")) onSave("pan", tempValue, false)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isFieldEditing("pan")) {
                  e.preventDefault()
                  onSave("pan", tempValue, false)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30 uppercase"
              disabled={isSaving("pan", false)}
              placeholder="PAN"
              maxLength={10}
            />
            <div className="text-xs text-muted-foreground">{phoneValue || "-"}</div>
          </div>
        </td>
      )
    }

    if (phoneEditing) {
      return (
        <td className="px-4 py-3 border-b border-border/50">
          <div className="space-y-2">
            <div className="text-sm text-foreground">{panValue || "-"}</div>
            <Input
              ref={inputRef}
              type="tel"
              value={isFieldEditing("ph_no") ? tempValue : phoneValue}
              onChange={(e) => {
                if (isFieldEditing("ph_no")) onValueChange(e.target.value)
              }}
              onBlur={() => {
                if (isFieldEditing("ph_no")) onSave("ph_no", tempValue, false)
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" && isFieldEditing("ph_no")) {
                  e.preventDefault()
                  onSave("ph_no", tempValue, false)
                } else if (e.key === "Escape") {
                  onCancel()
                }
              }}
              className="h-8 border-border/60 bg-background/80 backdrop-blur-sm focus:ring-2 focus:ring-primary/30"
              disabled={isSaving("ph_no", false)}
              placeholder="Phone"
            />
          </div>
        </td>
      )
    }

    // Clickable cell in edit mode
    return (
      <td className="px-4 py-3 text-sm border-b border-border/50 cursor-pointer hover:bg-muted/40 transition-all duration-200 group">
        <div className="space-y-1">
          <div
            className="flex items-center justify-between"
            onClick={() => onCellClick("pan")}
          >
            <span className="text-foreground group-hover:text-primary transition-colors">
              {isSaving("pan", false) ? (
                <span className="text-muted-foreground italic">Saving...</span>
              ) : (
                panValue || <span className="text-muted-foreground">-</span>
              )}
            </span>
            {!isSaving("pan", false) && (
              <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity text-xs">
                Click to edit
              </span>
            )}
          </div>
          <div
            className="flex items-center justify-between"
            onClick={() => onCellClick("ph_no")}
          >
            <span className="text-muted-foreground text-xs group-hover:text-primary transition-colors">
              {isSaving("ph_no", false) ? (
                <span className="text-muted-foreground italic">Saving...</span>
              ) : (
                phoneValue || <span className="text-muted-foreground">-</span>
              )}
            </span>
            {!isSaving("ph_no", false) && (
              <span className="opacity-0 group-hover:opacity-100 text-primary transition-opacity text-xs">
                Click to edit
              </span>
            )}
          </div>
        </div>
      </td>
    )
  }

  return (
    <tr className="hover:bg-muted/20 transition-colors duration-200 border-b border-border/30">
      {renderCell("file_number")}
      {renderNameAddressCell()}
      {renderPanPhoneCell()}
      {renderCell("father_name")}
      {renderCell("dob")}
      {renderCell("last_file", true)}
      {renderCell("fees", true)}
      {renderCell("payment_status", true)}
    </tr>
  )
})

