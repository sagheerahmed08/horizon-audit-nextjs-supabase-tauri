"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { cn } from "@/lib/utils"
import type { ClientStatus } from "@/lib/clients/constants"

interface ClientListToolbarProps {
  search: string
  onSearchChange: (value: string) => void
  status: "all" | ClientStatus
  onStatusChange: (value: "all" | ClientStatus) => void
  filing: string
  filingOptions: string[]
  onFilingChange: (value: string) => void
  businessType: string
  businessTypeOptions: string[]
  onBusinessTypeChange: (value: string) => void
  manager: string
  managerOptions: string[]
  onManagerChange: (value: string) => void
  canFilterByManager: boolean
  currentUsername?: string
  className?: string
}

export function ClientListToolbar({
  search,
  onSearchChange,
  status,
  onStatusChange,
  filing,
  filingOptions,
  onFilingChange,
  businessType,
  businessTypeOptions,
  onBusinessTypeChange,
  manager,
  managerOptions,
  onManagerChange,
  canFilterByManager,
  currentUsername,
  className,
}: ClientListToolbarProps) {
  return (
    <div
      className={cn(
        "grid gap-4 md:grid-cols-2 xl:grid-cols-5 xl:items-end",
        className,
      )}
    >
      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Search</Label>
        <Input
          id="user-search"
          placeholder="Search by name, GST, PAN, email, phone..."
          value={search}
          onChange={(event) => onSearchChange(event.target.value)}
          className="w-full border-border bg-background/80"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
        <Select value={status} onValueChange={onStatusChange}>
          <SelectTrigger className="w-full border-border bg-background/80">
            <SelectValue placeholder="Status" />
          </SelectTrigger>
          <SelectContent className="bg-card border border-border">
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="active">Active</SelectItem>
            <SelectItem value="inactive">Inactive</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Role</Label>
        {canFilterByManager ? (
          <Select value={manager} onValueChange={onManagerChange}>
            <SelectTrigger className="w-full border-border bg-background/80">
              <SelectValue placeholder="All users" />
            </SelectTrigger>
            <SelectContent className="bg-card border border-border">
              <SelectItem value="all">All users</SelectItem>
              {managerOptions.map((option) => (
                <SelectItem key={option} value={option}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <Input value={currentUsername} readOnly disabled className="w-full bg-muted/40" />
        )}
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Business type</Label>
        <Select value={businessType} onValueChange={onBusinessTypeChange}>
          <SelectTrigger className="w-full border-border bg-background/80">
            <SelectValue placeholder="Business type" />
          </SelectTrigger>
          <SelectContent className="bg-card border border-border">
            <SelectItem value="All business types">All business types</SelectItem>
            {businessTypeOptions.map((type) => (
              <SelectItem key={type} value={type}>
                {type}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex flex-col gap-2">
        <Label className="text-xs uppercase tracking-wide text-muted-foreground">Filing type</Label>
        <Select value={filing} onValueChange={onFilingChange}>
          <SelectTrigger className="w-full border-border bg-background/80">
            <SelectValue placeholder="Filing type" />
          </SelectTrigger>
          <SelectContent className="bg-card border border-border">
            {filingOptions.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}
