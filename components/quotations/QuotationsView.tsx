"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { StatsGrid } from "@/components/shared/StatsGrid"
import { formatCurrency } from "@/lib/quotations/utils"
import { FileText, CheckCircle2, Clock3, XCircle } from "lucide-react"
import type { QuotationRecord, QuotationStatus } from "@/lib/quotations/types"
import { useQuotations } from "./hooks/useQuotations"
import { useQuotationFilters } from "./hooks/useQuotationFilters"
import { QuotationFilters } from "./QuotationFilters"
import { QuotationTable } from "./QuotationTable"
import { QuotationViewDialog } from "./QuotationViewDialog"
import { QuotationForm } from "./QuotationForm"
import { PlusIcon } from "./icons"
import { supabase } from "@/lib/supabase"
import { openPrintDialog, generatePrintHTML } from "@/lib/quotations/print-utils"

type Quotation = QuotationRecord

export default function QuotationsView() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { quotations, clients, users, orgSettings, quotationItemsSuggestions, loading, reloadQuotations } = useQuotations()
  const {
    filteredQuotations,
    searchQuery,
    setSearchQuery,
    statusFilter,
    setStatusFilter,
    createdByFilter,
    setCreatedByFilter,
    datePreset,
    setDatePreset,
    issuedFrom,
    setIssuedFrom,
    issuedTo,
    setIssuedTo,
    applyPreset,
  } = useQuotationFilters(quotations)

  const [showViewDialog, setShowViewDialog] = useState(false)
  const [viewingQuote, setViewingQuote] = useState<Quotation | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingQuote, setEditingQuote] = useState<Quotation | null>(null)

  const statusOptions: QuotationStatus[] = ["draft", "sent", "accepted", "rejected"]
  const datePresetLabels: Record<string, string> = {
    all: "All time",
    today: "Today",
    week: "This Week",
    month: "This Month",
    year: "This Year",
    custom: "Custom Range",
  }

  const usernameLookup = useMemo(() => {
    const map = new Map<string, string>()
    users.forEach((u) => {
      map.set(u.username, u.full_name?.trim() ? u.full_name : u.username)
    })
    map.set("unknown", "Unknown")
    return map
  }, [users])

  // Stats calculation
  const totalQuoted = useMemo(() => filteredQuotations.reduce((sum, q) => sum + q.amount, 0), [filteredQuotations])
  const acceptedAmount = useMemo(() => filteredQuotations.filter((q) => q.status === "accepted").reduce((sum, q) => sum + q.amount, 0), [filteredQuotations])
  const pendingAmount = useMemo(() => filteredQuotations.filter((q) => q.status === "sent").reduce((sum, q) => sum + q.amount, 0), [filteredQuotations])
  const rejectedAmount = useMemo(() => filteredQuotations.filter((q) => q.status === "rejected").reduce((sum, q) => sum + q.amount, 0), [filteredQuotations])

  const quotationStats = useMemo(
    () => [
      {
        key: "total",
        label: "Total Quoted",
        value: formatCurrency(totalQuoted),
        icon: FileText,
        accentClassName: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
      },
      {
        key: "accepted",
        label: "Accepted",
        value: formatCurrency(acceptedAmount),
        icon: CheckCircle2,
        accentClassName: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
        valueClassName: "text-emerald-500",
      },
      {
        key: "pending",
        label: "Pending",
        value: formatCurrency(pendingAmount),
        icon: Clock3,
        accentClassName: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
        valueClassName: "text-blue-500",
      },
      {
        key: "rejected",
        label: "Rejected",
        value: formatCurrency(rejectedAmount),
        icon: XCircle,
        accentClassName: "bg-red-500/15 text-red-600 dark:text-red-400",
        valueClassName: "text-red-500",
      },
    ],
    [totalQuoted, acceptedAmount, pendingAmount, rejectedAmount],
  )

  const clearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
    setCreatedByFilter("all")
    applyPreset("today")
  }

  const isCustomPreset = datePreset === "custom"
  const isNonDefaultPreset = datePreset !== "today"
  const hasActiveFilters =
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    createdByFilter !== "all" ||
    (isNonDefaultPreset && !isCustomPreset) ||
    (isCustomPreset && (issuedFrom || issuedTo))

  const openDialog = (quote?: Quotation) => {
    setEditingQuote(quote || null)
    setShowForm(true)
  }

  const handleFormSave = () => {
    reloadQuotations()
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingQuote(null)
  }

  const viewQuotation = (quote: Quotation) => {
    setViewingQuote(quote)
    setShowViewDialog(true)
  }

  const updateStatus = async (id: string, newStatus: QuotationStatus) => {
    const { error } = await supabase.from("quotations").update({ status: newStatus }).eq("id", Number(id))
    if (error) {
      toast({
        title: "Error",
        description: "Failed to update status",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Status updated",
      })
      reloadQuotations()
    }
  }

  const deleteQuotation = async (id: string) => {
    if (!confirm("Are you sure you want to delete this quotation?")) return

    const { error } = await supabase.from("quotations").delete().eq("id", Number(id))
    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete quotation",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Quotation deleted",
      })
      reloadQuotations()
    }
  }

  const printQuotation = (quote: Quotation) => {
    if (!quote) return

    const viewClient = clients.find((c) => c.id === quote.clientId)
    const htmlContent = generatePrintHTML({
      quotationNumber: quote.number,
      issueDate: quote.createdDate || new Date().toISOString().split("T")[0],
      selectedClient: viewClient
        ? {
            name: viewClient.name,
            address: viewClient.address,
            phone: viewClient.phone,
          }
        : undefined,
      items: quote.items,
      orgSettings,
    })

    try {
      openPrintDialog(htmlContent)
      toast({
        title: "Print dialog opened",
        description: "Select your printer settings.",
      })
    } catch (error) {
      console.error("Failed to print", error)
      toast({
        title: "Print failed",
        description: "Unable to open the print dialogue.",
        variant: "destructive",
      })
    }
  }

  // Show form view when creating/editing
  if (showForm) {
    return (
      <QuotationForm
        quotation={editingQuote || undefined}
        quotations={quotations}
        clients={clients}
        orgSettings={orgSettings}
        quotationItemsSuggestions={quotationItemsSuggestions}
        onCancel={handleFormCancel}
        onSave={handleFormSave}
        user={user}
      />
    )
  }

  return (
    <div className="space-y-6">
      <StatsGrid items={quotationStats} gridClassName="sm:grid-cols-2 xl:grid-cols-4" />

      {/* Create New Quotation */}
      <div className="flex justify-end">
        <Button onClick={() => openDialog(undefined)} className="bg-primary hover:bg-primary/90 h-10 sm:h-11 px-4 sm:px-6 text-sm sm:text-base">
          <PlusIcon /> <span className="ml-2">Create Quotation</span>
        </Button>
      </div>

      {/* Filters */}
      <QuotationFilters
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        statusFilter={statusFilter}
        setStatusFilter={setStatusFilter}
        createdByFilter={createdByFilter}
        setCreatedByFilter={setCreatedByFilter}
        datePreset={datePreset}
        setDatePreset={setDatePreset}
        issuedFrom={issuedFrom}
        setIssuedFrom={setIssuedFrom}
        issuedTo={issuedTo}
        setIssuedTo={setIssuedTo}
        applyPreset={applyPreset}
        users={users}
        statusOptions={statusOptions}
        onClearFilters={clearFilters}
        hasActiveFilters={hasActiveFilters}
        filteredCount={filteredQuotations.length}
        totalCount={quotations.length}
        usernameLookup={usernameLookup}
        datePresetLabels={datePresetLabels}
      />

      {/* Quotations Table */}
      <QuotationTable
        quotations={filteredQuotations}
        loading={loading}
        totalCount={quotations.length}
        usernameLookup={usernameLookup}
        statusOptions={statusOptions}
        onView={viewQuotation}
        onEdit={openDialog}
        onDelete={deleteQuotation}
        onPrint={printQuotation}
        onStatusChange={updateStatus}
      />

      {/* View Quotation Dialog */}
      <QuotationViewDialog
        quotation={viewingQuote}
        open={showViewDialog}
        onClose={() => setShowViewDialog(false)}
        onEdit={openDialog}
        orgSettings={orgSettings}
        clients={clients}
        usernameLookup={usernameLookup}
      />
    </div>
  )
}

