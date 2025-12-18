"use client"

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { ManagedUser } from "@/hooks/useUsers"

interface UserDialogViewProps {
  open: boolean
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
}

export function UserDialogView({ open, user, onOpenChange }: UserDialogViewProps) {
  if (!user) return null

  const formatDate = (value: string) => {
    const date = new Date(value)
    return date.toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border border-border">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-left text-foreground">{user.full_name || user.username}</DialogTitle>
          <DialogDescription className="text-left text-xs text-muted-foreground">
            View user profile details and activity.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2 text-sm">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Full name</span>
              <p className="mt-1 text-foreground font-medium">{user.full_name || "—"}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Username</span>
              <p className="mt-1 text-foreground font-medium">{user.username}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Role</span>
              <p className="mt-1 text-foreground font-medium capitalize">{user.role}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Status</span>
              <p className="mt-1 text-foreground font-medium">{user.is_active ? "Active" : "Inactive"}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Created</span>
              <p className="mt-1 text-foreground font-medium">{formatDate(user.created_at)}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Updated</span>
              <p className="mt-1 text-foreground font-medium">{formatDate(user.updated_at)}</p>
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  )
}
