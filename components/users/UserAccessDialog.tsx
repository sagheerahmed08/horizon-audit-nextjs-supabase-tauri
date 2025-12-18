"use client"

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Checkbox } from "@/components/ui/checkbox"
import { Button } from "@/components/ui/button"
import { Loader2 } from "lucide-react"
import { ALL_NAV_ITEMS, getAllowedNavItems, NAV_CONFIG, type NavItem } from "@/lib/navigation"
import type { ManagedUser } from "@/hooks/useUsers"
import { Separator } from "@/components/ui/separator"

interface UserAccessDialogProps {
  open: boolean
  user: ManagedUser | null
  currentUserId: number
  savingTab?: NavItem | null
  onOpenChange: (open: boolean) => void
  onToggle: (tab: NavItem, enabled: boolean) => void
}

export function UserAccessDialog({ open, user, currentUserId, savingTab, onOpenChange, onToggle }: UserAccessDialogProps) {
  if (!user) {
    return null
  }

  const locked = user.role === "founder" || user.id === currentUserId
  const resolvedTabs = new Set(getAllowedNavItems(user.role, user.tabPermissions))

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl border border-border bg-card">
        <DialogHeader>
          <DialogTitle>Tab access for {user.full_name || user.username}</DialogTitle>
          <DialogDescription>
            Enable or disable the navigation tabs this user can view. Changes apply immediately.
          </DialogDescription>
        </DialogHeader>

        {locked ? (
          <p className="rounded-md border border-amber-400/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-300">
            Founder accounts and your own account cannot be modified.
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">Toggle the tabs below to grant or revoke access.</p>
        )}

        <Separator />

        <div className="grid gap-3 md:grid-cols-2">
          {ALL_NAV_ITEMS.map((tab) => {
            const checked = resolvedTabs.has(tab)
            const saving = savingTab === tab
            return (
              <label key={tab} className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2 text-sm">
                <Checkbox
                  checked={checked}
                  disabled={locked || saving}
                  onCheckedChange={(value) => onToggle(tab, Boolean(value))}
                />
                <div className="flex flex-1 items-center justify-between">
                  <span className="font-medium text-foreground">{NAV_CONFIG[tab].label}</span>
                  {saving && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
                </div>
              </label>
            )
          })}
        </div>

        <DialogFooter>
          <Button variant="secondary" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

