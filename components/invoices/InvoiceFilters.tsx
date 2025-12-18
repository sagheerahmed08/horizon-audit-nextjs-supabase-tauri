"use client"

import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { formatDisplayDate } from "@/lib/invoices/utils"
import { STATUS_LABELS } from "@/lib/invoices/utils"
import type { DatePreset } from "@/lib/invoices/types"
import type { InvoiceStatus } from "@/lib/invoices/utils"

interface User {
  id: number
  username: string
  full_name: string | null
}

interface InvoiceFiltersProps {
  searchQuery: string
  setSearchQuery: (value: string) => void
  statusFilter: InvoiceStatus | "all"
  setStatusFilter: (value: InvoiceStatus | "all") => void
  createdByFilter: string
  setCreatedByFilter: (value: string) => void
  datePreset: DatePreset
  setDatePreset: (value: DatePreset) => void
  issuedFrom: string
  setIssuedFrom: (value: string) => void
  issuedTo: string
  setIssuedTo: (value: string) => void
  applyPreset: (preset: DatePreset) => void
  users: User[]
  statusOptions: InvoiceStatus[]
  onClearFilters: () => void
  hasActiveFilters: boolean
  filteredCount: number
  totalCount: number
  usernameLookup: Map<string, string>
  datePresetLabels: Record<DatePreset, string>
}

export function InvoiceFilters({
  searchQuery,
  setSearchQuery,
  statusFilter,
  setStatusFilter,
  createdByFilter,
  setCreatedByFilter,
  datePreset,
  setDatePreset,
  issuedFrom,
  setIssuedFrom,
  issuedTo,
  setIssuedTo,
  applyPreset,
  users,
  statusOptions,
  onClearFilters,
  hasActiveFilters,
  filteredCount,
  totalCount,
  usernameLookup,
  datePresetLabels,
}: InvoiceFiltersProps) {
  const handleCustomDateChange = (type: "from" | "to", value: string) => {
    if (type === "from") {
      setIssuedFrom(value)
    } else {
      setIssuedTo(value)
    }
    setDatePreset("custom")
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card/60 p-4 shadow-sm backdrop-blur">
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <div className="flex flex-col gap-2">
          <Label htmlFor="Invoice-search" className="text-xs uppercase tracking-wide text-muted-foreground">
            Search
          </Label>
          <div className="relative">
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-muted-foreground">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.02-4.31a6.67 6.67 0 11-13.34 0 6.67 6.67 0 0113.34 0z" />
              </svg>
            </span>
            <Input
              id="Invoice-search"
              placeholder="Search by number, client, or creator"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full border-border bg-background/80 pl-10 pr-10"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute inset-y-0 right-3 flex items-center text-muted-foreground hover:text-foreground"
                aria-label="Clear search"
              >
                <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M18 6L6 18M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
          <Select value={statusFilter} onValueChange={(value: string) => setStatusFilter(value as InvoiceStatus | "all")}>
            <SelectTrigger className="w-full border-border bg-background/80">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent className="bg-card border border-border">
              <SelectItem value="all">All statuses</SelectItem>
              {statusOptions.map((status) => (
                <SelectItem key={status} value={status} className="capitalize">
                  {STATUS_LABELS[status]}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Show by</Label>
          <Select value={datePreset} onValueChange={(value: string) => applyPreset(value as DatePreset)}>
            <SelectTrigger className="w-full border-border bg-background/80">
              <SelectValue placeholder="All time" />
            </SelectTrigger>
            <SelectContent className="bg-card border border-border">
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="week">This week</SelectItem>
              <SelectItem value="month">This month</SelectItem>
              <SelectItem value="year">This year</SelectItem>
              <SelectItem value="custom">Custom range</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-2">
          <Label className="text-xs uppercase tracking-wide text-muted-foreground">Created by</Label>
          <Select value={createdByFilter} onValueChange={(value: string) => setCreatedByFilter(value)}>
            <SelectTrigger className="w-full border-border bg-background/80">
              <SelectValue placeholder="All users" />
            </SelectTrigger>
            <SelectContent className="bg-card border border-border">
              <SelectItem value="all">All users</SelectItem>
              <SelectItem value="unknown">Unknown</SelectItem>
              {users.map((u) => (
                <SelectItem key={u.id} value={u.username}>
                  {u.full_name?.trim() ? `${u.full_name} (${u.username})` : u.username}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {datePreset === "custom" && (
        <div className="rounded-xl border border-border/70 bg-background/70 p-4 shadow-sm">
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">Custom range</p>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            <Input
              id="issued-from"
              type="date"
              value={issuedFrom}
              onChange={(e) => handleCustomDateChange("from", e.target.value)}
              className="h-10 rounded-lg border-border bg-background/80 text-sm focus-visible:ring-primary/40"
              max={issuedTo || undefined}
            />
            <Input
              id="issued-to"
              type="date"
              value={issuedTo}
              onChange={(e) => handleCustomDateChange("to", e.target.value)}
              className="h-10 rounded-lg border-border bg-background/80 text-sm focus-visible:ring-primary/40"
              min={issuedFrom || undefined}
            />
          </div>
          <p className="mt-2 text-[11px] text-muted-foreground">
            Showing {issuedFrom ? formatDisplayDate(issuedFrom) : "start"} — {issuedTo ? formatDisplayDate(issuedTo) : "end"}
          </p>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs uppercase tracking-wide text-muted-foreground">
          Showing {filteredCount} of {totalCount} Invoices
        </p>
        <Button variant="outline" size="sm" onClick={onClearFilters} className="border-border">
          Reset filters
        </Button>
      </div>

      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2 pt-1">
          {statusFilter !== "all" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1 text-xs font-medium text-primary">
              Status: {STATUS_LABELS[statusFilter as InvoiceStatus]}
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className="text-primary/80 hover:text-primary"
                aria-label="Clear status filter"
              >
                ×
              </button>
            </span>
          )}
          {createdByFilter !== "all" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              Created by: {usernameLookup.get(createdByFilter) || createdByFilter}
              <button
                type="button"
                onClick={() => setCreatedByFilter("all")}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Clear creator filter"
              >
                ×
              </button>
            </span>
          )}
          {datePreset !== "custom" && datePreset !== "all" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              Range: {datePresetLabels[datePreset]}
              <button
                type="button"
                onClick={() => applyPreset("custom")}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Clear preset range"
              >
                ×
              </button>
            </span>
          )}
          {datePreset === "custom" && (issuedFrom || issuedTo) && (
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              Range: {issuedFrom ? formatDisplayDate(issuedFrom) : "start"} – {issuedTo ? formatDisplayDate(issuedTo) : "end"}
              <button
                type="button"
                onClick={() => {
                  setIssuedFrom("")
                  setIssuedTo("")
                  setDatePreset("custom")
                }}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Clear date range"
              >
                ×
              </button>
            </span>
          )}
          {datePreset === "all" && (
            <span className="inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-xs font-medium text-foreground">
              Range: All time
              <button
                type="button"
                onClick={() => applyPreset("custom")}
                className="text-muted-foreground hover:text-foreground"
                aria-label="Clear preset range"
              >
                ×
              </button>
            </span>
          )}
        </div>
      )}
    </div>
  )
}

