import { useState } from "react"
import { Button } from "@/components/ui/button"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { SOP_CATEGORIES, type SopCategory, type SopStatus } from "@/lib/sop/types"
import { SOPSearchBar } from "./SOPSearchBar"
import type { SopListFilters, SopListProps } from "./types"
import { SOPCard } from "./SOPCard"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import { Skeleton } from "@/components/ui/skeleton"
import { Label } from "@/components/ui/label"

function buildFiltersUpdate(filters: SopListFilters, updates: Partial<SopListFilters>) {
  return { ...filters, ...updates }
}

const statusOptions: Array<"all" | SopStatus> = ["all", "draft", "active", "achieved"]

export function SOPList({
  sops,
  loading,
  hasMore,
  totalCount,
  filteredCount,
  filters,
  onFiltersChange,
  onLoadMore,
  onOpenDetail,
  onEdit,
  onDelete,
  onDownloadLatest,
  onDownloadVersion,
  canManage,
}: SopListProps) {
  const [filtersOpen, setFiltersOpen] = useState(false)

  const renderSearchControl = (className?: string) => (
    <SOPSearchBar
      value={filters.query}
      onChange={(event) => onFiltersChange(buildFiltersUpdate(filters, { query: event.target.value }))}
      className={className}
    />
  )

  const renderStatusControl = (triggerClassName?: string) => (
    <Select
      value={filters.status}
      onValueChange={(value: "all" | SopStatus) =>
        onFiltersChange(buildFiltersUpdate(filters, { status: value }))
      }
    >
      <SelectTrigger className={cn("w-full", triggerClassName)}>
        <SelectValue placeholder="All statuses" />
      </SelectTrigger>
      <SelectContent>
        {statusOptions.map((status) => (
          <SelectItem key={status} value={status} className="capitalize">
            {status === "all" ? "All" : status}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  const renderCategoryControl = (triggerClassName?: string) => (
    <Select
      value={filters.category}
      onValueChange={(value: "all" | SopCategory) =>
        onFiltersChange(buildFiltersUpdate(filters, { category: value }))
      }
    >
      <SelectTrigger className={cn("w-full", triggerClassName)}>
        <SelectValue placeholder="All categories" />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value="all">All categories</SelectItem>
        {SOP_CATEGORIES.map((category) => (
          <SelectItem key={category} value={category} className="capitalize">
            {category}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )

  const handleResetFilters = () => {
    onFiltersChange({ query: "", status: "all", category: "all" })
  }

  return (
    <div className="space-y-6">
      <div className="space-y-4 rounded-xl border border-border bg-card/80 p-4 backdrop-blur">
        <Collapsible open={filtersOpen} onOpenChange={setFiltersOpen} className="sm:hidden space-y-3">
          <div className="flex items-center justify-between rounded-lg border border-border/80 px-4 py-2">
            <span className="text-sm font-medium text-foreground">Filters</span>
            <CollapsibleTrigger asChild>
              <Button variant="outline" size="sm" className="flex items-center gap-2">
                <span>{filtersOpen ? "Hide" : "Show"}</span>
                <ChevronDown
                  className={cn("h-4 w-4 transition-transform", filtersOpen && "rotate-180")}
                  aria-hidden
                />
              </Button>
            </CollapsibleTrigger>
          </div>
          <CollapsibleContent className="space-y-3 rounded-lg border border-dashed border-border/60 p-4">
            <div className="flex flex-col gap-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Search</Label>
              {renderSearchControl("border-border bg-background/80")}
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
              {renderStatusControl("border-border bg-background/80")}
            </div>
            <div className="flex flex-col gap-2">
              <Label className="text-xs uppercase tracking-wide text-muted-foreground">Category</Label>
              {renderCategoryControl("border-border bg-background/80")}
            </div>
          </CollapsibleContent>
        </Collapsible>

        <div className="hidden sm:grid sm:grid-cols-2 xl:grid-cols-3 sm:gap-4">
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Search</Label>
            {renderSearchControl("border-border bg-background/80")}
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Status</Label>
            {renderStatusControl("border-border bg-background/80")}
          </div>
          <div className="flex flex-col gap-2">
            <Label className="text-xs uppercase tracking-wide text-muted-foreground">Category</Label>
            {renderCategoryControl("border-border bg-background/80")}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Showing {filteredCount} of {totalCount} SOPs
          </p>
          <Button variant="outline" size="sm" onClick={handleResetFilters} className="border-border">
            Reset filters
          </Button>
        </div>
      </div>

      {loading && sops.length === 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {Array.from({ length: 4 }).map((_, index) => (
            <Skeleton key={`skeleton-${index}`} className="h-44 rounded-2xl" />
          ))}
        </div>
      ) : sops.length === 0 ? (
        <div className="rounded-xl border border-border/80 p-12 text-center text-muted-foreground">
          No SOPs found.
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {sops.map((sop) => (
            <SOPCard
              key={sop.id}
              sop={sop}
              canManage={canManage}
              onOpenDetail={onOpenDetail}
              onEdit={onEdit}
              onDelete={onDelete}
              onDownloadLatest={onDownloadLatest}
              onDownloadVersion={onDownloadVersion}
            />
          ))}
        </div>
      )}

      {loading && sops.length > 0 && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5 gap-4">
          {Array.from({ length: Math.min(3, sops.length) }).map((_, index) => (
            <Skeleton key={`loading-more-${index}`} className="h-44 rounded-2xl" />
          ))}
        </div>
      )}

      {hasMore && (
        <div className="flex justify-center">
          <Button variant="outline" onClick={onLoadMore}>
            Load more
          </Button>
        </div>
      )}
    </div>
  )
}

