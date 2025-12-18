"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { AppShell } from "@/components/app-shell"
import { ClientForm, type ClientFormValues } from "@/components/client-form"
import { ClientDetails, type ClientDetailRecord } from "@/components/client-detail"
import { buildNavDefinitions, createTabPermissionMap, getAllowedNavItems, type NavItem, type TabPermissionMap } from "@/lib/navigation"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"

const DEFAULT_BUSINESS_TYPES = ["Retail and wholesale", "Liquor store", "Petrol bunk", "Contractor", "Hotel and room"]

export default function ClientDetailsPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const { toast } = useToast()

  const clientId = searchParams.get("id")

  const [activeNav, setActiveNav] = useState<NavItem>("clients")
  const [tabOverrides, setTabOverrides] = useState<TabPermissionMap | null>(null)
  const allowedNavIds = useMemo(() => getAllowedNavItems(user?.role, tabOverrides ?? undefined), [user?.role, tabOverrides])
  const navItems = useMemo(() => buildNavDefinitions(allowedNavIds), [allowedNavIds])
  const flatNavItems = useMemo(
    () =>
      navItems.flatMap((item) =>
        item.kind === "item"
          ? [{ id: item.id as NavItem, label: item.label }]
          : item.children?.map((child) => ({ id: child.id, label: child.label })) ?? []
      ),
    [navItems],
  )

  useEffect(() => {
    if (!allowedNavIds.includes(activeNav)) {
      setActiveNav(allowedNavIds[0] ?? "dashboard")
    }
  }, [allowedNavIds, activeNav])

  useEffect(() => {
    if (allowedNavIds.includes("clients")) {
      setActiveNav("clients")
    }
  }, [allowedNavIds])

  useEffect(() => {
    if (!loading && !user) {
      router.push("/login")
    }
  }, [user, loading, router])

  useEffect(() => {
    if (!user?.id) {
      setTabOverrides(null)
      return
    }

    let isMounted = true

    const loadPermissions = async () => {
      const { data, error } = await supabase
        .from("user_tab_permissions")
        .select("tab_key, enabled")
        .eq("user_id", user.id)

      if (!isMounted) return
      if (error || !data) {
        setTabOverrides(null)
        return
      }
      setTabOverrides(createTabPermissionMap(data))
    }

    loadPermissions()

    const channel = supabase
      .channel(`user-tab-permissions-${user.id}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "user_tab_permissions", filter: `user_id=eq.${user.id}` },
        loadPermissions,
      )
      .subscribe()

    return () => {
      isMounted = false
      supabase.removeChannel(channel)
    }
  }, [user?.id])

  const handleLogout = async () => {
    await signOut()
    router.push("/login")
  }

  const canEditClient = user?.role === "founder"
  const canViewAll = user?.role === "founder" || user?.role === "cashier"
  const currentUsername = user?.username ?? ""

  const [client, setClient] = useState<ClientDetailRecord | null>(null)
  const [loadingClient, setLoadingClient] = useState(true)
  const [editOpen, setEditOpen] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [showMailPassword, setShowMailPassword] = useState(false)
  const [showUserPassword, setShowUserPassword] = useState(false)
  const [userOptions, setUserOptions] = useState<Array<{ username: string; fullName: string | null }>>([])
  const [businessTypeOptions, setBusinessTypeOptions] = useState<string[]>(DEFAULT_BUSINESS_TYPES)
  const [settingsId, setSettingsId] = useState<number | null>(null)

  const fetchClient = useCallback(async () => {
    if (!clientId || !user) return

    setLoadingClient(true)
    const { data, error } = await supabase
      .from("clients")
      .select(
        `id, name, email, phone, alt_phone, address, gst_number, pan_number, aadhar_number, filing_type, business_type, bank_name, mail_id, mail_password, user_id, user_password, managed_by, status, join_date`
      )
      .eq("id", Number(clientId))
      .maybeSingle()

    if (error) {
      console.error("Error loading client", error.message)
      toast({ title: "Unable to fetch client", description: "Please try again later.", variant: "destructive" })
      setLoadingClient(false)
      return
    }

    if (!data) {
      toast({ title: "Client not found", description: "Returning to clients list." })
      router.push("/?nav=clients")
      return
    }

    const mapped: ClientDetailRecord = {
      id: String(data.id),
      name: data.name ?? "",
      email: data.email ?? "",
      phone: data.phone ?? "",
      altPhone: data.alt_phone ?? "",
      address: data.address ?? "",
      gstNumber: data.gst_number ?? "",
      panNumber: data.pan_number ?? "",
      aadharNumber: data.aadhar_number ?? "",
      filingType: data.filing_type ?? "",
      businessType: data.business_type ?? "",
      bankName: data.bank_name ?? "",
      mailId: data.mail_id ?? "",
      mailPassword: data.mail_password ?? "",
      userId: data.user_id ?? "",
      userPassword: data.user_password ?? "",
      managedBy: data.managed_by ?? "",
      status: data.status ?? "active",
      joinDate: data.join_date ?? "",
    }

    if (!canViewAll && mapped.managedBy !== currentUsername) {
      toast({ title: "Access restricted", description: "You do not have permission to view this client." })
      router.push("/?nav=clients")
      return
    }

    setClient(mapped)
    setLoadingClient(false)
  }, [clientId, user, canViewAll, currentUsername, toast, router])

  useEffect(() => {
    fetchClient()
  }, [fetchClient])

  useEffect(() => {
    const fetchUsers = async () => {
      if (!canEditClient) {
        setUserOptions([])
        return
      }
      const { data, error } = await supabase.from("users").select("username, full_name").order("username", { ascending: true })
      if (error) {
        console.error("Error loading users", error.message)
        setUserOptions([])
        return
      }
      setUserOptions((data ?? []).map((item) => ({ username: item.username, fullName: item.full_name })))
    }
    fetchUsers()
  }, [canEditClient])

  useEffect(() => {
    const fetchBusinessTypes = async () => {
      const { data, error } = await supabase
        .from("settings")
        .select("id, business_types")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle()

      if (error) {
        console.error("Error loading business types", error.message)
        setBusinessTypeOptions(DEFAULT_BUSINESS_TYPES)
        setSettingsId(null)
        return
      }

      if (data?.business_types && Array.isArray(data.business_types) && data.business_types.length > 0) {
        const cleaned = Array.from(new Set((data.business_types as string[]).map((item) => item.trim()).filter(Boolean)))
        setBusinessTypeOptions(cleaned)
        setSettingsId(data.id ?? null)
      } else {
        setBusinessTypeOptions(DEFAULT_BUSINESS_TYPES)
        setSettingsId(data?.id ?? null)
      }
    }

    fetchBusinessTypes()
  }, [])

  useEffect(() => {
    if (client?.businessType) {
      setBusinessTypeOptions((prev) => (prev.includes(client.businessType) ? prev : [...prev, client.businessType]))
    }
  }, [client?.businessType])

  const handleAddBusinessType = async (label: string) => {
    if (!canEditClient) {
      return { success: false, message: "Only founders can manage business types." }
    }
    const trimmed = label.trim()
    if (!trimmed) {
      return { success: false, message: "Enter a business type." }
    }
    if (businessTypeOptions.some((option) => option.toLowerCase() === trimmed.toLowerCase())) {
      return { success: false, message: "Business type already exists." }
    }

    const updated = [...businessTypeOptions, trimmed]
    let error
    if (settingsId) {
      const { error: updateError } = await supabase.from("settings").update({ business_types: updated }).eq("id", settingsId)
      error = updateError
    } else {
      const { data, error: insertError } = await supabase
        .from("settings")
        .insert({ business_types: updated, user_id: user?.id ?? null })
        .select("id")
        .single()
      error = insertError
      if (!error) {
        setSettingsId(data?.id ?? null)
      }
    }

    if (error) {
      console.error("Error adding business type", error.message)
      return { success: false, message: error.message || "Failed to add business type." }
    }

    setBusinessTypeOptions(updated)
    toast({ title: "Business type added", description: `${trimmed} is now available.` })
    return { success: true }
  }

  const handleDelete = async () => {
    if (!client) return
    if (!canEditClient) {
      toast({ title: "Access restricted", description: "Only founders can delete clients.", variant: "destructive" })
      return
    }
    if (!confirm(`Delete ${client.name}? This action cannot be undone.`)) return
    const { error } = await supabase.from("clients").delete().eq("id", Number(client.id))
    if (error) {
      toast({ title: "Deletion failed", description: "Unable to remove client.", variant: "destructive" })
    } else {
      toast({ title: "Client removed", description: `${client.name} has been deleted.` })
      router.push("/?nav=clients")
    }
  }

  const handleUpdate = async (values: ClientFormValues) => {
    if (!client || !canEditClient) {
      toast({ title: "Access restricted", description: "Only founders can update clients.", variant: "destructive" })
      return
    }
    setSubmitting(true)
    const { error } = await supabase
      .from("clients")
      .update({
        name: values.name.trim(),
        email: values.email.trim(),
        phone: values.phone.trim(),
        alt_phone: values.altPhone.trim(),
        address: values.address.trim(),
        gst_number: values.gstNumber.trim(),
        pan_number: values.panNumber.trim(),
        aadhar_number: values.aadharNumber.trim(),
        filing_type: values.filingType,
        business_type: values.businessType.trim(),
        bank_name: values.bankName.trim(),
        mail_id: (values.mailId ?? "").trim(),
        mail_password: values.mailPassword,
        user_id: (values.userId ?? "").trim(),
        user_password: values.userPassword,
        managed_by: values.reportBy.trim(),
        status: values.status,
      })
      .eq("id", Number(client.id))

    if (error) {
      console.error("Error updating client", error.message)
      toast({ title: "Update failed", description: "Could not update client.", variant: "destructive" })
    } else {
      toast({ title: "Client updated", description: `${values.name} saved successfully.` })
      setEditOpen(false)
      fetchClient()
    }
    setSubmitting(false)
  }

  const initialFormValues: ClientFormValues | undefined = useMemo(() => {
    if (!client) return undefined
    return {
      name: client.name,
      email: client.email,
      phone: client.phone,
      altPhone: client.altPhone,
      address: client.address,
      gstNumber: client.gstNumber,
      panNumber: client.panNumber,
      aadharNumber: client.aadharNumber || "",
      filingType: client.filingType as ClientFormValues["filingType"],
      businessType: client.businessType || businessTypeOptions[0] || "",
      bankName: client.bankName,
      mailId: client.mailId,
      mailPassword: client.mailPassword,
      userId: client.userId,
      userPassword: client.userPassword,
      reportBy: client.managedBy,
      status: client.status,
    }
  }, [client, businessTypeOptions])

  const formatManagedBy = useCallback(
    (username: string) => {
      if (!username) return "—"
      const record = userOptions.find((user) => user.username === username)
      return record ? record.fullName?.trim() || record.username : username
    },
    [userOptions],
  )

  const headerBreadcrumb = (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/?nav=clients">Clients</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <span className="text-muted-foreground">{client?.name || "Details"}</span>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading client...</div>
      </div>
    )
  }

  if (!user) {
    return null
  }

  return (
    <AppShell
      navItems={navItems}
      activeNav={activeNav}
      onSelectNavAction={(nav) => {
        setActiveNav(nav)
        router.push(`/?nav=${nav}`)
      }}
      onLogoutAction={handleLogout}
      user={user}
      headerTitle="Client overview"
      headerSubtitle={client ? `Managing ${client.name}` : "Client details"}
      headerBreadcrumb={headerBreadcrumb}
      headerActions={null}
    >
      {loadingClient ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-56 w-full" />
          <Skeleton className="h-56 w-full" />
        </div>
      ) : client ? (
        <div className="space-y-6">
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
            <Button variant="outline" size="sm" onClick={() => router.push("/?nav=clients")}>Back</Button>
            
            {canEditClient ? (
              <div className="flex items-center gap-2">
                <Button variant="outline" size="sm" onClick={() => router.push(`/clients?id=${clientId}&view=transactions`)}>Show Transactions</Button>
                <Button variant="outline" size="sm" onClick={() => setEditOpen(true)}>
                  Edit
                </Button>
                <Button variant="destructive" size="sm" onClick={handleDelete}>
                  Delete
                </Button>
              </div>
            ) : null}
          </div>

          <ClientDetails
            client={client}
            formatManagedBy={formatManagedBy}
            showMailPassword={showMailPassword}
            onToggleMailPassword={() => setShowMailPassword((prev) => !prev)}
            showUserPassword={showUserPassword}
            onToggleUserPassword={() => setShowUserPassword((prev) => !prev)}
          />
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Client data unavailable.</p>
        </div>
      )}

      <Dialog open={editOpen} onOpenChange={setEditOpen}>
        <DialogContent className="max-w-4xl bg-card border border-border">
          <DialogHeader>
            <DialogTitle>Edit client</DialogTitle>
          </DialogHeader>
          {initialFormValues && (
            <ClientForm
              mode="edit"
              initialValues={initialFormValues}
              submitting={submitting}
              businessTypeOptions={businessTypeOptions}
              onCancelAction={() => setEditOpen(false)}
              onSubmitAction={handleUpdate}
              canEditReportBy={canEditClient}
              currentUserName={currentUsername}
              canEditStatus={canEditClient}
              userOptions={userOptions}
              onCreateBusinessType={canEditClient ? handleAddBusinessType : undefined}
            />
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  )
}









