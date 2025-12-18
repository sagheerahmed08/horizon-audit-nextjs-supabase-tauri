"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { useToast } from "@/hooks/use-toast"
import { useAuth } from "@/lib/auth-context"
import { useClients } from "@/hooks/useClients"
import { useClientBusinessTypes } from "@/hooks/useClientBusinessTypes"
import { useDebounce } from "@/hooks/useDebounce"
import { ClientStats } from "./ClientStats"
import { ClientListToolbar } from "@/components/client-list/ClientListToolbar"
import { ClientsTable } from "@/components/client-list/ClientsTable"
import { ClientsCardList } from "@/components/client-list/ClientsCardList"
import ClientForm from "@/components/client-form"
import type { ClientFormValues } from "@/components/clients/form/schema"
import { FILING_TYPES } from "@/lib/clients/constants"
import type { ClientRecord } from "@/lib/clients/types"
import { supabase } from "@/lib/supabase"
import { Label } from "@/components/ui/label"

const filingFilterOptions = ["All filings", ...FILING_TYPES]

const defaultFormValues: ClientFormValues = {
  name: "",
  email: "",
  phone: "",
  altPhone: "",
  address: "",
  gstNumber: "",
  panNumber: "",
  aadharNumber: "",
  filingType: "Monthly",
  businessType: "Retail and wholesale",
  bankName: "",
  mailId: "",
  mailPassword: "",
  userId: "",
  userPassword: "",
  reportBy: "",
  status: "active",
}

export function ClientsView() {
  const router = useRouter()
  const { toast } = useToast()
  const { user } = useAuth()

  const role = user?.role ?? "staff"
  const currentUsername = user?.username ?? ""
  const canViewAll = role === "founder"
  const canManageAssignments = role === "founder"

  const { clients, loading, deleteClient, updateClientStatus } = useClients({
    userId: user?.id,
    username: currentUsername,
    role,
  })

  const { businessTypes, addBusinessType } = useClientBusinessTypes()

  const [searchQuery, setSearchQuery] = useState("")
  const debouncedSearch = useDebounce(searchQuery, 250)
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all")
  const [businessTypeFilter, setBusinessTypeFilter] = useState<string>("All business types")
  const [filingFilter, setFilingFilter] = useState<string>("All filings")
  const [managerFilter, setManagerFilter] = useState<string>(canViewAll ? "all" : currentUsername)
  
  const [dialogOpen, setDialogOpen] = useState(false)
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create")
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [userOptions, setUserOptions] = useState<Array<{ username: string; fullName: string | null }>>([])

  const activeCount = useMemo(() => clients.filter((client) => client.status === "active").length, [clients])
  const inactiveCount = useMemo(() => clients.filter((client) => client.status === "inactive").length, [clients])

  const managerOptions = useMemo(() => {
    const set = new Set<string>()
    clients.forEach((client) => {
      if (client.reportBy) set.add(client.reportBy)
    })
    if (!canViewAll && currentUsername) {
      set.add(currentUsername)
    }
    return Array.from(set)
  }, [clients, canViewAll, currentUsername])

  useEffect(() => {
    const loadUsers = async () => {
      if (!canManageAssignments) {
        setUserOptions([])
        return
      }
      const { data, error } = await supabase
        .from("users")
        .select("username, full_name")
        .eq("is_active", true)
        .order("username", { ascending: true })

      if (error) {
        console.error("Failed to load team members", error.message)
        setUserOptions([])
        return
      }
      setUserOptions((data ?? []).map((user) => ({ username: user.username, fullName: user.full_name })))
    }
    loadUsers()
  }, [canManageAssignments])

  const filteredClients = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase()
    return clients
      .filter((client) => {
        if (!query) return true
        const searchable = [
          client.name,
          client.email,
          client.phone,
          client.altPhone,
          client.gstNumber,
          client.panNumber,
          client.mailId,
          client.businessType,
          client.filingType,
          client.reportBy,
        ]
          .join(" ")
          .toLowerCase()
        return searchable.includes(query)
      })
      .filter((client) => (businessTypeFilter === "All business types" ? true : client.businessType === businessTypeFilter))
      .filter((client) => (filingFilter === "All filings" ? true : client.filingType === filingFilter))
      .filter((client) => (statusFilter === "all" ? true : client.status === statusFilter))
      .filter((client) => (managerFilter === "all" ? true : client.reportBy === managerFilter))
  }, [clients, debouncedSearch, businessTypeFilter, filingFilter, statusFilter, managerFilter])

  const [page, setPage] = useState(1)
  const pageSize = 20
  const totalPages = Math.max(1, Math.ceil(filteredClients.length / pageSize))

  useEffect(() => {
    setPage(1)
  }, [debouncedSearch, businessTypeFilter, filingFilter, statusFilter, managerFilter])

  useEffect(() => {
    if (page > totalPages) {
      setPage(totalPages)
    }
  }, [page, totalPages])

  const paginatedClients = useMemo(() => {
    const start = (page - 1) * pageSize
    return filteredClients.slice(start, start + pageSize)
  }, [filteredClients, page])

  useEffect(() => {
    if (businessTypeFilter !== "All business types" && !businessTypes.includes(businessTypeFilter)) {
      setBusinessTypeFilter("All business types")
    }
  }, [businessTypes, businessTypeFilter])

  const openCreateDialog = () => {
    setSelectedClientId(null)
    setDialogMode("create")
    setDialogOpen(true)
  }

  const openEditDialog = (clientId: string) => {
    setDialogMode("edit")
    setSelectedClientId(clientId)
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setFormSubmitting(false)
    setSelectedClientId(null)
  }

  const getInitialValues = (): ClientFormValues => {
    if (!selectedClientId) {
      return {
        ...defaultFormValues,
        businessType: businessTypes[0] ?? defaultFormValues.businessType,
        reportBy: canManageAssignments ? "" : currentUsername,
      }
    }
    const client = clients.find((item) => item.id === selectedClientId)
    if (!client) {
      return {
        ...defaultFormValues,
        businessType: businessTypes[0] ?? defaultFormValues.businessType,
        reportBy: canManageAssignments ? "" : currentUsername,
      }
    }
    return {
      name: client.name,
      email: client.email,
      phone: client.phone,
      altPhone: client.altPhone,
      address: client.address,
      gstNumber: client.gstNumber,
      panNumber: client.panNumber,
      aadharNumber: client.aadharNumber || "",
      filingType: client.filingType,
      businessType: client.businessType || businessTypes[0] || defaultFormValues.businessType,
      bankName: client.bankName,
      mailId: client.mailId,
      mailPassword: client.mailPassword,
      userId: client.userId,
      userPassword: client.userPassword,
      reportBy: client.reportBy,
      status: client.status,
    }
  }

  const handleSubmit = async (values: ClientFormValues) => {
    setFormSubmitting(true)
    const assignedReportBy = values.reportBy.trim() || currentUsername
    if (!assignedReportBy) {
      toast({ title: "Select manager", description: "Please choose a report handler for this client.", variant: "destructive" })
      setFormSubmitting(false)
      return
    }

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      alt_phone: values.altPhone.trim(),
      address: values.address.trim(),
      gst_number: values.gstNumber.trim(),
      pan_number: values.panNumber.trim(),
      aadhar_number: values.aadharNumber.trim(),
      filing_type: values.filingType,
      business_type: values.businessType || businessTypes[0] || defaultFormValues.businessType,
      bank_name: values.bankName.trim(),
      mail_id: values.mailId?.trim() || "",
      mail_password: values.mailPassword || "",
      user_id: values.userId?.trim() || "",
      user_password: values.userPassword,
      managed_by: assignedReportBy,
      status: canManageAssignments ? values.status : "active",
    }

    if (dialogMode === "edit" && selectedClientId) {
      const { error } = await supabase.from("clients").update(payload).eq("id", Number(selectedClientId))
      if (error) {
        toast({ title: "Update failed", description: error.message || "Unable to update client details.", variant: "destructive" })
      } else {
        toast({ title: "Client updated", description: `${values.name} updated successfully.` })
        closeDialog()
      }
    } else {
      const { error } = await supabase.from("clients").insert({
        ...payload,
        join_date: new Date().toISOString().split("T")[0],
      })
      if (error) {
        toast({ title: "Creation failed", description: error.message || "Unable to create client.", variant: "destructive" })
      } else {
        toast({ title: "Client added", description: `${values.name} added to directory.` })
        closeDialog()
      }
    }
    setFormSubmitting(false)
  }

  const handleDelete = async (client: ClientRecord) => {
    const confirmation = confirm(`Delete ${client.name}? This action cannot be undone.`)
    if (!confirmation) return
    try {
      await deleteClient(client.id)
      toast({ title: "Client deleted", description: `${client.name} removed.` })
    } catch (error: any) {
      toast({ title: "Deletion failed", description: error?.message || "Could not remove client.", variant: "destructive" })
    }
  }

  const handleStatusChange = async (client: ClientRecord, status: "active" | "inactive") => {
    try {
      await updateClientStatus(client.id, status)
      toast({ title: "Status updated", description: `${client.name} marked as ${status}.` })
    } catch (error: any) {
      toast({ title: "Status update failed", description: error?.message || "Unable to update client status.", variant: "destructive" })
    }
  }

  const handleViewDetails = (clientId: string) => {
    router.push(`/clients?id=${clientId}`)
  }

  const handleCopyToClipboard = async (value: string, label: string) => {
    if (!value) return
    try {
      await navigator.clipboard.writeText(value)
      toast({ title: "Copied", description: `${label} copied to clipboard.` })
    } catch (error) {
      toast({ title: "Copy failed", description: "Unable to copy value.", variant: "destructive" })
    }
  }

  const handleAddBusinessType = async (label: string) => {
    const result = await addBusinessType(label)
    if (result.success) {
      toast({ title: "Business type added", description: `${label.trim()} is now available.` })
      setBusinessTypeFilter("All business types")
      return { success: true }
    }
    return result
  }

  return (
    <div className="space-y-6">

      <ClientStats
        total={clients.length}
        active={activeCount}
        inactive={inactiveCount}
        onSelect={(filter) => setStatusFilter(filter)}
        activeFilter={statusFilter}
      />

      <div className="flex justify-end">
        <Button onClick={openCreateDialog} className="bg-primary hover:bg-primary/90 whitespace-nowrap">
          + Add Business Client
        </Button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-card p-4">
        <ClientListToolbar
          search={searchQuery}
          onSearchChange={setSearchQuery}
          status={statusFilter}
          onStatusChange={setStatusFilter}
          filing={filingFilter}
          filingOptions={filingFilterOptions}
          onFilingChange={setFilingFilter}
          businessType={businessTypeFilter}
          businessTypeOptions={businessTypes}
          onBusinessTypeChange={setBusinessTypeFilter}
          manager={managerFilter}
          managerOptions={managerOptions}
          onManagerChange={setManagerFilter}
          canFilterByManager={canViewAll}
          currentUsername={currentUsername}
        />
        <div className="mt-4 text-sm text-muted-foreground">
          Showing {filteredClients.length} of {clients.length} clients
        </div>
      </div>

      {loading ? (
        <Card className="border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Loading clients…</p>
        </Card>
      ) : filteredClients.length === 0 ? (
        <Card className="border border-border bg-card p-12 text-center">
          <p className="text-muted-foreground">
            {searchQuery || businessTypeFilter !== "All business types" || filingFilter !== "All filings" || statusFilter !== "all"
              ? "No clients match your filters"
              : "No clients added yet"}
          </p>
          <Button className="mt-4" onClick={openCreateDialog}>
            + Add your first client
          </Button>
        </Card>
      ) : (
        <>
          <ClientsTable
            clients={paginatedClients}
            onViewDetails={handleViewDetails}
            onEdit={openEditDialog}
            onDelete={handleDelete}
            onCopy={handleCopyToClipboard}
            onStatusChange={handleStatusChange}
            className={loading ? "pointer-events-none opacity-50" : undefined}
          />
          <ClientsCardList
            clients={paginatedClients}
            onViewDetails={handleViewDetails}
            onEdit={openEditDialog}
            onDelete={handleDelete}
            onCopy={handleCopyToClipboard}
            onStatusChange={handleStatusChange}
          />
          {totalPages > 1 && (
            <div className="flex items-center justify-between rounded-lg border border-border/60 bg-card px-4 py-3 text-sm text-muted-foreground">
              <span>
                Showing {(page - 1) * pageSize + 1}-{Math.min(page * pageSize, filteredClients.length)} of {filteredClients.length} clients
              </span>
              <div className="flex items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => setPage((prev) => Math.max(prev - 1, 1))} disabled={page === 1}>
                  Previous
                </Button>
                <span>
                  Page {page} of {totalPages}
                </span>
                <Button type="button" variant="outline" size="sm" onClick={() => setPage((prev) => Math.min(prev + 1, totalPages))} disabled={page === totalPages}>
                  Next
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl bg-card border border-border">
          <DialogHeader>
            <DialogTitle>{dialogMode === "edit" ? "Edit Client" : "Register New Client"}</DialogTitle>
          </DialogHeader>
          <ClientForm
            key={`${dialogMode}-${selectedClientId || 'new'}-${dialogOpen}`}
            mode={dialogMode}
            initialValues={getInitialValues()}
            submitting={formSubmitting}
            businessTypeOptions={businessTypes}
            onCancelAction={closeDialog}
            onSubmitAction={handleSubmit}
            canEditReportBy={canManageAssignments}
            currentUserName={currentUsername}
            canEditStatus={true}
            userOptions={userOptions}
            onCreateBusinessType={handleAddBusinessType}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

export default ClientsView
