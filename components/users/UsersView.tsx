"use client"

import { useMemo, useState, useEffect } from "react"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { useUsers, type ManagedUser } from "@/hooks/useUsers"
import { useAuth, type UserRole } from "@/lib/auth-context"
import { NAV_CONFIG, type NavItem } from "@/lib/navigation"
import { UserList } from "./UserList"
import { UserDialogView } from "./UserDialogView"
import { UserDialogCreate } from "./UserDialogCreate"
import { UserDialogEdit } from "./UserDialogEdit"
import { UserStats } from "./UserStats"
import { UserAccessDialog } from "./UserAccessDialog"

const ROLE_FILTERS = [
  { value: "all", label: "All roles" },
  { value: "founder", label: "Founder" },
  { value: "staff", label: "Staff" },
  { value: "cashier", label: "Cashier" },
  { value: "intern", label: "Intern" },
]

const STATUS_FILTERS = [
  { value: "all", label: "All statuses" },
  { value: "active", label: "Active" },
  { value: "inactive", label: "Inactive" },
]

export default function UsersView() {
  const { user } = useAuth()
  const isFounder = user?.role === "founder"
  const currentUserId = user?.id ?? 0

  const { toast } = useToast()
  const { users, loading, addUser, updateUser, deleteUser, toggleActive, updateTabPermission } = useUsers()

  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState<string>("all")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [accessUser, setAccessUser] = useState<ManagedUser | null>(null)
  const [savingTab, setSavingTab] = useState<NavItem | null>(null)

  const [viewingUser, setViewingUser] = useState<ManagedUser | null>(null)
  const [editingUser, setEditingUser] = useState<ManagedUser | null>(null)
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<ManagedUser | null>(null)
  const [actionPending, setActionPending] = useState(false)

  const totalUsers = users.length
  const activeUsers = users.filter((item) => item.is_active).length
  const inactiveUsers = totalUsers - activeUsers

  const filteredUsers = useMemo(() => {
    const search = searchQuery.trim().toLowerCase()
    return users.filter((item) => {
      if (roleFilter !== "all" && item.role !== roleFilter) {
        return false
      }
      if (statusFilter === "active" && !item.is_active) {
        return false
      }
      if (statusFilter === "inactive" && item.is_active) {
        return false
      }
      if (search) {
        const haystack = `${item.full_name ?? ""} ${item.username}`.toLowerCase()
        if (!haystack.includes(search)) {
          return false
        }
      }
      return true
    })
  }, [users, roleFilter, statusFilter, searchQuery])

  // Sync accessUser with latest user data from the users array when users change
  useEffect(() => {
    if (accessUser) {
      const updatedUser = users.find((u) => u.id === accessUser.id)
      if (updatedUser && JSON.stringify(updatedUser.tabPermissions) !== JSON.stringify(accessUser.tabPermissions)) {
        setAccessUser(updatedUser)
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [users])

  if (!isFounder) {
    return (
      <Card className="p-8 border border-border/80 bg-card text-center text-muted-foreground">
        You do not have permission to view this page.
      </Card>
    )
  }

  const handleCreateUser = async (values: { full_name: string; username: string; password: string; role: "staff" | "cashier" | "intern"; is_active: boolean }) => {
    await addUser({
      full_name: values.full_name,
      username: values.username,
      password: values.password,
      role: values.role,
      is_active: values.is_active,
    })
    toast({ title: "User created", description: `${values.username} has been added.` })
  }

  const handleEditUser = async (values: { full_name: string; role: UserRole; password: string; is_active: boolean }) => {
    if (!editingUser) return

    if (editingUser.id === currentUserId) {
      if (values.role !== editingUser.role) {
        throw new Error("You cannot change your own role.")
      }
      if (!values.is_active) {
        throw new Error("You cannot deactivate your own account.")
      }
    }

    await updateUser(editingUser.id, {
      full_name: values.full_name,
      role: values.role,
      is_active: values.is_active,
      password: values.password?.trim() ? values.password : undefined,
    })

    toast({ title: "User updated", description: `${editingUser.username} has been updated.` })
  }

  const handleToggle = async (target: ManagedUser, value: boolean) => {
    if (target.id === currentUserId || target.role === "founder") {
      toast({ title: "Action blocked", description: "You cannot change this user's status.", variant: "destructive" })
      return
    }
    try {
      await toggleActive(target.id, value)
      toast({
        title: "Status updated",
        description: `${target.username} is now ${value ? "active" : "inactive"}.`,
      })
    } catch (error: any) {
      toast({ title: "Update failed", description: error?.message || "Unable to change status.", variant: "destructive" })
    }
  }

  const handlePermissionChange = async (tab: NavItem, value: boolean) => {
    if (!accessUser) return
    if (accessUser.role === "founder" || accessUser.id === currentUserId) {
      toast({
        title: "Action blocked",
        description: "Founder accounts cannot be modified here.",
        variant: "destructive",
      })
      return
    }

    setSavingTab(tab)
    try {
      // Update optimistically in UI immediately
      setAccessUser((prev) => {
        if (!prev) return prev
        return {
          ...prev,
          tabPermissions: {
            ...prev.tabPermissions,
            [tab]: value,
          },
        }
      })

      await updateTabPermission(accessUser.id, tab, value)
      
      // Update accessUser with the latest user data from the hook
      const updatedUser = users.find((u) => u.id === accessUser.id)
      if (updatedUser) {
        setAccessUser(updatedUser)
      }

      toast({
        title: "Access updated",
        description: `${accessUser.username} can ${value ? "" : "no longer "}access ${NAV_CONFIG[tab].label}.`,
      })
    } catch (error: any) {
      // Revert on error - reload from users array
      const currentUser = users.find((u) => u.id === accessUser.id)
      if (currentUser) {
        setAccessUser(currentUser)
      }
      toast({
        title: "Update failed",
        description: error?.message || "Unable to update permissions.",
        variant: "destructive",
      })
    } finally {
      setSavingTab(null)
    }
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setActionPending(true)
    try {
      await deleteUser(deleteTarget.id)
      toast({ title: "User removed", description: `${deleteTarget.username} has been deleted.` })
    } catch (error: any) {
      toast({ title: "Delete failed", description: error?.message || "Unable to delete user.", variant: "destructive" })
    } finally {
      setActionPending(false)
      setDeleteTarget(null)
    }
  }

  return (
    <div className="space-y-6">
      <UserStats
        total={totalUsers}
        active={activeUsers}
        inactive={inactiveUsers}
        onSelect={(filter) => setStatusFilter(filter)}
        activeFilter={statusFilter as "all" | "active" | "inactive"}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="text-sm text-muted-foreground" />
        <Button onClick={() => setCreateOpen(true)} className="bg-primary hover:bg-primary/90">
          + Add User
        </Button>
      </div>

      <Card className="border border-border/80 bg-card p-4">
        <div className="grid gap-4 lg:grid-cols-4">
          <div className="lg:col-span-2">
            <Label htmlFor="user-search" className="text-xs uppercase tracking-wide text-muted-foreground mb-2">
              Search
            </Label>
            <Input
              id="user-search"
              placeholder="Search by name or username"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
            />
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Role</Label>
            <Select value={roleFilter} onValueChange={setRoleFilter}>
              <SelectTrigger className="border-border bg-background/80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border">
                {ROLE_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label className="text-xs uppercase tracking-wide text-muted-foreground mb-2">Status</Label>
            <Select value={statusFilter} onValueChange={setStatusFilter}>
              <SelectTrigger className="border-border bg-background/80">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border">
                {STATUS_FILTERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="mt-2 text-sm text-muted-foreground">Showing {filteredUsers.length} of {users.length} users</div>
        </div>
      </Card>

      <UserList
        users={filteredUsers}
        loading={loading}
        onView={setViewingUser}
        onEdit={(user) => {
          setEditingUser(user)
        }}
        onDeleteRequest={(user) => {
          if (user.role === "founder" || user.id === currentUserId) {
            toast({ title: "Action blocked", description: "This user cannot be deleted.", variant: "destructive" })
            return
          }
          setDeleteTarget(user)
        }}
        onToggleStatus={handleToggle}
        currentUserId={currentUserId}
        onManageAccess={(target) => setAccessUser(target)}
      />

      <UserDialogView open={!!viewingUser} user={viewingUser} onOpenChange={(open) => !open && setViewingUser(null)} />

      <UserDialogCreate
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={async (values) => {
          try {
            await handleCreateUser(values)
          } catch (error: any) {
            toast({ title: "Create failed", description: error?.message || "Unable to create user.", variant: "destructive" })
            throw error
          }
        }}
      />

      <UserDialogEdit
        open={!!editingUser}
        user={editingUser}
        onOpenChange={(open) => !open && setEditingUser(null)}
        disableRoleChange={editingUser?.id === currentUserId}
        disableStatusChange={editingUser?.id === currentUserId}
        onSubmit={async (values) => {
          try {
            await handleEditUser(values)
          } catch (error: any) {
            toast({ title: "Update failed", description: error?.message || "Unable to update user.", variant: "destructive" })
            throw error
          }
        }}
      />

      <AlertDialog open={!!deleteTarget} onOpenChange={(open) => !open && !actionPending && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete user?</AlertDialogTitle>
            <AlertDialogDescription>
              This action cannot be undone. The account "{deleteTarget?.username}" will be permanently removed.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionPending} onClick={() => setDeleteTarget(null)}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={actionPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={handleDelete}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <UserAccessDialog
        open={!!accessUser}
        user={accessUser}
        currentUserId={currentUserId}
        savingTab={savingTab}
        onOpenChange={(open) => {
          if (!open) {
            setAccessUser(null)
            setSavingTab(null)
          }
        }}
        onToggle={handlePermissionChange}
      />
    </div>
  )
}
