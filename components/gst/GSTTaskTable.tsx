"use client"

import { memo } from "react"
import { Card } from "@/components/ui/card"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"

export interface GSTTaskRow {
  client_id: number
  client_name: string
  bill_received_nil: boolean
  bill_received: string | null
  bill_entered_nil: boolean
  bill_entered: string | null
  submitted: "submitted" | "challan" | null
  gst3b: "filed" | "not filed" | "submitted" | "nil return filed" | null
  gstr1: "submitted" | "not filed" | "nil return filed" | null
}

export interface GSTTaskTableProps {
  rows: GSTTaskRow[]
  savingKey?: string | null
  onChange: (clientId: number, field: keyof GSTTaskRow, value: any) => void
}

export const GSTTaskTable = memo(function GSTTaskTable({ rows, savingKey, onChange }: GSTTaskTableProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<GSTTaskRow>(rows, {
    customSorters: {
      bill_received: (a, b) => {
        if (!a.bill_received && !b.bill_received) return 0
        if (!a.bill_received) return 1
        if (!b.bill_received) return -1
        return new Date(a.bill_received).getTime() - new Date(b.bill_received).getTime()
      },
      bill_entered: (a, b) => {
        if (!a.bill_entered && !b.bill_entered) return 0
        if (!a.bill_entered) return 1
        if (!b.bill_entered) return -1
        return new Date(a.bill_entered).getTime() - new Date(b.bill_entered).getTime()
      },
    },
  })

  return (
    <Card className="overflow-auto border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 border-b border-border">
          <tr>
            <SortableTableHead
              sortDirection={getSortIcon("client_name") as any}
              onSort={() => handleSort("client_name")}
              className="px-3 py-2"
            >
              Client
            </SortableTableHead>
            <SortableTableHead
              sortDirection={getSortIcon("bill_received") as any}
              onSort={() => handleSort("bill_received")}
              className="px-3 py-2"
            >
              Bill Received
            </SortableTableHead>
            <SortableTableHead
              sortDirection={getSortIcon("bill_entered") as any}
              onSort={() => handleSort("bill_entered")}
              className="px-3 py-2"
            >
              Bill Entered
            </SortableTableHead>
            <SortableTableHead
              sortDirection={getSortIcon("submitted") as any}
              onSort={() => handleSort("submitted")}
              className="px-3 py-2"
            >
              Submitted
            </SortableTableHead>
            <SortableTableHead
              sortDirection={getSortIcon("gst3b") as any}
              onSort={() => handleSort("gst3b")}
              className="px-3 py-2"
            >
              GST3B
            </SortableTableHead>
            <SortableTableHead
              sortDirection={getSortIcon("gstr1") as any}
              onSort={() => handleSort("gstr1")}
              className="px-3 py-2"
            >
              GSTR1
            </SortableTableHead>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {sortedData.map((row) => {
            const key = String(row.client_id)
            return (
              <tr key={row.client_id} className={savingKey === key ? "opacity-70" : ""}>
                <td className="px-3 py-2">{row.client_name}</td>
                <td className="px-3 py-2">
                  <input
                    type="datetime-local"
                    className="border rounded px-2 py-1 bg-background"
                    value={row.bill_received ?? ""}
                    onChange={(e) => onChange(row.client_id, "bill_received", e.target.value || null)}
                  />
                </td>
                <td className="px-3 py-2">
                  <input
                    type="datetime-local"
                    className="border rounded px-2 py-1 bg-background"
                    value={row.bill_entered ?? ""}
                    onChange={(e) => onChange(row.client_id, "bill_entered", e.target.value || null)}
                  />
                </td>
                <td className="px-3 py-2">
                  <select
                    className="border rounded px-2 py-1 bg-background"
                    value={row.submitted ?? ""}
                    onChange={(e) => onChange(row.client_id, "submitted", e.target.value || null)}
                  >
                    <option value=""></option>
                    <option value="submitted">Submitted</option>
                    <option value="challan">Challan</option>
                  </select>
                </td>
                <td className="px-3 py-2">
                  <select
                    className="border rounded px-2 py-1 bg-background"
                    value={row.gst3b ?? ""}
                    onChange={(e) => onChange(row.client_id, "gst3b", e.target.value || null)}
                  >
                    <option value=""></option>
                    <option value="filed">Filed</option>
                    <option value="not filed">Not Filed</option>
                    <option value="submitted">Submitted</option>
                    <option value="nil return filed">Nil Return Filed</option>
                  </select>
                </td>
                <td className="px-3 py-2">
                  <select
                    className="border rounded px-2 py-1 bg-background"
                    value={row.gstr1 ?? ""}
                    onChange={(e) => onChange(row.client_id, "gstr1", e.target.value || null)}
                  >
                    <option value=""></option>
                    <option value="submitted">Submitted</option>
                    <option value="not filed">Not Filed</option>
                    <option value="nil return filed">Nil Return Filed</option>
                  </select>
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </Card>
  )
})


