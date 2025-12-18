"use client"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export interface GSTClientDialogProps {
  open: boolean
  onOpenChange: (v: boolean) => void
  client?: {
    id: number
    name: string
    filing_type?: string | null
    managed_by?: string | null
    gst_number?: string | null
    pan_number?: string | null
    aadhar_number?: string | null
    business_type?: string | null
  }
}

export function GSTClientDialog({ open, onOpenChange, client }: GSTClientDialogProps) {
  if (!client) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl bg-card border border-border">
        <DialogHeader>
          <DialogTitle>
            {client.name} — GST Details
          </DialogTitle>
        </DialogHeader>
        <div className="grid gap-4">
          <DetailRow label="Filing Type" value={client.filing_type ? String(client.filing_type).toUpperCase() : "-"} />
          <DetailRow label="GST Number" value={client.gst_number || "-"} />
          <DetailRow label="PAN Number" value={client.pan_number || "-"} />
          <DetailRow label="Aadhar Number" value={client.aadhar_number || "-"} />
          <DetailRow label="Business Type" value={client.business_type || "-"} />
          <DetailRow label="Managed By" value={client.managed_by || "-"} />
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between border-b border-border/60 pb-2">
      <span className="text-sm text-muted-foreground">{label}</span>
      <span className="text-sm font-medium text-foreground">{value}</span>
    </div>
  )
}


