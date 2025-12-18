"use client"

import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import type { ClientRecord } from "@/lib/clients/types"
import type { ClientStatus } from "@/lib/clients/constants"
import { Eye, Pencil, Trash2, Copy } from "lucide-react"

interface ClientsCardListProps {
  clients: ClientRecord[]
  onViewDetails: (id: string) => void
  onEdit: (id: string) => void
  onDelete: (client: ClientRecord) => void
  onCopy: (value: string, label: string) => void
  onStatusChange: (client: ClientRecord, status: ClientStatus) => void
}

const FILING_BADGE_CLASSES: Record<string, string> = {
  Monthly: "bg-blue-500/20 text-blue-400",
  Quarterly: "bg-green-500/20 text-green-400",
  VAT: "bg-red-500/20 text-red-400",
  Composition: "bg-yellow-500/20 text-yellow-400",
}

function ClientsCardListComponent({ clients, onViewDetails, onEdit, onDelete, onCopy, onStatusChange }: ClientsCardListProps) {
  if (clients.length === 0) return null

  return (
    <div className="space-y-4 lg:hidden">
      {clients.map((client) => (
        <Card key={client.id} className="space-y-4 p-4">
          <div className="flex items-start justify-between gap-3">
            <div 
              className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
              onClick={() => onViewDetails(client.id)}
            >
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary/15">
                <span className="text-lg font-semibold text-primary">{client.name.charAt(0).toUpperCase()}</span>
              </div>
              <div>
                <h3 className="font-semibold text-foreground hover:text-primary transition-colors">{client.name}</h3>
                <Badge variant="outline" className="mt-1 text-xs capitalize">
                  {client.businessType || "—"}
                </Badge>
              </div>
            </div>
            <Select value={client.status} onValueChange={(value: ClientStatus) => onStatusChange(client, value)}>
              <SelectTrigger
                className={`h-8 w-24 border text-xs ${
                  client.status === "active"
                    ? "border-green-500/30 bg-green-500/10 text-green-400"
                    : "border-red-500/30 bg-red-500/10 text-red-400"
                }`}
              >
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="border border-border bg-card">
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2 text-sm text-muted-foreground">
            <a href={`mailto:${client.email}`} className="block text-foreground hover:text-primary hover:underline">
              {client.email}
            </a>
            {client.phone ? <div>{client.phone}</div> : null}
            <div className="flex flex-wrap gap-2">
              <Badge variant="outline" className={FILING_BADGE_CLASSES[client.filingType] ?? "bg-muted"}>
                {client.filingType}
              </Badge>
              <Badge variant="secondary" className="capitalize">
                {client.status}
              </Badge>
            </div>
            <div>GST: {client.gstNumber || "—"}</div>
            <div className="flex items-center justify-between gap-2">
              <span>User ID: {client.userId || "—"}</span>
              {client.userId ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => onCopy(client.userId, "User ID")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
            <div className="flex items-center justify-between gap-2">
              <span>Password: {client.userPassword || "—"}</span>
              {client.userPassword ? (
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8 text-muted-foreground hover:text-foreground"
                  onClick={() => onCopy(client.userPassword, "Password")}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              ) : null}
            </div>
            <div>Managed by: {client.reportBy || "—"}</div>
          </div>

          <Separator />

          <div className="flex items-center justify-end gap-2">
            <Button variant="outline" size="sm" onClick={() => onViewDetails(client.id)}>
              <Eye className="mr-1 h-3.5 w-3.5" /> View
            </Button>
            <Button variant="outline" size="sm" onClick={() => onEdit(client.id)}>
              <Pencil className="mr-1 h-3.5 w-3.5" /> Edit
            </Button>
            <Button variant="destructive" size="sm" onClick={() => onDelete(client)}>
              <Trash2 className="mr-1 h-3.5 w-3.5" /> Delete
            </Button>
          </div>
        </Card>
      ))}
    </div>
  )
}

export const ClientsCardList = memo(ClientsCardListComponent)
