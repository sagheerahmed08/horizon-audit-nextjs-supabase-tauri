"use client"

import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableActions } from "@/components/ui/table-actions"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"
import { formatCurrency, formatDisplayDate, STATUS_LABELS, getStatusBadgeClasses } from "@/lib/quotations/utils"
import type { QuotationRecord, QuotationStatus } from "@/lib/quotations/types"
import { ViewIcon, PrintIcon, EditIcon, TrashIcon } from "./icons"

interface QuotationTableProps {
  quotations: QuotationRecord[]
  loading: boolean
  totalCount: number
  usernameLookup: Map<string, string>
  statusOptions: QuotationStatus[]
  onView: (quotation: QuotationRecord) => void
  onEdit: (quotation: QuotationRecord) => void
  onDelete: (id: string) => void
  onPrint: (quotation: QuotationRecord) => void
  onStatusChange: (id: string, status: QuotationStatus) => void
}

export function QuotationTable({
  quotations,
  loading,
  totalCount,
  usernameLookup,
  statusOptions,
  onView,
  onEdit,
  onDelete,
  onPrint,
  onStatusChange,
}: QuotationTableProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<QuotationRecord>(quotations, {
    customSorters: {
      amount: (a, b) => a.amount - b.amount,
      createdDate: (a, b) => {
        const dateA = new Date(a.createdDate).getTime()
        const dateB = new Date(b.createdDate).getTime()
        return dateA - dateB
      },
      expiryDate: (a, b) => {
        const dateA = new Date(a.expiryDate).getTime()
        const dateB = new Date(b.expiryDate).getTime()
        return dateA - dateB
      },
    },
  })

  if (loading) {
    return (
      <Card className="bg-card border border-border overflow-hidden">
        <div className="p-4">Loading quotations…</div>
      </Card>
    )
  }

  if (quotations.length === 0) {
    return (
      <Card className="p-12 bg-card border border-border text-center">
        <p className="text-muted-foreground">
          {totalCount === 0 ? "No quotations created yet" : "No quotations match your current filters"}
        </p>
      </Card>
    )
  }

  return (
    <Card className="bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <SortableTableHead
                sortDirection={getSortIcon("number") as any}
                onSort={() => handleSort("number")}
              >
                Q. Number
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("client") as any}
                onSort={() => handleSort("client")}
              >
                Client
              </SortableTableHead>
              <th className="px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-muted-foreground">By</th>
              <SortableTableHead
                sortDirection={getSortIcon("createdDate") as any}
                onSort={() => handleSort("createdDate")}
              >
                Issued
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("amount") as any}
                onSort={() => handleSort("amount")}
              >
                Amount
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("status") as any}
                onSort={() => handleSort("status")}
              >
                Status
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("expiryDate") as any}
                onSort={() => handleSort("expiryDate")}
                className="hidden md:table-cell"
              >
                Expiry
              </SortableTableHead>
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map((quotation) => (
              <tr key={quotation.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 text-sm font-medium text-foreground">{quotation.number}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground truncate">{quotation.client}</td>
                <td className="px-4 py-3 text-xs font-medium text-muted-foreground truncate">
                  {quotation.createdBy ? usernameLookup.get(quotation.createdBy) || quotation.createdBy : "—"}
                </td>
                <td className="px-4 py-3 text-xs font-medium text-muted-foreground">{formatDisplayDate(quotation.createdDate)}</td>
                <td className="px-4 py-3 text-sm font-semibold text-primary">{formatCurrency(quotation.amount)}</td>
                <td className="px-4 py-3 text-sm">
                  <Select value={quotation.status} onValueChange={(value: QuotationStatus) => onStatusChange(quotation.id, value)}>
                    <SelectTrigger className={`w-28 h-8 text-xs border ${getStatusBadgeClasses(quotation.status)}`}>
                      <SelectValue placeholder={STATUS_LABELS[quotation.status]} />
                    </SelectTrigger>
                    <SelectContent className="bg-card border border-border">
                      {statusOptions.map((status) => (
                        <SelectItem key={status} value={status} className="capitalize">
                          {STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-4 py-3 text-xs font-medium text-muted-foreground hidden md:table-cell">
                  {formatDisplayDate(quotation.expiryDate)}
                </td>
                <td className="px-4 py-3 text-sm">
                  <TableActions
                    actions={[
                      {
                        label: "View",
                        icon: <ViewIcon />,
                        onClick: () => onView(quotation),
                      },
                      {
                        label: "Print",
                        icon: <PrintIcon />,
                        onClick: () => onPrint(quotation),
                      },
                      {
                        label: "Edit",
                        icon: <EditIcon />,
                        onClick: () => onEdit(quotation),
                      },
                      {
                        label: "Delete",
                        icon: <TrashIcon />,
                        onClick: () => onDelete(quotation.id),
                        variant: "destructive",
                        requiresConfirm: true,
                        confirmTitle: "Delete quotation?",
                        confirmDescription: `This will permanently remove quotation "${quotation.number}". This action cannot be undone.`,
                      },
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
}

