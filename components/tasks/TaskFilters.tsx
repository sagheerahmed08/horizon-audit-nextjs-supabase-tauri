import { memo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ChevronDown } from "lucide-react"
import { cn } from "@/lib/utils"
import type { TaskStatus } from "@/lib/tasks/types"

interface TaskFiltersProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  statusFilter: "all" | TaskStatus
  onStatusChange: (value: "all" | TaskStatus) => void
  assigneeFilter: string
  onAssigneeChange: (value: string) => void
  showBy: "month" | "year" | "today" | "all"
  onShowByChange: (value: "month" | "year" | "today" | "all") => void
  selectedMonth: string
  onSelectedMonthChange: (value: string) => void
  selectedYear: string
  onSelectedYearChange: (value: string) => void
  assignees: Array<{ username: string; label: string }>
  onResetFilters: () => void
  isAdmin: boolean
  dateMode: "due" | "created"
  onDateModeChange: (value: "due" | "created") => void
}

function TaskFiltersComponent({
  searchQuery,
  onSearchChange,
  statusFilter,
  onStatusChange,
  assigneeFilter,
  onAssigneeChange,
  showBy,
  onShowByChange,
  selectedMonth,
  onSelectedMonthChange,
  selectedYear,
  onSelectedYearChange,
  assignees,
  onResetFilters,
  isAdmin,
  dateMode,
  onDateModeChange,
}: TaskFiltersProps) {
  const [open, setOpen] = useState(false)

  const body = (
    <div className="space-y-4 md:space-y-5 rounded-lg md:rounded-xl border border-border bg-card p-4 md:p-6 shadow-sm">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
          <Label htmlFor="task-search" className="text-sm font-medium text-foreground">
            Search
          </Label>
          <Input
            id="task-search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Search by task, assignee, or client"
            className="h-10 border-border bg-background text-foreground hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary/20"
          />
        </div>

        {isAdmin && (
          <div className="flex flex-col gap-2">
            <Label className="text-sm font-medium text-foreground">Assignee</Label>
            <Select value={assigneeFilter} onValueChange={onAssigneeChange}>
              <SelectTrigger className="h-10 w-full border-border bg-background text-foreground hover:bg-muted/50">
                <SelectValue placeholder="All assignees" />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border">
                <SelectItem value="all">All users</SelectItem>
                {assignees.map((option) => (
                  <SelectItem key={option.username} value={option.username}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="flex flex-col gap-2">
          <Label className="text-sm font-medium text-foreground">Show by</Label>
          <Select
            value={showBy}
            onValueChange={(value: "month" | "year" | "today" | "all") => {
              onShowByChange(value)
            }}
          >
            <SelectTrigger className="h-10 w-full border-border bg-background text-foreground hover:bg-muted/50">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="bg-card border border-border">
              <SelectItem value="month">Month</SelectItem>
              <SelectItem value="year">Year</SelectItem>
              <SelectItem value="today">Today</SelectItem>
              <SelectItem value="all">All tasks</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {(showBy === "month" || showBy === "year") && (
          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
            <Label className="text-sm font-medium text-foreground">
              {showBy === "month" ? "Month" : "Year"}
            </Label>
            <div className="flex gap-2 md:gap-3">
              {showBy === "month" ? (
                <Input
                  type="month"
                  value={selectedMonth}
                  onChange={(event) => onSelectedMonthChange(event.target.value)}
                  className="h-10 flex-1 border-border bg-background text-foreground hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary/20"
                />
              ) : (
                <Input
                  type="number"
                  value={selectedYear}
                  onChange={(event) => onSelectedYearChange(event.target.value)}
                  placeholder="e.g., 2024"
                  min="2000"
                  max="2100"
                  className="h-10 flex-1 border-border bg-background text-foreground hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary/20"
                />
              )}
              <Button 
                variant="outline" 
                size="default" 
                onClick={onResetFilters} 
                className="h-10 whitespace-nowrap border-border bg-background text-foreground hover:bg-muted/50"
              >
                Reset filters
              </Button>
            </div>
          </div>
        )}
        {!(showBy === "month" || showBy === "year") && (
          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
            <Label className="text-sm font-medium text-foreground opacity-0 pointer-events-none">Reset</Label>
            <Button 
              variant="outline" 
              size="default" 
              onClick={onResetFilters} 
              className="h-10 w-full border-border bg-background text-foreground hover:bg-muted/50"
            >
              Reset filters
            </Button>
          </div>
        )}
      </div>

    </div>
  )

  return (
    <>
      <div className="hidden lg:block">{body}</div>
      <Collapsible open={open} onOpenChange={setOpen} className="lg:hidden space-y-3">
        <CollapsibleTrigger asChild>
          <Button variant="outline" size="default" className="flex w-full h-10 items-center justify-between bg-background border-border text-foreground hover:bg-muted/50">
            <span>Filters</span>
            <ChevronDown className={cn("h-4 w-4 transition-transform", open && "rotate-180")} />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border bg-card px-4 py-2.5">
            <div>
              <Label className="text-xs font-medium uppercase tracking-wide text-muted-foreground">View by</Label>
            </div>
            <Tabs
              value={dateMode}
              onValueChange={(value) => onDateModeChange(value as "due" | "created")}
              className="w-full sm:w-auto"
            >
              <TabsList className="inline-flex rounded-full bg-muted/40 p-1 w-full sm:w-auto">
                <TabsTrigger value="due" className="rounded-full px-3 py-1.5 text-sm flex-1 sm:flex-initial">
                  Due date
                </TabsTrigger>
                <TabsTrigger value="created" className="rounded-full px-3 py-1.5 text-sm flex-1 sm:flex-initial">
                  Created date
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>
          {body}
        </CollapsibleContent>
      </Collapsible>
    </>
  )
}

export const TaskFilters = memo(TaskFiltersComponent)

