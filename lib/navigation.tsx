import type { ReactNode } from "react"
import type { UserRole } from "@/lib/auth-context"

export type NavItem =
  | "dashboard"
  | "tasks"
  | "meetings"
  | "gst-task"
  | "quotations"
  | "invoices"
  | "sop"
  | "clients"
  | "income-tax"
  | "users"
  | "settings"

const DashboardIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M4 6h16M4 12h16M4 18h16" />
  </svg>
)

const TasksIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M9 11l3 3L22 4M21 12.8V19a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h11.2"
    />
  </svg>
)

const MeetingsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5A2 2 0 003 7v12a2 2 0 002 2z" />
  </svg>
)

const BillingIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M4 7a2 2 0 012-2h12a2 2 0 012 2v10a2 2 0 01-2 2H6l-2 2V7z"
    />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 8v8m3-5H9" />
  </svg>
)

const TaskMeetingIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
    />
  </svg>
)

const WorkInQueueIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
    />
  </svg>
)

const QuotationsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M7 8h10M7 12h6m-6 4h4M4 5a2 2 0 012-2h9.172a2 2 0 011.414.586l2.828 2.828A2 2 0 0120 7.828V19a2 2 0 01-2 2H6a2 2 0 01-2-2z"
    />
  </svg>
)

const InvoicesIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M9 14h6m-6-4h6m5-4v12a2 2 0 01-2 2H6l-3 3V5a2 2 0 012-2h12a2 2 0 012 2z"
    />
  </svg>
)

const SopIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M4 5a2 2 0 012-2h8l6 6v10a2 2 0 01-2 2H6a2 2 0 01-2-2z"
    />
  </svg>
)

const ClientsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M16 11c1.657 0 3-1.79 3-4s-1.343-4-3-4-3 1.79-3 4 1.343 4 3 4zm-8 0c1.657 0 3-1.79 3-4S9.657 3 8 3 5 4.79 5 7s1.343 4 3 4zm0 2c-3.333 0-6 2-6 4v2h12v-2c0-2-2.667-4-6-4zm8 0c-.29 0-.569.02-.836.058 1.005.722 1.836 1.7 1.836 2.942V20h6v-2c0-2-2.667-4-6-4z"
    />
  </svg>
)

const UsersIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2M8.5 11a3.5 3.5 0 110-7 3.5 3.5 0 010 7zM23 21v-2a4 4 0 00-3-3.87M16.5 4.13a3.5 3.5 0 010 6.74"
    />
  </svg>
)

const IncomeTaxIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
    />
  </svg>
)

const SettingsIcon = () => (
  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.6} d="M12 15a3 3 0 100-6 3 3 0 000 6z" />
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      strokeWidth={1.6}
      d="M19.4 15a1.65 1.65 0 01.33 1.82l-.05.09a2 2 0 01-1.73 1L16 18a2 2 0 00-1.82 1.18l-.18.4a2 2 0 01-3.6 0l-.18-.4A2 2 0 008 18l-1.95-.09a2 2 0 01-1.73-1l-.05-.09A1.65 1.65 0 014.6 15l1.7-1.3a2 2 0 000-3.4L4.6 9a1.65 1.65 0 01-.33-1.82l.05-.09a2 2 0 011.73-1L8 6a2 2 0 001.82-1.18l.18-.4a2 2 0 013.6 0l.18.4A2 2 0 0016 6l1.95.09a2 2 0 011.73 1l.05.09a1.65 1.65 0 01-.33 1.82L17.7 10.3a2 2 0 000 3.4l1.7 1.3z"
    />
  </svg>
)

export const NAV_CONFIG: Record<NavItem, { label: string; icon: ReactNode }> = {
  dashboard: { label: "Dashboard", icon: <DashboardIcon /> },
  tasks: { label: "Tasks", icon: <TasksIcon /> },
  meetings: { label: "Meetings", icon: <MeetingsIcon /> },
  "gst-task": { label: "GST Task", icon: <BillingIcon /> },
  quotations: { label: "Quotations", icon: <QuotationsIcon /> },
  invoices: { label: "Invoicing", icon: <InvoicesIcon /> },
  sop: { label: "SOP", icon: <SopIcon /> },
  clients: { label: "Clients", icon: <ClientsIcon /> },
  "income-tax": { label: "Income Tax", icon: <IncomeTaxIcon /> },
  users: { label: "Users", icon: <UsersIcon /> },
  settings: { label: "Settings", icon: <SettingsIcon /> },
}

export interface NavDefinition {
  kind: "item" | "group"
  id: NavItem | string
  label: string
  icon: ReactNode
  children?: Array<{
    id: NavItem
    label: string
    icon: ReactNode
  }>
}

export const ALL_NAV_ITEMS: NavItem[] = [
  "dashboard",
  "tasks",
  "gst-task",
  "income-tax",
  "meetings",
  "quotations",
  "invoices",
  "sop",
  "clients",
  "users",
  "settings",
]

export type TabPermissionMap = Partial<Record<NavItem, boolean>>

export const ROLE_DEFAULT_TABS: Record<UserRole, NavItem[]> = {
  founder: [...ALL_NAV_ITEMS],
  cashier: ["dashboard", "tasks", "meetings", "quotations", "invoices", "sop", "clients", "income-tax", "settings"],
  staff: ["dashboard", "tasks", "meetings", "clients", "income-tax", "sop", "settings"],
  intern: ["dashboard", "tasks", "meetings", "gst-task", "clients", "income-tax", "sop", "settings"],
}

export function getAllowedNavItems(role?: UserRole | null, overrides?: TabPermissionMap | null): NavItem[] {
  const base =
    (role ? ROLE_DEFAULT_TABS[role] : ROLE_DEFAULT_TABS.intern) ?? ROLE_DEFAULT_TABS.intern

  if (!overrides || Object.keys(overrides).length === 0) {
    return base
  }

  return ALL_NAV_ITEMS.filter((tab) => {
    if (typeof overrides[tab] === "boolean") {
      return Boolean(overrides[tab])
    }
    return base.includes(tab)
  })
}

export function createTabPermissionMap(
  rows: Array<{ tab_key?: string | null; enabled?: boolean | null }> | null,
): TabPermissionMap {
  if (!rows) return {}
  return rows.reduce<TabPermissionMap>((acc, row) => {
    if (row.tab_key && (ALL_NAV_ITEMS as string[]).includes(row.tab_key)) {
      acc[row.tab_key as NavItem] = Boolean(row.enabled)
    }
    return acc
  }, {})
}

export function buildNavDefinitions(ids: NavItem[]): NavDefinition[] {
  const definitions: NavDefinition[] = []
  let billingIndex = -1
  let workInQueueIndex = -1

  ids.forEach((id) => {
    if (id === "quotations" || id === "invoices") {
      if (billingIndex === -1) {
        billingIndex = definitions.length
        definitions.push({
          kind: "group",
          id: "billing",
          label: "Billing & Invoicing",
          icon: <BillingIcon />,
          children: [],
        })
      }
      const group = definitions[billingIndex]
      if (group?.kind === "group") {
        group.children?.push({
          id,
          label: NAV_CONFIG[id].label,
          icon: NAV_CONFIG[id].icon,
        })
      }
    } else if (id === "tasks" || id === "gst-task") {
      if (workInQueueIndex === -1) {
        workInQueueIndex = definitions.length
        definitions.push({
          kind: "group",
          id: "work-in-queue",
          label: "Work in Queue",
          icon: <WorkInQueueIcon />,
          children: [],
        })
      }
      const group = definitions[workInQueueIndex]
      if (group?.kind === "group") {
        group.children?.push({
          id,
          label: NAV_CONFIG[id].label,
          icon: NAV_CONFIG[id].icon,
        })
      }
    } else {
      definitions.push({
        kind: "item",
        id,
        label: NAV_CONFIG[id].label,
        icon: NAV_CONFIG[id].icon,
      })
    }
  })

  return definitions
}

export function isNavItem(value: string | null | undefined): value is NavItem {
  if (!value) return false
  return (ALL_NAV_ITEMS as readonly string[]).includes(value)
}
