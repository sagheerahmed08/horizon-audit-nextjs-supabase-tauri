"use client"

import { useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { StatsGrid } from "@/components/shared/StatsGrid"
import { formatCurrency } from "@/lib/invoices/utils"
import { FileText, CheckCircle2, Clock3 } from "lucide-react"
import type { InvoiceRecord } from "@/lib/invoices/types"
import type { InvoiceStatus } from "@/lib/invoices/utils"
import { useInvoices } from "./hooks/useInvoices"
import { useInvoiceFilters } from "./hooks/useInvoiceFilters"
import { InvoiceFilters } from "./InvoiceFilters"
import { InvoiceTable } from "./InvoiceTable"
import { InvoiceViewDialog } from "./InvoiceViewDialog"
import { InvoiceForm } from "./InvoiceForm"
import { PlusIcon } from "./icons"
import { supabase } from "@/lib/supabase"
import { openPrintDialog, generatePrintHTML } from "@/lib/invoices/print-utils"

type Invoice = InvoiceRecord

export default function InvoicesView() {
  const { user } = useAuth()
  const { toast } = useToast()
  const { invoices, clients, users, orgSettings, invoiceItemsSuggestions, loading, reloadInvoices } = useInvoices()
  const {
    filteredInvoices,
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
  } = useInvoiceFilters(invoices)

  const [showViewDialog, setShowViewDialog] = useState(false)
  const [viewingInvoice, setViewingInvoice] = useState<Invoice | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<Invoice | null>(null)

  const statusOptions: InvoiceStatus[] = ["draft", "sent", "paid"]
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
  const totalQuoted = useMemo(() => filteredInvoices.reduce((sum, q) => sum + q.amount, 0), [filteredInvoices])
  const paidAmount = useMemo(() => filteredInvoices.filter((q) => q.status === "paid").reduce((sum, q) => sum + q.amount, 0), [filteredInvoices])
  const pendingAmount = useMemo(() => filteredInvoices.filter((q) => q.status === "sent").reduce((sum, q) => sum + q.amount, 0), [filteredInvoices])

  const invoiceStats = useMemo(
    () => [
      {
        key: "total",
        label: "Total Quoted",
        value: formatCurrency(totalQuoted),
        icon: FileText,
        accentClassName: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
      },
      {
        key: "paid",
        label: "Paid",
        value: formatCurrency(paidAmount),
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
    ],
    [totalQuoted, paidAmount, pendingAmount],
  )

  const clearFilters = () => {
    setSearchQuery("")
    setStatusFilter("all")
    setCreatedByFilter("all")
    applyPreset("today")
  }

  const isCustomPreset = datePreset === "custom"
  const isNonDefaultPreset = datePreset !== "today"
  const hasActiveFilters = Boolean(
    searchQuery.trim() !== "" ||
    statusFilter !== "all" ||
    createdByFilter !== "all" ||
    (isNonDefaultPreset && !isCustomPreset) ||
    (isCustomPreset && (issuedFrom || issuedTo))
  )

  const openDialog = (invoice?: Invoice) => {
    setEditingInvoice(invoice || null)
    setShowForm(true)
  }

  const handleFormSave = () => {
    reloadInvoices()
  }

  const handleFormCancel = () => {
    setShowForm(false)
    setEditingInvoice(null)
  }

  const viewInvoice = (invoice: Invoice) => {
    setViewingInvoice(invoice)
    setShowViewDialog(true)
  }

  const updateStatus = async (id: string, newStatus: InvoiceStatus) => {
    const { error } = await supabase.from("invoices").update({ status: newStatus }).eq("id", Number(id))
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
      reloadInvoices()
    }
  }


  const deleteInvoice = async (id: string) => {
    if (!confirm("Are you sure you want to delete this Invoice?")) return

    const { error } = await supabase.from("invoices").delete().eq("id", Number(id))
    if (error) {
      toast({
        title: "Error",
        description: "Failed to delete Invoice",
        variant: "destructive",
      })
    } else {
      toast({
        title: "Success",
        description: "Invoice deleted",
      })
      reloadInvoices()
    }
  }

  const printInvoice = (invoice: Invoice) => {
    if (!invoice) return

    const viewClient = clients.find((c) => c.id === invoice.clientId)
    const htmlContent = generatePrintHTML({
      invoiceNumber: invoice.number,
      issueDate: invoice.createdDate || new Date().toISOString().split("T")[0],
      selectedClient: viewClient
        ? {
            name: viewClient.name,
            address: viewClient.address,
            phone: viewClient.phone,
          }
        : undefined,
      modeOfPayment: invoice.modeOfPayment,
      items: invoice.items,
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
      <InvoiceForm
        invoice={editingInvoice || undefined}
        invoices={invoices}
        clients={clients}
        orgSettings={orgSettings}
        invoiceItemsSuggestions={invoiceItemsSuggestions}
        onCancel={handleFormCancel}
        onSave={handleFormSave}
        user={user}
      />
    )
  }

  return (
    <div className="space-y-6">
      <StatsGrid items={invoiceStats} gridClassName="sm:grid-cols-2 xl:grid-cols-4" />

      {/* Create New Invoice */}
      <div className="flex justify-end">
        <Button onClick={() => openDialog(undefined)} className="bg-primary hover:bg-primary/90 h-10 sm:h-11 px-4 sm:px-6 text-sm sm:text-base">
          <PlusIcon /> <span className="ml-2">Create Invoice</span>
        </Button>
      </div>

      {/* Filters */}
      <InvoiceFilters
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
        filteredCount={filteredInvoices.length}
        totalCount={invoices.length}
        usernameLookup={usernameLookup}
        datePresetLabels={datePresetLabels}
      />

      {/* Invoices Table */}
      <InvoiceTable
        invoices={filteredInvoices}
        loading={loading}
        totalCount={invoices.length}
        usernameLookup={usernameLookup}
        statusOptions={statusOptions}
        onView={viewInvoice}
        onEdit={openDialog}
        onDelete={deleteInvoice}
        onPrint={printInvoice}
        onStatusChange={updateStatus}
      />

      {/* View Invoice Dialog */}
      <InvoiceViewDialog
        invoice={viewingInvoice}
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


