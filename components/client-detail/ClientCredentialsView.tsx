"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Separator } from "@/components/ui/separator"
import { Eye, EyeOff, Mail, Phone } from "lucide-react"
import { ClientDetailRow } from "./ClientDetailRow"
import type { ClientDetailRecord } from "./types"

interface ClientCredentialsViewProps {
  client: ClientDetailRecord
  showMailPassword: boolean
  onToggleMailPassword: () => void
  showUserPassword: boolean
  onToggleUserPassword: () => void
}

export function ClientCredentialsView({
  client,
  showMailPassword,
  onToggleMailPassword,
  showUserPassword,
  onToggleUserPassword,
}: ClientCredentialsViewProps) {
  return (
    <>
      <Card className="space-y-4 rounded-xl border border-border/60 bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <Mail className="h-5 w-5 text-primary" />
          <div>
            <h3 className="text-lg font-semibold text-foreground">Mail & Bank Details</h3>
            <p className="text-sm text-muted-foreground">Secure mail access and banking information.</p>
          </div>
        </div>
    
        <div className="space-y-3">
        <ClientDetailRow label="Bank Name" value={client.bankName} />
          <ClientDetailRow label="Mail ID" value={client.mailId} />
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs uppercase tracking-wide text-muted-foreground/80">Mail Password</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                {showMailPassword ? client.mailPassword || "—" : client.mailPassword ? "••••••••" : "—"}
              </span>
              {client.mailPassword ? (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onToggleMailPassword}>
                  {showMailPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              ) : null}
            </div>
          </div>
          
        </div>
      </Card>

      <Card className="space-y-4 rounded-xl border border-border/60 bg-card p-6 shadow-sm">
        <div className="flex items-center gap-3">
          <Phone className="h-5 w-5 text-primary" />
          <div>
            <h3 className="text-lg font-semibold text-foreground">User Credentials</h3>
            <p className="text-sm text-muted-foreground">Portal access and secure authentication details.</p>
          </div>
        </div>

        <div className="space-y-3">
          <ClientDetailRow label="User ID" value={client.userId} />
          <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs uppercase tracking-wide text-muted-foreground/80">User Password</span>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-foreground">
                {showUserPassword ? client.userPassword || "—" : client.userPassword ? "••••••••" : "—"}
              </span>
              {client.userPassword ? (
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={onToggleUserPassword}>
                  {showUserPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              ) : null}
            </div>
          </div>
        </div>
      </Card>
    </>
  )
}
