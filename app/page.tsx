"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useTheme } from "next-themes"
import DashboardView from "@/components/dashboard-view"
import TasksView from "@/components/tasks-view"
import MeetingsView from "./dashboard/meetings/MeetingsView"
import GSTTaskView from "./dashboard/gst-task/GSTTaskView"
import QuotationsView from "@/components/quotations/QuotationsView"
import InvoicesView from "@/components/invoices/InvoicesView"
import SOPView from "@/components/sop-view"
import ClientsView from "@/components/clients-view"
import { IncomeTaxView } from "@/components/income-tax/IncomeTaxView"
import UsersView from "@/components/users/UsersView"
import SettingsView from "@/components/settings-view"
import { useAuth } from "@/lib/auth-context"
import { getStoredThemeForUser } from "@/lib/theme-preferences"
import { AppShell } from "@/components/app-shell"
import { buildNavDefinitions, createTabPermissionMap, getAllowedNavItems, isNavItem, type NavItem, type TabPermissionMap } from "@/lib/navigation"
import { supabase } from "@/lib/supabase"
import { useAutoLogout } from "@/hooks/useAutoLogout"

export default function Home() {
  const { user, loading, signOut } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const { theme, setTheme } = useTheme()
  const [activeNav, setActiveNav] = useState<NavItem>("dashboard")
  const [tabOverrides, setTabOverrides] = useState<TabPermissionMap | null>(null)

  // Always redirect to login page on app start if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      router.replace("/login")
    }
  }, [user, loading, router])

  useEffect(() => {
    if (loading) return
    if (!user?.username) {
      if (theme !== "system") {
        setTheme("system")
      }
      return
    }
    const storedTheme = getStoredThemeForUser(user.username)
    if (storedTheme && storedTheme !== theme) {
      setTheme(storedTheme)
    } else if (!storedTheme && theme !== "system") {
      setTheme("system")
    }
  }, [loading, user?.username, setTheme, theme])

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
    const navFromQuery = searchParams.get("nav")
    if (isNavItem(navFromQuery) && allowedNavIds.includes(navFromQuery)) {
      setActiveNav(navFromQuery)
    }
  }, [searchParams, allowedNavIds])

  useEffect(() => {
    if (flatNavItems.length === 0) {
      return
    }
    if (!flatNavItems.some((item) => item.id === activeNav)) {
      setActiveNav(flatNavItems[0]?.id ?? "dashboard")
    }
  }, [flatNavItems, activeNav])

  const handleLogout = async () => {
    await signOut()
    router.push("/login")
  }

  // Enable auto-logout when user is logged in
  useAutoLogout(!!user)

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

  const safeActiveNav: NavItem = flatNavItems.find((item) => item.id === activeNav)?.id ?? flatNavItems[0]?.id ?? "dashboard"

  const renderView = () => {
    switch (safeActiveNav) {
      case "dashboard":
        return <DashboardView />
      case "tasks":
        return <TasksView />
      case "meetings":
        return <MeetingsView />
      case "gst-task":
        return <GSTTaskView />
      case "quotations":
        return <QuotationsView />
      case "invoices":
        return <InvoicesView />
      case "sop":
        return <SOPView />
      case "clients":
        return <ClientsView />
      case "income-tax":
        return <IncomeTaxView />
      case "users":
        return <UsersView />
      case "settings":
        return <SettingsView />
      default:
        return <DashboardView />
    }
  }

  const currentLabel = flatNavItems.find((item) => item.id === safeActiveNav)?.label ?? "Dashboard"

  // Get relevant subtitle for each page
  const getHeaderSubtitle = (nav: NavItem): string => {
    switch (nav) {
      case "dashboard":
        return "Overview of your audit operations and key metrics"
      case "tasks":
        return "Manage and track all your audit tasks"
      case "meetings":
        return "Schedule and manage client meetings"
      case "gst-task":
        return "Track GST filing tasks and completion status"
      case "quotations":
        return "Create and manage quotations for clients"
      case "invoices":
        return "Generate and manage client invoices"
      case "sop":
        return "Standard Operating Procedures and documentation"
      case "clients":
        return "Manage your client database and information"
      case "income-tax":
        return "Manage income tax clients and filing records"
      case "users":
        return "Manage team members and their access"
      case "settings":
        return "Configure system settings and preferences"
      default:
        return "Manage your audit operations"
    }
  }

  return (
    <AppShell
      navItems={navItems}
      activeNav={safeActiveNav}
      onSelectNavAction={(nav) => {
        setActiveNav(nav)
        router.replace(`/?nav=${nav}`, { scroll: false })
      }}
      onLogoutAction={handleLogout}
      user={user}
      headerTitle={currentLabel}
      headerSubtitle={getHeaderSubtitle(safeActiveNav)}
    >
      {renderView()}
    </AppShell>
  )
}
