"use client"

import React, { memo } from "react"
import { Card } from "@/components/ui/card"
import type { GSTTaskRow } from "./GSTTaskTable"

interface PeriodDef {
  kind: "month" | "quarter"
  value: number
  label: string
}

export interface GSTTaskMatrixProps {
  rows: GSTTaskRow[]
  periods: PeriodDef[]
  onChange: (clientId: number, periodKind: "month" | "quarter", periodValue: number, field: keyof GSTTaskRow, value: any) => void
}

export const GSTTaskMatrix = memo(function GSTTaskMatrix({ rows, periods, onChange }: GSTTaskMatrixProps) {
  return (
    <Card className="border border-border">
      <table className="w-full text-sm">
        <thead className="bg-muted/50 border-b border-border">
          <tr>
            <th className="px-3 py-2 text-left sticky left-0 bg-muted/50 z-10">Client</th>
            {periods.map((p) => (
              <th key={`${p.kind}-${p.value}`} className="px-3 py-2 text-left" colSpan={5}>
                {p.label}
              </th>
            ))}
          </tr>
          <tr className="bg-muted/50 border-b border-border">
            <th className="px-3 py-2 text-left sticky left-0 bg-muted/50 z-10"></th>
            {periods.map((p) => (
              <React.Fragment key={`head-${p.kind}-${p.value}`}>
                <th className="px-3 py-2 text-left">Bill Received</th>
                <th className="px-3 py-2 text-left">Bill Entered</th>
                <th className="px-3 py-2 text-left">Submitted</th>
                <th className="px-3 py-2 text-left">GST3B</th>
                <th className="px-3 py-2 text-left">GSTR1</th>
              </React.Fragment>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((row) => (
            <tr key={row.client_id}>
              <td className="px-3 py-2 sticky left-0 bg-card z-10">{row.client_name}</td>
              {periods.map((p) => (
                <React.Fragment key={`row-${row.client_id}-${p.kind}-${p.value}`}>
                  <td className="px-3 py-2">
                    <input
                      type="datetime-local"
                      className="border rounded px-2 py-1 bg-background"
                      onChange={(e) => onChange(row.client_id, p.kind, p.value, "bill_received", e.target.value || null)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <input
                      type="datetime-local"
                      className="border rounded px-2 py-1 bg-background"
                      onChange={(e) => onChange(row.client_id, p.kind, p.value, "bill_entered", e.target.value || null)}
                    />
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="border rounded px-2 py-1 bg-background"
                      onChange={(e) => onChange(row.client_id, p.kind, p.value, "submitted", e.target.value || null)}
                    >
                      <option value=""></option>
                      <option value="submitted">Submitted</option>
                      <option value="challan">Challan</option>
                    </select>
                  </td>
                  <td className="px-3 py-2">
                    <select
                      className="border rounded px-2 py-1 bg-background"
                      onChange={(e) => onChange(row.client_id, p.kind, p.value, "gst3b", e.target.value || null)}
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
                      onChange={(e) => onChange(row.client_id, p.kind, p.value, "gstr1", e.target.value || null)}
                    >
                      <option value=""></option>
                      <option value="submitted">Submitted</option>
                      <option value="not filed">Not Filed</option>
                      <option value="nil return filed">Nil Return Filed</option>
                    </select>
                  </td>
                </React.Fragment>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </Card>
  )
})


