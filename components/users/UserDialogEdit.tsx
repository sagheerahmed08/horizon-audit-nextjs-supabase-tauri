"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import type { ManagedUser } from "@/hooks/useUsers"
import type { UserRole } from "@/lib/auth-context"

interface FormState {
  full_name: string
  role: UserRole
  password: string
  is_active: boolean
}

interface UserDialogEditProps {
  open: boolean
  user: ManagedUser | null
  onOpenChange: (open: boolean) => void
  onSubmit: (values: FormState) => Promise<void>
  disableRoleChange?: boolean
  disableStatusChange?: boolean
}

const ROLE_OPTIONS: UserRole[] = ["founder", "staff", "cashier", "intern"]

export function UserDialogEdit({
  open,
  user,
  onOpenChange,
  onSubmit,
  disableRoleChange,
  disableStatusChange,
}: UserDialogEditProps) {
  const [form, setForm] = useState<FormState>({ full_name: "", role: "staff", password: "", is_active: true })
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open && user) {
      setForm({
        full_name: user.full_name ?? "",
        role: user.role,
        password: "",
        is_active: user.is_active,
      })
      setError(null)
    }
  }, [open, user])

  if (!user) return null

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(form)
      onOpenChange(false)
    } catch (err: any) {
      setError(err?.message || "Failed to update user")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border border-border">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-left text-foreground">Edit user</DialogTitle>
          <DialogDescription className="text-left text-xs text-muted-foreground">
            Update profile details, role, and access for this user.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4 py-2" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-full-name">Full name</Label>
            <Input
              id="edit-full-name"
              value={form.full_name}
              onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))}
              placeholder="Full name"
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-username">Username</Label>
            <Input id="edit-username" value={user.username} disabled className="bg-muted/50" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-role">Role</Label>
              <Select
                value={form.role}
                onValueChange={(value: UserRole) => setForm((prev) => ({ ...prev, role: value }))}
                disabled={submitting || disableRoleChange}
              >
                <SelectTrigger id="edit-role" className="border-border bg-background/80">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  {ROLE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option} disabled={option === "founder" && user.role !== "founder"}>
                      {option.charAt(0).toUpperCase() + option.slice(1)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="edit-status">Active status</Label>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/10 px-3 py-2">
                <span className="text-sm text-foreground">Active</span>
                <Switch
                  id="edit-status"
                  checked={form.is_active}
                  onCheckedChange={(value) => setForm((prev) => ({ ...prev, is_active: value }))}
                  disabled={submitting || disableStatusChange}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-password">Password</Label>
            <Input
              id="edit-password"
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="Leave blank to keep current password"
              disabled={submitting}
            />
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary hover:bg-primary/90" disabled={submitting}>
              Save Changes
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
