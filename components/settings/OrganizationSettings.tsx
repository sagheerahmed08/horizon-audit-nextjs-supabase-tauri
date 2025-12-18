"use client"

import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Loader2, Building2, ChevronDown } from "lucide-react"
import { SettingsState } from "@/hooks/useSettings"
import { SectionHeader } from "./SectionHeader"

interface OrganizationSettingsProps {
  settings: SettingsState
  canManage: boolean
  saving: boolean
  onChange: <K extends keyof SettingsState>(key: K, value: SettingsState[K]) => void
  onSave: () => Promise<void> | void
  errors?: Partial<Record<keyof SettingsState, string>>
}

export function OrganizationSettings({ settings, canManage, saving, onChange, onSave, errors }: OrganizationSettingsProps) {
  return (
    <Card className="border border-border/80 bg-card p-6">
      <Collapsible defaultOpen>
        <div className="flex items-center justify-between">
          <SectionHeader
            icon={Building2}
            title="Organization Settings"
            description="These details appear on invoices, reports, and shared documents."
          />
          <CollapsibleTrigger className="rounded-full p-2 text-muted-foreground transition hover:bg-muted/40 data-[state=open]:rotate-180" aria-label="Toggle organization settings">
            <ChevronDown className="h-4 w-4" />
          </CollapsibleTrigger>
        </div>
        <CollapsibleContent className="space-y-4">
          {!canManage && (
            <p className="rounded-md border border-border/60 bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
              Only founders can update organization details. Contact a founder if something needs to change.
            </p>
          )}

          <div>
            <Label htmlFor="orgName">Organization name</Label>
            <Input
              id="orgName"
              value={settings.orgName}
              onChange={(event) => onChange("orgName", event.target.value)}
              placeholder="Enter organization name"
              disabled={!canManage || saving}
              className="mt-2"
            />
            {errors?.orgName && <p className="mt-1 text-xs text-destructive">{errors.orgName}</p>}
          </div>

          <div>
            <Label htmlFor="address">Address</Label>
            <Textarea
              id="address"
              value={settings.address}
              onChange={(event) => onChange("address", event.target.value)}
              placeholder="Enter complete address"
              rows={3}
              disabled={!canManage || saving}
              className="mt-2"
            />
            {errors?.address && <p className="mt-1 text-xs text-destructive">{errors.address}</p>}
          </div>

          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={settings.email}
              onChange={(event) => onChange("email", event.target.value)}
              placeholder="Enter billing/contact email"
              disabled={!canManage || saving}
              className="mt-2"
            />
            {errors?.email && <p className="mt-1 text-xs text-destructive">{errors.email}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <Label htmlFor="phone">Phone number</Label>
              <Input
                id="phone"
                value={settings.phone}
                onChange={(event) => onChange("phone", event.target.value)}
                placeholder="Company phone"
                disabled={!canManage || saving}
                className="mt-2"
              />
              {errors?.phone && <p className="mt-1 text-xs text-destructive">{errors.phone}</p>}
            </div>
            <div>
              <Label htmlFor="timezone">Timezone</Label>
              <Select
                value={settings.timezone}
                onValueChange={(value: string) => onChange("timezone", value)}
                disabled={!canManage || saving}
              >
                <SelectTrigger id="timezone" className="mt-2">
                  <SelectValue placeholder="Select timezone" />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  <SelectItem value="Asia/Kolkata">Indian Standard Time (IST)</SelectItem>
                  <SelectItem value="America/New_York">Eastern Time</SelectItem>
                  <SelectItem value="America/Chicago">Central Time</SelectItem>
                  <SelectItem value="America/Denver">Mountain Time</SelectItem>
                  <SelectItem value="America/Los_Angeles">Pacific Time</SelectItem>
                  <SelectItem value="Europe/London">London</SelectItem>
                  <SelectItem value="Europe/Paris">Paris</SelectItem>
                  <SelectItem value="Asia/Tokyo">Tokyo</SelectItem>
                  <SelectItem value="Asia/Singapore">Singapore</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          {canManage && (
            <Button
              onClick={onSave}
              className="relative w-full sm:w-auto"
              disabled={saving}
            >
              {saving && <Loader2 className="absolute left-3 h-4 w-4 animate-spin" />}
              {saving ? "Saving..." : "Save changes"}
            </Button>
          )}
        </CollapsibleContent>
      </Collapsible>
    </Card>
  )
}
