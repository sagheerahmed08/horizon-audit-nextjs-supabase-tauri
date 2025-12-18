"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { supabase } from "@/lib/supabase"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/lib/auth-context"
import { buildNavDefinitions, getAllowedNavItems, type NavItem } from "@/lib/navigation"
import { useToast } from "@/hooks/use-toast"
import { Save, ArrowLeft, Calendar, FileText, CheckCircle2, RotateCcw } from "lucide-react"

interface GSTClientMonthPageProps {
  clientId: number
  year: number
  month: number
}

export default function GSTClientMonthPageClient({ clientId, year, month }: GSTClientMonthPageProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [client, setClient] = useState<any>(null)
  const [row, setRow] = useState<any>(null)
  const [saving, setSaving] = useState(false)
  const [loading, setLoading] = useState(true)
  const { toast } = useToast()
  const [form, setForm] = useState({
    bill_received: "" as string,
    bill_entered: "" as string,
    submitted: "" as string,
    gst3b: "" as string,
    gstr1: "" as string,
    gst_fee_paid: "" as string,
  })
  const [initialForm, setInitialForm] = useState({
    bill_received: "" as string,
    bill_entered: "" as string,
    submitted: "" as string,
    gst3b: "" as string,
    gstr1: "" as string,
    gst_fee_paid: "" as string,
  })

  useEffect(() => {
    ;(async () => {
      const { data: clientData } = await supabase.from("clients").select("id,name,managed_by,filing_type").eq("id", clientId).single()
      setClient(clientData)
      
      // Determine if this is a quarterly/composition client
      const filingType = (clientData?.filing_type || "monthly").toString().toLowerCase()
      const isQuarterly = filingType === "quarterly" || filingType === "composition"
      
      // Build query based on filing type
      let tasksQuery = supabase
        .from("gst_tasks")
        .select("*")
        .eq("client_id", clientId)
        .eq("year", year)
      
      if (isQuarterly) {
        // For quarterly/composition, calculate quarter from month
        const quarter = Math.floor((month - 1) / 3) + 1
        tasksQuery = tasksQuery.eq("period_quarter", quarter).is("period_month", null)
      } else {
        // For monthly/VAT, use the month directly
        tasksQuery = tasksQuery.eq("period_month", month).is("period_quarter", null)
      }
      
      const { data, error } = await tasksQuery.maybeSingle()
      
      // Handle case where no record exists yet
      if (error && error.code !== "PGRST116") {
        console.error("Error loading GST task:", error)
      }
      
      setRow(data)
      const initialFormData = {
        bill_received: data?.bill_received ? new Date(data.bill_received).toISOString().slice(0, 16) : "",
        bill_entered: data?.bill_entered ? new Date(data.bill_entered).toISOString().slice(0, 16) : "",
        submitted: data?.submitted || "",
        gst3b: data?.gst3b || "",
        gstr1: data?.gstr1 || "",
        gst_fee_paid: data?.gst_fee_paid || "",
      }
      setInitialForm(initialFormData)
      setForm(initialFormData)
      setLoading(false)
    })()
  }, [clientId, year, month])

  const monthLabel = year < 2023 
    ? new Date(year, month - 1, 1).toLocaleString(undefined, { month: "long" })
    : new Date(year, month - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" })

  const hasChanges = JSON.stringify(form) !== JSON.stringify(initialForm)

  const resetForm = () => {
    setForm(initialForm)
    toast({
      title: "Changes reset",
      description: "All changes have been reverted.",
    })
  }

  const handleChange = (field: keyof typeof form, value: string | boolean) => {
    setForm((f) => ({ ...f, [field]: value }))
  }

  const formatTimestamp = (timestamp: string | null | undefined) => {
    if (!timestamp) return null
    return new Date(timestamp).toLocaleString(undefined, { 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric', 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: true
    })
  }

  const save = useCallback(async () => {
    setSaving(true)
    const filingType = (client?.filing_type || "monthly").toString().toLowerCase()
    const isMonthlyLike = filingType === "monthly" || filingType === "vat"
    const isQuarterLike = filingType === "quarterly" || filingType === "composition"

    // Track which fields changed to update their individual timestamps
    const now = new Date().toISOString()
    const fieldChanged = {
      submitted: form.submitted !== initialForm.submitted,
      gst3b: form.gst3b !== initialForm.gst3b,
      gstr1: form.gstr1 !== initialForm.gstr1,
    }

    const payload: any = {
      client_id: clientId,
      filing_type: filingType,
      year,
      period_month: isMonthlyLike ? month : null,
      period_quarter: isQuarterLike ? Math.floor((month - 1) / 3) + 1 : null,
      submitted: form.submitted || null,
      gst3b: form.gst3b || null,
      gstr1: form.gstr1 || null,
      gst_fee_paid: form.gst_fee_paid || null,
      gst_fee_paid_date: form.gst_fee_paid === "paid" ? new Date().toISOString() : null,
      bill_received: form.bill_received ? new Date(form.bill_received).toISOString() : null,
      bill_received_nil: false,
      bill_entered: form.bill_entered ? new Date(form.bill_entered).toISOString() : null,
      bill_entered_nil: false,
    }

    // Update individual timestamps only for fields that changed
    if (fieldChanged.submitted) {
      payload.submitted_updated_at = now
    }
    if (fieldChanged.gst3b) {
      payload.gst3b_updated_at = now
    }
    if (fieldChanged.gstr1) {
      payload.gstr1_updated_at = now
    }

    // Manually upsert because partial unique indexes are not always usable with onConflict
    // Note: Use .is() for NULL values, .eq() for non-null values
    let matchQuery = supabase
      .from("gst_tasks")
      .select("id")
      .eq("client_id", clientId)
      .eq("filing_type", filingType)
      .eq("year", year)
    
    // Handle NULL properly: use .is() for null, .eq() for values
    if (payload.period_month === null) {
      matchQuery = matchQuery.is("period_month", null)
    } else {
      matchQuery = matchQuery.eq("period_month", payload.period_month)
    }
    
    if (payload.period_quarter === null) {
      matchQuery = matchQuery.is("period_quarter", null)
    } else {
      matchQuery = matchQuery.eq("period_quarter", payload.period_quarter)
    }

    const existing = await matchQuery.maybeSingle()

    let error: any = null
    let data: any = null
    if (existing.data?.id) {
      const res = await supabase.from("gst_tasks").update(payload).eq("id", existing.data.id).select("*").single()
      error = res.error
      data = res.data
    } else {
      const res = await supabase.from("gst_tasks").insert(payload).select("*").single()
      error = res.error
      data = res.data
    }
    setSaving(false)
    
    // Check if there's a real error (with message or code)
    const hasRealError = error && (error.message || error.code)
    
    if (!hasRealError) {
      setRow(data)
      // Update initial form to reflect saved state
      const updatedFormData = {
        bill_received: data?.bill_received ? new Date(data.bill_received).toISOString().slice(0, 16) : "",
        bill_entered: data?.bill_entered ? new Date(data.bill_entered).toISOString().slice(0, 16) : "",
        submitted: data?.submitted || "",
        gst3b: data?.gst3b || "",
        gstr1: data?.gstr1 || "",
        gst_fee_paid: data?.gst_fee_paid || "",
      }
      setInitialForm(updatedFormData)
      toast({
        title: "Saved successfully",
        description: "GST task data has been updated.",
      })
    } else {
        console.error("Save failed", {
        message: error.message,
        code: error.code,
        details: error.details,
        hint: error.hint,
        })
      toast({
        title: "Save failed",
        description: error.message || "Please ensure filing type and values are valid.",
        variant: "destructive",
      })
    }
  }, [clientId, client?.filing_type, year, month, form, initialForm, toast])

  const content = (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => router.push(`/dashboard/gst-task/client?id=${clientId}&year=${year}`)}
          className="gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="text-xl font-semibold text-foreground">
          {client?.name || "Client"} — {monthLabel}
        </div>
        <div className="flex items-center gap-2">
          {hasChanges && (
            <Button
              variant="outline"
              onClick={resetForm}
              disabled={saving || loading}
              className="gap-2"
            >
              <RotateCcw className="h-4 w-4" />
              Reset
            </Button>
          )}
          <Button
          onClick={save}
            disabled={saving || loading || !hasChanges}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            <Save className="h-4 w-4" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {/* Client Info Card */}
      <Card className="p-6 border border-border bg-card">
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
          <FileText className="h-5 w-5" />
          Client Information
        </h3>
        <div className="grid gap-4 sm:grid-cols-3">
          <InfoField label="Client Name" value={client?.name || "-"} />
          <InfoField label="Managed By" value={client?.managed_by || "-"} />
          <InfoField label="Filing Type" value={client?.filing_type || "-"} />
        </div>
        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2 mt-6">
          <Calendar className="h-5 w-5" />
          Bill Information
        </h3>
        <div className="grid gap-6 sm:grid-cols-2">
          <div className="space-y-3">
            <Label htmlFor="bill_received" className="text-sm font-medium">
              Bill Received
            </Label>
            <Input
              id="bill_received"
              type="datetime-local"
              value={form.bill_received}
              onChange={(e) => handleChange("bill_received", e.target.value)}
              className="w-full"
              placeholder="Select date and time"
              title="Bill received date and time"
            />
          </div>

          <div className="space-y-3">
            <Label htmlFor="bill_entered" className="text-sm font-medium">
              Bill Entered
            </Label>
            <Input
              id="bill_entered"
              type="datetime-local"
              value={form.bill_entered}
              onChange={(e) => handleChange("bill_entered", e.target.value)}
              className="w-full"
              placeholder="Select date and time"
              title="Bill entered date and time"
            />
          </div>
          </div>

        <h3 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2 mt-6">
          <CheckCircle2 className="h-5 w-5" />
          GST Filing Status
        </h3>
        <div className="grid gap-6 sm:grid-cols-3">
          <div className="space-y-2">
            <Label htmlFor="submitted" className="text-sm font-medium">
              Submitted
            </Label>
            <Select
              value={form.submitted || undefined}
              onValueChange={(value) => handleChange("submitted", value === "clear" ? "" : value)}
            >
              <SelectTrigger id="submitted" className="w-full" aria-label="Submitted status" title="Submitted status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clear">—</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="challan">Challan</SelectItem>
              </SelectContent>
            </Select>
            {row?.submitted_updated_at && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Last updated: {formatTimestamp(row.submitted_updated_at)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gst3b" className="text-sm font-medium">
              GST3B
            </Label>
            <Select
              value={form.gst3b || undefined}
              onValueChange={(value) => handleChange("gst3b", value === "clear" ? "" : value)}
            >
              <SelectTrigger id="gst3b" className="w-full" aria-label="GST3B status" title="GST3B status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clear">—</SelectItem>
                <SelectItem value="filed">Filed</SelectItem>
                <SelectItem value="not filed">Not Filed</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="nil return filed">Nil Return Filed</SelectItem>
              </SelectContent>
            </Select>
            {row?.gst3b_updated_at && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Last updated: {formatTimestamp(row.gst3b_updated_at)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gstr1" className="text-sm font-medium">
              GSTR1
            </Label>
            <Select
              value={form.gstr1 || undefined}
              onValueChange={(value) => handleChange("gstr1", value === "clear" ? "" : value)}
            >
              <SelectTrigger id="gstr1" className="w-full" aria-label="GSTR1 status" title="GSTR1 status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="clear">—</SelectItem>
                <SelectItem value="submitted">Submitted</SelectItem>
                <SelectItem value="not filed">Not Filed</SelectItem>
                <SelectItem value="nil return filed">Nil Return Filed</SelectItem>
              </SelectContent>
            </Select>
            {row?.gstr1_updated_at && (
              <p className="text-xs text-muted-foreground mt-1.5">
                Last updated: {formatTimestamp(row.gstr1_updated_at)}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="gst_fee_paid" className="text-sm font-medium">
              GST Fee
            </Label>
            <Select
              value={form.gst_fee_paid || undefined}
              onValueChange={(value) => handleChange("gst_fee_paid", value === "__clear__" ? "" : value)}
            >
              <SelectTrigger id="gst_fee_paid" className="w-full" aria-label="GST Fee status" title="GST Fee status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__clear__">—</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="not_paid">Not Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </Card>
    </div>
  )

  if (!user) return content

  const navItems = buildNavDefinitions(getAllowedNavItems(user?.role, user?.tabPermissions as any))

  return (
    <AppShell
      navItems={navItems}
      activeNav={"gst-task" as NavItem}
      onSelectNavAction={(nav) => router.push(`/?nav=${nav}`)}
      onLogoutAction={() => router.push("/login")}
      user={user}
      headerTitle="GST Task"
      headerSubtitle={`Client: ${client?.name || ""} - ${monthLabel}`}
    >
      {content}
    </AppShell>
  )
}

function InfoField({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1">
      <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
      <div className="text-sm font-medium text-foreground">{value}</div>
    </div>
  )
}

