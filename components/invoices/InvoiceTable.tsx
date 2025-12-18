"use client"

import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableActions } from "@/components/ui/table-actions"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"
import { formatCurrency, formatDisplayDate, STATUS_LABELS, getStatusBadgeClasses } from "@/lib/invoices/utils"
import type { InvoiceRecord } from "@/lib/invoices/types"
import type { InvoiceStatus } from "@/lib/invoices/utils"
import { ViewIcon, PrintIcon, EditIcon, TrashIcon } from "./icons"

interface InvoiceTableProps {
  invoices: InvoiceRecord[]
  loading: boolean
  totalCount: number
  usernameLookup: Map<string, string>
  statusOptions: InvoiceStatus[]
  onView: (Invoice: InvoiceRecord) => void
  onEdit: (Invoice: InvoiceRecord) => void
  onDelete: (id: string) => void
  onPrint: (Invoice: InvoiceRecord) => void
  onStatusChange: (id: string, status: InvoiceStatus) => void
}

export function InvoiceTable({
  invoices,
  loading,
  totalCount,
  usernameLookup,
  statusOptions,
  onView,
  onEdit,
  onDelete,
  onPrint,
  onStatusChange,
}: InvoiceTableProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<InvoiceRecord>(invoices, {
    customSorters: {
      amount: (a, b) => {
        const diff = a.amount - b.amount
        return diff
      },
      createdDate: (a, b) => {
        const dateA = new Date(a.createdDate).getTime()
        const dateB = new Date(b.createdDate).getTime()
        return dateA - dateB
      },
    },
  })

  if (loading) {
    return (
      <Card className="bg-card border border-border overflow-hidden">
        <div className="p-4">Loading Invoices…</div>
      </Card>
    )
  }

  if (invoices.length === 0) {
    return (
      <Card className="p-12 bg-card border border-border text-center">
        <p className="text-muted-foreground">
          {totalCount === 0 ? "No invoices created yet" : "No invoices match your current filters"}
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
                Invoice No.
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
              <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody>
            {sortedData.map((invoice) => (
              <tr key={invoice.id} className="border-b border-border hover:bg-muted/30 transition-colors">
                <td className="px-4 py-3 text-sm font-medium text-foreground">{invoice.number}</td>
                <td className="px-4 py-3 text-sm text-muted-foreground truncate">{invoice.client}</td>
                <td className="px-4 py-3 text-xs font-medium text-muted-foreground truncate">
                  {invoice.createdBy ? usernameLookup.get(invoice.createdBy) || invoice.createdBy : "—"}
                </td>
                <td className="px-4 py-3 text-xs font-medium text-muted-foreground">{formatDisplayDate(invoice.createdDate)}</td>
                <td className="px-4 py-3 text-sm font-semibold text-primary">{formatCurrency(invoice.amount)}</td>
                <td className="px-4 py-3 text-sm">
                  <Select value={invoice.status} onValueChange={(value: InvoiceStatus) => onStatusChange(invoice.id, value)}>
                    <SelectTrigger className={`w-28 h-8 text-xs border ${getStatusBadgeClasses(invoice.status)}`}>
                      <SelectValue placeholder={STATUS_LABELS[invoice.status]} />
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
                <td className="px-4 py-3 text-sm">
                  <TableActions
                    actions={[
                      {
                        label: "View",
                        icon: <ViewIcon />,
                        onClick: () => onView(invoice),
                      },
                      {
                        label: "Print",
                        icon: <PrintIcon />,
                        onClick: () => onPrint(invoice),
                      },
                      {
                        label: "Edit",
                        icon: <EditIcon />,
                        onClick: () => onEdit(invoice),
                      },
                      {
                        label: "Delete",
                        icon: <TrashIcon />,
                        onClick: () => onDelete(invoice.id),
                        variant: "destructive",
                        requiresConfirm: true,
                        confirmTitle: "Delete invoice?",
                        confirmDescription: `This will permanently remove invoice "${invoice.number}". This action cannot be undone.`,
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

