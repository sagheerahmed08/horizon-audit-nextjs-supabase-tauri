"use client"

import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Building2, MapPin, Shield, ShieldCheck, User } from "lucide-react"
import { ClientDetailRow } from "./ClientDetailRow"
import { ClientCredentialsView } from "./ClientCredentialsView"
import type { ClientDetailRecord } from "./types"

interface ClientDetailsProps {
  client: ClientDetailRecord
  formatManagedBy: (username: string) => string
  showMailPassword: boolean
  onToggleMailPassword: () => void
  showUserPassword: boolean
  onToggleUserPassword: () => void
}

export function ClientDetails({
  client,
  formatManagedBy,
  showMailPassword,
  onToggleMailPassword,
  showUserPassword,
  onToggleUserPassword,
}: ClientDetailsProps) {
  const statusBadgeVariant = client.status === "active" ? "default" : "secondary"

  return (
    <div className="space-y-6">
      <Card className="rounded-xl border border-border/60 bg-card p-6 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div className="space-y-2">
            <h2 className="text-3xl font-semibold capitalize text-foreground">{client.name}</h2>
            <p className="flex items-center gap-2 text-sm text-muted-foreground">
              <Shield className="h-4 w-4 text-primary" />
              Joined on {client.joinDate ? new Date(client.joinDate).toLocaleDateString() : "—"}
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Badge variant="outline" className="flex items-center gap-1 text-xs capitalize">
              <ShieldCheck className="h-3.5 w-3.5" /> {client.filingType || "—"}
            </Badge>
            <Badge variant={statusBadgeVariant} className="text-xs capitalize">
              {client.status}
            </Badge>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="space-y-4 rounded-xl border border-border/60 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <User className="h-5 w-5 text-primary" />
            <div>
              <h3 className="text-lg font-semibold text-foreground">Contact Information</h3>
              <p className="text-sm text-muted-foreground">Primary contacts and communication channels.</p>
            </div>
          </div>
          <div className="space-y-3">
            <ClientDetailRow label="Email" value={client.email} />
            <ClientDetailRow label="Phone" value={client.phone} />
            <ClientDetailRow label="Alternate Phone" value={client.altPhone} />
            <ClientDetailRow label="Aadhar Number" value={client.aadharNumber} />
            <ClientDetailRow label="Address" value={client.address?.trim().length ? client.address : "—"} />
          </div>
        </Card>

        <Card className="space-y-4 rounded-xl border border-border/60 bg-card p-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Building2 className="h-5 w-5 text-primary" />
            <div>
              <h3 className="text-lg font-semibold text-foreground">Tax & Compliance</h3>
              <p className="text-sm text-muted-foreground">Key information for filings and audits.</p>
            </div>
          </div>
          <div className="space-y-3">
            <ClientDetailRow label="GST Number" value={client.gstNumber} />
            <ClientDetailRow label="PAN Number" value={client.panNumber} />
            <ClientDetailRow label="Filing Type" value={client.filingType} />
            <ClientDetailRow label="Business Type" value={client.businessType} />
            <ClientDetailRow label="Managed By" value={formatManagedBy(client.managedBy)} />
          </div>
        </Card>

        <ClientCredentialsView
          client={client}
          showMailPassword={showMailPassword}
          onToggleMailPassword={onToggleMailPassword}
          showUserPassword={showUserPassword}
          onToggleUserPassword={onToggleUserPassword}
        />
      </div>
    </div>
  )
}
