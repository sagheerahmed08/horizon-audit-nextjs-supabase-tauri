"use client"

import Image from "next/image"
import { useEffect, useMemo, useState, type ReactNode } from "react"
import { Button } from "@/components/ui/button"
import { ClientSearch } from "@/components/client-search/ClientSearch"
import type { NavDefinition, NavItem } from "@/lib/navigation"

// Wrapper component to conditionally render ClientSearch only on client side
function ClientSearchWrapper() {
  const [mounted, setMounted] = useState(false)
  useEffect(() => {
    setMounted(true)
  }, [])
  if (!mounted) return null
  return <ClientSearch />
}

interface AppShellProps {
  navItems: NavDefinition[]
  activeNav: NavItem
  onSelectNavAction: (nav: NavItem) => void
  onLogoutAction: () => void | Promise<void>
  user: {
    username?: string
    full_name?: string | null
    role?: string | null
  }
  children: ReactNode
  headerTitle?: string
  headerSubtitle?: string
  headerBreadcrumb?: ReactNode
  headerActions?: ReactNode
}

const MenuIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

const CloseIcon = () => (
  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
  </svg>
)

const ChevronIcon = ({ open }: { open: boolean }) => (
  <svg
    className={`h-3 w-3 transition-transform ${open ? "rotate-180" : "rotate-0"}`}
    fill="none"
    stroke="currentColor"
    viewBox="0 0 24 24"
  >
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 9l6 6 6-6" />
  </svg>
)

export function AppShell({
  navItems,
  activeNav,
  onSelectNavAction,
  onLogoutAction,
  user,
  children,
  headerTitle,
  headerSubtitle,
  headerBreadcrumb,
  headerActions,
}: AppShellProps) {
  const [sidebarOpen, setSidebarOpen] = useState(true)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const flatNavIds = useMemo(() => {
    const ids: NavItem[] = []
    navItems.forEach((item) => {
      if (item.kind === "item") {
        ids.push(item.id as NavItem)
      } else if (item.kind === "group") {
        item.children?.forEach((child) => ids.push(child.id))
      }
    })
    return ids
  }, [navItems])

  const safeActiveNav = useMemo(() => {
    if (flatNavIds.includes(activeNav)) {
      return activeNav
    }
    return flatNavIds[0] ?? activeNav
  }, [activeNav, flatNavIds])

  const currentNavLabel = useMemo(() => {
    for (const item of navItems) {
      if (item.kind === "item" && item.id === safeActiveNav) {
        return item.label
      }
      if (item.kind === "group") {
        const child = item.children?.find((child) => child.id === safeActiveNav)
        if (child) return child.label
      }
    }
    return navItems[0]?.label ?? "Dashboard"
  }, [navItems, safeActiveNav])

  const initialGroupState = useMemo(() => {
    const map: Record<string, boolean> = {}
    navItems.forEach((item) => {
      if (item.kind === "group") {
        map[item.id as string] = item.children?.some((child) => child.id === safeActiveNav) ?? false
      }
    })
    return map
  }, [navItems, safeActiveNav])

  const [openGroups, setOpenGroups] = useState<Record<string, boolean>>(initialGroupState)

  useEffect(() => {
    setOpenGroups(initialGroupState)
  }, [initialGroupState])

  const displayHeaderTitle = headerTitle ?? currentNavLabel
  const displayHeaderSubtitle = headerSubtitle ?? "Manage your audit operations"

  const userInitial = (user.full_name || user.username || "U").charAt(0).toUpperCase()
  const userDisplayName = user.full_name || user.username || "User"
  const userRole = (user.role || "staff").toLowerCase()

  const handleNavSelection = (nav: NavItem) => {
    onSelectNavAction(nav)
    setMobileMenuOpen(false)
  }

  const MobileSidebar = () => (
    <div
      className={`fixed inset-0 z-40 transition-opacity ${
        mobileMenuOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
      onClick={() => setMobileMenuOpen(false)}
    >
      <div className="absolute inset-0 bg-black/50" />
      <aside className="absolute left-0 top-0 bottom-0 w-64 bg-sidebar border-r border-sidebar-border flex flex-col shadow-xl">
        <div className="p-6 flex items-center justify-between">
          <Image src="/Logo.png" alt="Kathir Associates" width={200} height={60} className="object-contain" />
          <button onClick={() => setMobileMenuOpen(false)} className="p-1 hover:bg-sidebar-accent rounded-lg" aria-label="Close menu">
            <CloseIcon />
          </button>
        </div>
        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navItems.map((item) => {
            if (item.kind === "item") {
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavSelection(item.id as NavItem)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left ${
                    safeActiveNav === item.id
                      ? "bg-sidebar-primary text-sidebar-primary-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  }`}
                >
                  <span className="flex items-center justify-center w-8 h-8 rounded-md bg-sidebar-accent text-sidebar-foreground/80">
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                </button>
              )
            }

            const isOpen = openGroups[item.id as string]

            return (
              <div key={item.id} className="space-y-2">
                <button
                  onClick={() =>
                    setOpenGroups((prev) => ({
                      ...prev,
                      [item.id as string]: !prev[item.id as string],
                    }))
                  }
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors text-left text-sidebar-foreground hover:bg-sidebar-accent`}
                >
                  <span className="flex items-center justify-center w-8 h-8 rounded-md bg-sidebar-accent text-sidebar-foreground/80">
                    {item.icon}
                  </span>
                  <span className="text-sm font-medium">{item.label}</span>
                  <ChevronIcon open={isOpen} />
                </button>
                {isOpen && (
                  <div className="pl-12 space-y-2">
                    {item.children?.map((child) => {
                      const active = safeActiveNav === child.id
                      return (
                        <button
                          key={child.id}
                          onClick={() => handleNavSelection(child.id)}
                          className={`w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm transition ${
                            active
                              ? "bg-sidebar-primary text-sidebar-primary-foreground"
                              : "text-sidebar-foreground hover:bg-sidebar-accent/80"
                          }`}
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-accent/80">
                            {child.icon}
                          </span>
                          <span className="text-sm font-medium">{child.label}</span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </aside>
    </div>
  )

  return (
    <div className="flex h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside
        className={`hidden sm:flex ${sidebarOpen ? "w-64" : "w-20"} bg-sidebar border-r border-sidebar-border shadow-sm transition-all duration-500 ease-in-out flex-col sticky top-0 h-screen z-40`}
      >
        <div className="p-6">
          <button
            onClick={() => setSidebarOpen((prev) => !prev)}
            className="flex items-center justify-center w-full focus:outline-none h-[60px] relative"
            aria-label={sidebarOpen ? "Collapse sidebar" : "Expand sidebar"}
          >
            <div
              className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ease-in-out ${
                sidebarOpen ? "opacity-100 scale-100" : "opacity-0 scale-90 pointer-events-none"
              }`}
            >
              <Image src="/Logo.png" alt="Kathir Associates" width={200} height={60} priority className="object-contain" />
            </div>
            <div
              className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ease-in-out ${
                !sidebarOpen ? "opacity-100 scale-100" : "opacity-0 scale-90 pointer-events-none"
              }`}
            >
              <Image src="/Icon.png" alt="Kathir Associates" width={200} height={60} priority className="object-contain" />
            </div>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-4 space-y-2">
          {navItems.map((item) => {
            if (item.kind === "item") {
              const isActive = safeActiveNav === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavSelection(item.id as NavItem)}
                  className={`w-full flex items-center rounded-lg transition-all ${
                    sidebarOpen ? "px-4 py-3 justify-start gap-3" : "px-0 py-1.5 justify-center"
                  } ${
                    isActive
                      ? sidebarOpen
                        ? "text-sidebar-foreground font-medium"
                        : "text-sidebar-foreground"
                      : "text-sidebar-foreground hover:bg-sidebar-accent"
                  }`}
                  title={!sidebarOpen ? item.label : ""}
                >
                  <span
                    className={`flex items-center justify-center rounded-md transition-all ${
                      sidebarOpen
                        ? isActive
                          ? "w-8 h-8 bg-sidebar-primary text-sidebar-primary-foreground"
                          : "w-8 h-8 bg-sidebar-accent text-sidebar-foreground/80"
                        : isActive
                        ? "w-11 h-11 bg-sidebar-primary text-sidebar-primary-foreground"
                        : "w-11 h-11 bg-sidebar-accent/90 text-sidebar-foreground"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-500 ease-in-out ${
                      sidebarOpen ? "max-w-[200px] opacity-100" : "max-w-0 opacity-0"
                    }`}
                  >
                    {item.label}
                  </span>
                </button>
              )
            }

            const isOpen = openGroups[item.id as string]
            const hasActiveChild = item.children?.some((child) => child.id === safeActiveNav)
            const showChildren = sidebarOpen ? isOpen : hasActiveChild || isOpen

            return (
              <div key={item.id} className="space-y-2">
                <button
                  onClick={() =>
                    setOpenGroups((prev) => ({
                      ...prev,
                      [item.id as string]: !prev[item.id as string],
                    }))
                  }
                  className={`w-full flex items-center rounded-lg transition-all ${
                    sidebarOpen ? "px-4 py-3 justify-start gap-3" : "px-0 py-1.5 justify-center"
                  } text-sidebar-foreground hover:bg-sidebar-accent`}
                  title={!sidebarOpen ? item.label : ""}
                >
                  <span
                    className={`flex items-center justify-center rounded-md transition-all ${
                      sidebarOpen
                        ? hasActiveChild
                          ? "w-8 h-8 bg-sidebar-primary text-sidebar-primary-foreground"
                          : "w-8 h-8 bg-sidebar-accent text-sidebar-foreground/80"
                        : hasActiveChild
                        ? "w-11 h-11 bg-sidebar-primary text-sidebar-primary-foreground"
                        : "w-11 h-11 bg-sidebar-accent/90 text-sidebar-foreground"
                    }`}
                  >
                    {item.icon}
                  </span>
                  <span
                    className={`text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-500 ease-in-out ${
                      sidebarOpen ? "max-w-[200px] opacity-100" : "max-w-0 opacity-0"
                    }`}
                  >
                    {item.label}
                  </span>
                  <div
                    className={`transition-all duration-500 ease-in-out overflow-hidden ${
                      sidebarOpen ? "max-w-[20px] opacity-100" : "max-w-0 opacity-0"
                    }`}
                  >
                    <ChevronIcon open={isOpen} />
                  </div>
                </button>
                {showChildren && (
                  <div className={`${sidebarOpen ? "pl-10" : "pl-0"} space-y-2`}>
                    {item.children?.map((child) => {
                      const active = safeActiveNav === child.id
                      return (
                        <button
                          key={child.id}
                          onClick={() => handleNavSelection(child.id)}
                          className={`w-full flex items-center rounded-lg transition ${
                            sidebarOpen
                              ? "px-3 py-2 justify-start gap-3"
                              : "px-0 py-1.5 justify-center"
                          } ${
                            active
                              ? "bg-sidebar-primary text-sidebar-primary-foreground"
                              : "text-sidebar-foreground hover:bg-sidebar-accent/80"
                          }`}
                          title={!sidebarOpen ? child.label : ""}
                        >
                          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-sidebar-accent/70">
                            {child.icon}
                          </span>
                          <span
                            className={`text-sm font-medium whitespace-nowrap overflow-hidden transition-all duration-500 ease-in-out ${
                              sidebarOpen ? "max-w-[200px] opacity-100" : "max-w-0 opacity-0"
                            }`}
                          >
                            {child.label}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>
      </aside>

      {/* Mobile Sidebar */}
      <MobileSidebar />

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-h-0 overflow-hidden">
        <header className="sticky top-0 z-30 bg-sidebar border-b border-sidebar-border shadow-sm px-4 sm:px-8 py-4 shrink-0">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-4 flex-1 min-w-0">
              <button
                onClick={() => setMobileMenuOpen(true)}
                className="sm:hidden p-2 hover:bg-muted rounded-lg transition"
                aria-label="Open menu"
              >
                <MenuIcon />
              </button>
              <div className="space-y-2 min-w-0">
                {headerBreadcrumb}
                <div className="space-y-1">
                  <h1 className="text-2xl font-bold text-foreground truncate">{displayHeaderTitle}</h1>
                  {displayHeaderSubtitle && (
                    <p className="text-sm text-muted-foreground truncate">{displayHeaderSubtitle}</p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3 flex-wrap justify-end">
              {headerActions}
              <ClientSearchWrapper />
              <div className="flex items-center gap-2 pl-3 border-l border-border">
                <div className="text-right hidden sm:block">
                  <p className="text-sm font-medium text-foreground">{userDisplayName}</p>
                  <p className="text-xs text-muted-foreground capitalize">{userRole}</p>
                </div>
                <div className="w-8 h-8 rounded-full bg-primary/20 flex items-center justify-center shrink-0">
                  <span className="text-xs font-semibold text-primary">{userInitial}</span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogoutAction}
                  className="text-muted-foreground hover:text-foreground"
                >
                  Logout
                </Button>
              </div>
            </div>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto overflow-x-hidden bg-background">
          <div className="p-4 sm:p-8 max-w-[1400px] mx-auto w-full min-h-full">{children}</div>
        </div>
      </main>
    </div>
  )
}
