"use client"

import { useEffect, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"

interface FormState {
  full_name: string
  username: string
  password: string
  role: "staff" | "cashier" | "intern"
  is_active: boolean
}

const DEFAULT_FORM: FormState = {
  full_name: "",
  username: "",
  password: "",
  role: "staff",
  is_active: true,
}

interface UserDialogCreateProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  onSubmit: (values: FormState) => Promise<void>
}

export function UserDialogCreate({ open, onOpenChange, onSubmit }: UserDialogCreateProps) {
  const [form, setForm] = useState<FormState>(DEFAULT_FORM)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) {
      setForm(DEFAULT_FORM)
      setError(null)
    }
  }, [open])

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSubmitting(true)
    setError(null)
    try {
      await onSubmit(form)
      onOpenChange(false)
      setForm(DEFAULT_FORM)
    } catch (err: any) {
      setError(err?.message || "Failed to create user")
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border border-border">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-left text-foreground">Add new user</DialogTitle>
          <DialogDescription className="text-left text-xs text-muted-foreground">
            Create a teammate account with role-based access.
          </DialogDescription>
        </DialogHeader>

        <form className="space-y-4 py-2" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-2">
            <Label htmlFor="create-full-name">Full name</Label>
            <Input
              id="create-full-name"
              value={form.full_name}
              onChange={(event) => setForm((prev) => ({ ...prev, full_name: event.target.value }))}
              placeholder="Full name"
              disabled={submitting}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="create-username">Username</Label>
            <Input
              id="create-username"
              value={form.username}
              onChange={(event) => setForm((prev) => ({ ...prev, username: event.target.value }))}
              placeholder="Unique username"
              disabled={submitting}
              required
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="create-password">Password</Label>
            <Input
              id="create-password"
              type="password"
              value={form.password}
              onChange={(event) => setForm((prev) => ({ ...prev, password: event.target.value }))}
              placeholder="Set a secure password"
              disabled={submitting}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="create-role">Role</Label>
              <Select
                value={form.role}
                onValueChange={(value: FormState["role"]) => setForm((prev) => ({ ...prev, role: value }))}
                disabled={submitting}
              >
                <SelectTrigger id="create-role" className="border-border bg-background/80">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  <SelectItem value="staff">Staff</SelectItem>
                  <SelectItem value="cashier">Cashier</SelectItem>
                  <SelectItem value="intern">Intern</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label htmlFor="create-active">Active status</Label>
              <div className="flex items-center justify-between rounded-lg border border-border/60 bg-muted/10 px-3 py-2">
                <span className="text-sm text-foreground">Active</span>
                <Switch
                  id="create-active"
                  checked={form.is_active}
                  onCheckedChange={(value) => setForm((prev) => ({ ...prev, is_active: value }))}
                  disabled={submitting}
                />
              </div>
            </div>
          </div>

          {error && <p className="text-sm text-destructive">{error}</p>}

          <div className="flex justify-end gap-3 pt-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button type="submit" className="bg-primary hover:bg-primary/90" disabled={submitting}>
              Create User
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
