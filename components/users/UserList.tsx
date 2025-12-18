"use client"

import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skeleton } from "@/components/ui/skeleton"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"
import { ShieldCheck, Circle } from "lucide-react"
import { TableActions } from "@/components/ui/table-actions"
import { cn } from "@/lib/utils"
import type { ManagedUser } from "@/hooks/useUsers"
import { UserStatusToggle } from "./UserStatusToggle"

const roleBadgeClasses: Record<string, string> = {
  founder: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  staff: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  cashier: "bg-orange-500/20 text-orange-400 border-orange-500/30",
  intern: "bg-purple-500/20 text-purple-400 border-purple-500/30",
}

interface UserListProps {
  users: ManagedUser[]
  loading: boolean
  onView: (user: ManagedUser) => void
  onEdit: (user: ManagedUser) => void
  onDeleteRequest: (user: ManagedUser) => void
  onToggleStatus: (user: ManagedUser, value: boolean) => Promise<void>
  currentUserId: number
  onManageAccess?: (user: ManagedUser) => void
}

function formatDate(iso: string) {
  if (!iso) return "—"
  const date = new Date(iso)
  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

function formatLastSeen(lastSeen: string | null): string {
  if (!lastSeen) return "Never"
  
  const now = new Date()
  const seen = new Date(lastSeen)
  const diffMs = now.getTime() - seen.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMs / 3600000)
  const diffDays = Math.floor(diffMs / 86400000)

  if (diffMins < 1) return "Just now"
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  
  return formatDate(lastSeen)
}

function statusBadgeClasses(isActive: boolean) {
  return isActive
    ? "border-green-500/30 bg-green-500/10 text-green-400"
    : "border-red-500/30 bg-red-500/10 text-red-400"
}

function UserListComponent({
  users,
  loading,
  onView,
  onEdit,
  onDeleteRequest,
  onToggleStatus,
  currentUserId,
  onManageAccess,
}: UserListProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<ManagedUser>(users, {
    customSorters: {
      created_at: (a, b) => {
        const dateA = new Date(a.created_at).getTime()
        const dateB = new Date(b.created_at).getTime()
        return dateA - dateB
      },
      last_seen: (a, b) => {
        if (!a.last_seen && !b.last_seen) return 0
        if (!a.last_seen) return 1
        if (!b.last_seen) return -1
        const dateA = new Date(a.last_seen).getTime()
        const dateB = new Date(b.last_seen).getTime()
        return dateA - dateB
      },
    },
  })

  if (loading) {
    return (
      <Card className="bg-card border border-border overflow-hidden">
        <div className="p-4 md:p-6 space-y-4">
          {[...Array(3)].map((_, index) => (
            <Skeleton key={index} className="h-16 w-full rounded-lg" />
          ))}
        </div>
      </Card>
    )
  }

  if (users.length === 0) {
    return (
      <Card className="bg-card border border-border overflow-hidden">
        <div className="p-8 md:p-12 text-center">
          <p className="text-sm md:text-base text-muted-foreground">No users match your filters.</p>
        </div>
      </Card>
    )
  }

  return (
    <Card className="bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm md:text-base table-fixed min-w-[1000px]">
          <thead className="border-b border-border bg-muted/50">
            <tr>
              <SortableTableHead
                sortDirection={getSortIcon("full_name") as any}
                onSort={() => handleSort("full_name")}
                className="px-4 md:px-6 py-3 md:py-4 w-[18%]"
              >
                Name
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("username") as any}
                onSort={() => handleSort("username")}
                className="px-4 md:px-6 py-3 md:py-4 w-[12%]"
              >
                Username
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("role") as any}
                onSort={() => handleSort("role")}
                className="px-4 md:px-6 py-3 md:py-4 w-[10%]"
              >
                Role
              </SortableTableHead>
              <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground w-[12%]">
                Status
              </th>
              <th className="px-4 md:px-6 py-3 md:py-4 text-left text-xs font-semibold uppercase tracking-wider text-muted-foreground w-[12%]">
                Login Status
              </th>
              <SortableTableHead
                sortDirection={getSortIcon("last_seen") as any}
                onSort={() => handleSort("last_seen")}
                className="px-4 md:px-6 py-3 md:py-4 w-[14%]"
              >
                Last Seen
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("created_at") as any}
                onSort={() => handleSort("created_at")}
                className="px-4 md:px-6 py-3 md:py-4 w-[12%]"
              >
                Created
              </SortableTableHead>
              <th className="px-4 md:px-6 py-3 md:py-4 text-right text-xs font-semibold uppercase tracking-wider text-muted-foreground w-[10%]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedData.map((user) => {
              const isCurrentUser = user.id === currentUserId
              const isFounder = user.role === "founder"
              const roleClass = roleBadgeClasses[user.role] ?? "bg-muted text-muted-foreground"
              const displayName = user.full_name || user.username
              const initials = displayName
                .split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)
              
              return (
                <tr
                  key={user.id}
                  className={cn(
                    "transition-colors hover:bg-muted/30",
                    !user.is_active && "opacity-70"
                  )}
                >
                  <td className="px-4 md:px-6 py-3 md:py-4">
                    <div 
                      className="flex items-center gap-3 cursor-pointer hover:opacity-80 transition-opacity"
                      onClick={() => onView(user)}
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/15">
                        <span className="text-sm font-semibold text-primary">{initials || "—"}</span>
                      </div>
                      <div className="min-w-0">
                        <div className="max-w-[200px] truncate text-sm font-semibold text-foreground hover:text-primary transition-colors">
                          {displayName}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-sm text-muted-foreground">
                    {user.username}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4">
                    <Badge
                      variant="outline"
                      className={cn("text-xs capitalize border-transparent", roleClass)}
                    >
                      {user.role}
                    </Badge>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4">
                    <Select
                      value={user.is_active ? "active" : "inactive"}
                      onValueChange={(value) => onToggleStatus(user, value === "active")}
                      disabled={isCurrentUser || isFounder}
                    >
                      <SelectTrigger
                        className={cn(
                          "h-9 md:h-10 w-full md:w-28 text-xs",
                          statusBadgeClasses(user.is_active)
                        )}
                      >
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="border border-border bg-card">
                        <SelectItem value="active">Active</SelectItem>
                        <SelectItem value="inactive">Inactive</SelectItem>
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4">
                    <div className="flex items-center gap-2">
                      <Circle
                        className={cn(
                          "h-2.5 w-2.5 shrink-0",
                          user.is_logged_in
                            ? "fill-emerald-500 text-emerald-500"
                            : "fill-gray-400 text-gray-400"
                        )}
                      />
                      <span className="text-sm text-muted-foreground">
                        {user.is_logged_in ? "Online" : "Offline"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-sm text-muted-foreground">
                    {formatLastSeen(user.last_seen)}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-sm text-muted-foreground">
                    {formatDate(user.created_at)}
                  </td>
                  <td className="px-4 md:px-6 py-3 md:py-4 text-right">
                    <TableActions
                      actions={[
                        ...(onManageAccess && user.role !== "founder" && user.id !== currentUserId
                          ? [
                              {
                                label: "Manage access",
                                icon: <ShieldCheck className="h-4 w-4" />,
                                onClick: () => onManageAccess(user),
                              },
                            ]
                          : []),
                        {
                          label: "View",
                          onClick: () => onView(user),
                        },
                        {
                          label: "Edit",
                          onClick: () => onEdit(user),
                        },
                        {
                          label: "Delete",
                          onClick: () => onDeleteRequest(user),
                          variant: "destructive",
                          disabled: isFounder || isCurrentUser,
                          requiresConfirm: true,
                          confirmTitle: "Delete user?",
                          confirmDescription: `This will permanently remove "${displayName}". This action cannot be undone.`,
                        },
                      ]}
                    />
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export const UserList = memo(UserListComponent)
