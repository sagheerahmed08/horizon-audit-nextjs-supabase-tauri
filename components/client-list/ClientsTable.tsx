"use client"

import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { TableActions } from "@/components/ui/table-actions"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"
import { cn } from "@/lib/utils"
import type { ClientRecord } from "@/lib/clients/types"
import type { ClientStatus } from "@/lib/clients/constants"
import { Copy } from "lucide-react"

interface ClientsTableProps {
  clients: ClientRecord[]
  onViewDetails: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (client: ClientRecord) => void
  onCopy: (value: string, label: string) => void
  onStatusChange: (client: ClientRecord, status: ClientStatus) => void
  className?: string
}

const FILING_BADGE_CLASSES: Record<string, string> = {
  Monthly: "bg-blue-500/20 text-blue-400",
  Quarterly: "bg-green-500/20 text-green-400",
  VAT: "bg-red-500/20 text-red-400",
  Composition: "bg-yellow-500/20 text-yellow-400",
}

function ClientsTableComponent({ clients, onViewDetails, onEdit, onDelete, onCopy, onStatusChange, className }: ClientsTableProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<ClientRecord>(clients)

  if (clients.length === 0) {
    return null
  }

  return (
    <Card className={cn("bg-card border border-border overflow-hidden", className)}>
      <ScrollArea className="hidden lg:block">
        <table className="w-full">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <SortableTableHead
                sortDirection={getSortIcon("name") as any}
                onSort={() => handleSort("name")}
                className="px-6 py-4"
              >
                Client
              </SortableTableHead>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Contact</th>
              <SortableTableHead
                sortDirection={getSortIcon("filingType") as any}
                onSort={() => handleSort("filingType")}
                className="px-6 py-4"
              >
                Tax & Filing
              </SortableTableHead>
              <th className="px-6 py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground">Credentials</th>
              <SortableTableHead
                sortDirection={getSortIcon("reportBy") as any}
                onSort={() => handleSort("reportBy")}
                className="px-6 py-4"
              >
                Managed By
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("status") as any}
                onSort={() => handleSort("status")}
                className="px-6 py-4"
              >
                Status
              </SortableTableHead>
              <th className="px-6 py-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedData.map((client) => (
              <tr key={client.id} className={cn("transition-colors hover:bg-muted/30", client.status === "inactive" && "opacity-70")}> 
                <td className="px-6 py-4">
                  <div 
                    className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                    onClick={() => onViewDetails(client.id)}
                  >
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
                      <span className="text-sm font-semibold text-primary">{client.name.charAt(0).toUpperCase()}</span>
                    </div>
                    <div className="min-w-0">
                      <div className="max-w-[200px] truncate text-sm font-semibold text-foreground hover:text-primary transition-colors">{client.name}</div>
                      <div className="max-w-[220px] truncate text-xs text-muted-foreground">{client.address || "—"}</div>
                    </div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-muted-foreground">
                  <div className="space-y-1">
                    <a href={`mailto:${client.email}`} className="block truncate text-foreground hover:text-primary hover:underline">
                      {client.email}
                    </a>
                    {client.phone ? <div>{client.phone}</div> : null}
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-muted-foreground">
                  <div className="space-y-1">
                    <Badge
                      variant="outline"
                      className={cn("text-xs capitalize border-transparent", FILING_BADGE_CLASSES[client.filingType] ?? "bg-muted")}
                    >
                      {client.filingType}
                    </Badge>
                    <div className="text-xs">GST: {client.gstNumber || "—"}</div>
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-muted-foreground">
                  <div className="space-y-2">
                    <CredentialRow label="User ID" value={client.userId} onCopy={() => onCopy(client.userId, "User ID")} />
                    <CredentialRow label="Password" value={client.userPassword} onCopy={() => onCopy(client.userPassword, "Password")} />
                  </div>
                </td>
                <td className="px-6 py-4 text-sm text-foreground">{client.reportBy || "—"}</td>
                <td className="px-6 py-4">
                  <Select value={client.status} onValueChange={(value: ClientStatus) => onStatusChange(client, value)}>
                    <SelectTrigger
                      className={cn(
                        "h-8 w-28 text-xs",
                        client.status === "active"
                          ? "border-green-500/30 bg-green-500/10 text-green-400"
                          : "border-red-500/30 bg-red-500/10 text-red-400",
                      )}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="border border-border bg-card">
                      <SelectItem value="active">Active</SelectItem>
                      <SelectItem value="inactive">Inactive</SelectItem>
                    </SelectContent>
                  </Select>
                </td>
                <td className="px-6 py-4 text-right">
                  <TableActions
                    actions={[
                      {
                        label: "View details",
                        onClick: () => onViewDetails(client.id),
                      },
                      {
                        label: "Edit",
                        onClick: () => onEdit(client.id),
                      },
                      {
                        label: "Delete",
                        onClick: () => onDelete(client),
                        variant: "destructive",
                        requiresConfirm: true,
                        confirmTitle: "Delete client?",
                        confirmDescription: `This will permanently remove "${client.name}". This action cannot be undone.`,
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ScrollArea>
    </Card>
  )
}

interface CredentialRowProps {
  label: string
  value: string
  onCopy: () => void
}

function CredentialRow({ label, value, onCopy }: CredentialRowProps) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}:</span>
      <span className="min-w-0 flex-1 truncate text-sm text-foreground">{value || "—"}</span>
      {value ? (
        <Button type="button" variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground hover:text-foreground" onClick={onCopy}>
          <Copy className="h-3.5 w-3.5" />
        </Button>
      ) : null}
    </div>
  )
}

export const ClientsTable = memo(ClientsTableComponent)
