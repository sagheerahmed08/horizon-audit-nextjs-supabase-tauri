"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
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
import { buildNavDefinitions, createTabPermissionMap, getAllowedNavItems, type NavItem, type TabPermissionMap } from "@/lib/navigation"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"
import { Mail, Phone, MapPin, FileText, User } from "lucide-react"
import type { InvoiceRecord } from "@/lib/invoices/types"
import { formatCurrency, formatDisplayDate, STATUS_LABELS, getStatusBadgeClasses } from "@/lib/invoices/utils"
import { cn } from "@/lib/utils"
import { generatePrintHTML, openPrintDialog } from "@/lib/invoices/print-utils"
import { InvoiceViewDialog } from "@/components/invoices/InvoiceViewDialog"
import { useInvoices } from "@/components/invoices/hooks/useInvoices"

type ClientDetailRecord = {
  id: string
  name: string
  email: string
  phone: string
  altPhone: string
  address: string
  gstNumber: string
  panNumber: string
}

export default function ClientTransactionsPage() {
  const searchParams = useSearchParams()
  const router = useRouter()
  const { user, loading, signOut } = useAuth()
  const { toast } = useToast()

  const clientId = searchParams.get("id")

  const [activeNav, setActiveNav] = useState<NavItem>("clients")
  const [tabOverrides, setTabOverrides] = useState<TabPermissionMap | null>(null)
  const allowedNavIds = useMemo(() => getAllowedNavItems(user?.role, tabOverrides ?? undefined), [user?.role, tabOverrides])
  const navItems = useMemo(() => buildNavDefinitions(allowedNavIds), [allowedNavIds])

  useEffect(() => {
    if (loading) return
    if (!user) {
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

  const canViewAll = user?.role === "founder" || user?.role === "cashier"
  const currentUsername = user?.username ?? ""

  const [client, setClient] = useState<ClientDetailRecord | null>(null)
  const [loadingClient, setLoadingClient] = useState(true)
  const [viewingInvoice, setViewingInvoice] = useState<InvoiceRecord | null>(null)
  const [showInvoiceDialog, setShowInvoiceDialog] = useState(false)

  const { invoices, clients, users, orgSettings, loading: invoicesLoading } = useInvoices()

  // Filter invoices for this client
  const clientInvoices = useMemo(() => {
    if (!clientId) return []
    const clientIdNum = Number(clientId)
    // Filter by clientId (numeric) - invoices have clientId field from useInvoices
    const filtered = invoices.filter((inv) => {
      const invClientId = inv.clientId
      // Match by numeric client_id if available
      if (invClientId != null && invClientId !== null) {
        return Number(invClientId) === clientIdNum
      }
      // Fallback: match by client name if clientId is not set
      if (client && inv.client) {
        return inv.client.toLowerCase().trim() === client.name.toLowerCase().trim()
      }
      return false
    })
    
    
    return filtered
  }, [invoices, clientId, client])

  // Calculate business metrics
  const businessMetrics = useMemo(() => {
    const totalInvoices = clientInvoices.length
    const paidInvoices = clientInvoices.filter((inv) => inv.status === "paid").length
    const totalRevenue = clientInvoices.filter((inv) => inv.status === "paid").reduce((sum, inv) => sum + inv.amount, 0)
    const outstanding = clientInvoices
      .filter((inv) => inv.status === "sent")
      .reduce((sum, inv) => sum + inv.amount, 0)

    return {
      totalInvoices,
      paidInvoices,
      totalRevenue,
      outstanding,
    }
  }, [clientInvoices])

  const fetchClient = useCallback(async () => {
    if (!clientId || !user) return

    setLoadingClient(true)
    const { data, error } = await supabase
      .from("clients")
      .select("id, name, email, phone, alt_phone, address, gst_number, pan_number, managed_by")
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
    }

    if (!canViewAll && data.managed_by !== currentUsername) {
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

  const usernameLookup = useMemo(() => {
    const map = new Map<string, string>()
    users.forEach((u) => {
      map.set(u.username, u.full_name?.trim() ? u.full_name : u.username)
    })
    map.set("unknown", "Unknown")
    return map
  }, [users])

  const handleViewInvoice = (invoice: InvoiceRecord) => {
    setViewingInvoice(invoice)
    setShowInvoiceDialog(true)
  }


  const headerBreadcrumb = (
    <Breadcrumb>
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="/?nav=clients">Clients</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbLink href={`/clients?id=${clientId}`}>{client?.name || "Client"}</BreadcrumbLink>
        </BreadcrumbItem>
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <span className="text-muted-foreground">Transactions</span>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-muted-foreground">Loading...</div>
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
      headerTitle="Client Transactions"
      headerSubtitle={client ? `Transaction history and invoice details for ${client.name}` : "View client transactions and invoices"}
      headerBreadcrumb={headerBreadcrumb}
      headerActions={null}
    >
      {loadingClient ? (
        <div className="space-y-4">
          <Skeleton className="h-32 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      ) : client ? (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <Button variant="outline" size="sm" onClick={() => router.push(`/clients?id=${clientId}`)}>
              Back
            </Button>
          </div>
          
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Side - Two Panels */}
          <div className="lg:col-span-1 space-y-6">
            {/* Contact Information */}
            <Card className="p-6 bg-card border border-border">
              <h3 className="text-lg font-semibold text-foreground mb-4">Contact Information</h3>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <User className="h-5 w-5 text-muted-foreground mt-0.5" />
                  <div>
                    <p className="text-sm text-muted-foreground">Name</p>
                    <p className="text-foreground">{client.name}</p>
                  </div>
                </div>
                {client.email && (
                  <div className="flex items-start gap-3">
                    <Mail className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Email</p>
                      <p className="text-foreground">{client.email}</p>
                    </div>
                  </div>
                )}
                {client.phone && (
                  <div className="flex items-start gap-3">
                    <Phone className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Phone</p>
                      <p className="text-foreground">{client.phone}</p>
                    </div>
                  </div>
                )}
                {client.address && (
                  <div className="flex items-start gap-3">
                    <MapPin className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Address</p>
                      <p className="text-foreground">{client.address}</p>
                    </div>
                  </div>
                )}
                {client.gstNumber && (
                  <div className="flex items-start gap-3">
                    <FileText className="h-5 w-5 text-muted-foreground mt-0.5" />
                    <div>
                      <p className="text-sm text-muted-foreground">Tax ID</p>
                      <p className="text-foreground">{client.gstNumber}</p>
                    </div>
                  </div>
                )}
              </div>
            </Card>

            {/* Business Metrics */}
            <Card className="p-6 bg-card border border-border">
              <h3 className="text-lg font-semibold text-foreground mb-4">Business Metrics</h3>
              <div className="space-y-4">
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Invoices</p>
                  <p className="text-2xl font-bold text-foreground">{businessMetrics.totalInvoices}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Paid Invoices</p>
                  <p className="text-2xl font-bold text-foreground">{businessMetrics.paidInvoices}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Total Revenue</p>
                  <p className="text-2xl font-bold text-foreground">{formatCurrency(businessMetrics.totalRevenue)}</p>
                </div>
                <div>
                  <p className="text-sm text-muted-foreground mb-1">Outstanding</p>
                  <p className="text-2xl font-bold text-orange-500">{formatCurrency(businessMetrics.outstanding)}</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Right Side - Invoice History */}
          <div className="lg:col-span-2">
            <Card className="p-6 bg-card border border-border">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-lg font-semibold text-foreground">Invoice History</h3>
                <Button
                  onClick={() => router.push(`/?nav=invoices&client=${clientId}`)}
                  size="sm"
                >
                  + New Invoice
                </Button>
              </div>

              {invoicesLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                  <Skeleton className="h-12 w-full" />
                </div>
              ) : clientInvoices.length === 0 ? (
                <div className="text-center py-12">
                  <p className="text-muted-foreground">No invoices found for this client.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Invoice #</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Date</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Amount</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Status</th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-muted-foreground">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {clientInvoices.map((invoice) => (
                        <tr key={invoice.id} className="border-b border-border hover:bg-muted/50">
                          <td className="py-3 px-4 text-foreground">{invoice.number}</td>
                          <td className="py-3 px-4 text-foreground">{formatDisplayDate(invoice.createdDate || "")}</td>
                          <td className="py-3 px-4 text-foreground">{formatCurrency(invoice.amount)}</td>
                          <td className="py-3 px-4">
                            <span className={cn("px-2 py-1 rounded text-xs font-medium", getStatusBadgeClasses(invoice.status))}>
                              {STATUS_LABELS[invoice.status]}
                            </span>
                          </td>
                          <td className="py-3 px-4">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleViewInvoice(invoice)}
                              className="text-primary hover:text-primary/80"
                            >
                              View
                            </Button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </Card>
          </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Client data unavailable.</p>
        </div>
      )}

      {/* Invoice View Dialog */}
      {viewingInvoice && (
        <InvoiceViewDialog
          open={showInvoiceDialog}
          invoice={viewingInvoice}
          onClose={() => setShowInvoiceDialog(false)}
          onEdit={() => {
            router.push(`/?nav=invoices&edit=${viewingInvoice.id}`)
          }}
          orgSettings={orgSettings}
          clients={clients}
          usernameLookup={usernameLookup}
        />
      )}
    </AppShell>
  )
}









