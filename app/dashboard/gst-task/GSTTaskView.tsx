"use client"

import { GSTClientList } from "@/components/gst/GSTClientList"
import { useGSTTasks } from "@/hooks/useGSTTasks"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useAuth } from "@/lib/auth-context"
import { useToast } from "@/hooks/use-toast"
import { useClientBusinessTypes } from "@/hooks/useClientBusinessTypes"
import ClientForm from "@/components/client-form"
import type { ClientFormValues } from "@/components/clients/form/schema"
import { FILING_TYPES } from "@/lib/clients/constants"
import { supabase } from "@/lib/supabase"
import { Calendar as CalendarIcon, Receipt, FileSpreadsheet, FileText, UsersRound, DollarSign, ClipboardList, CalendarClock, ChevronLeft, ChevronRight, TrendingUp, TrendingDown, AlertCircle } from "lucide-react"
import { Calendar } from "@/components/ui/calendar"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"

const filingFilterOptions = ["All filings", ...FILING_TYPES]

const defaultFormValues: ClientFormValues = {
  name: "",
  email: "",
  phone: "",
  altPhone: "",
  address: "",
  gstNumber: "",
  panNumber: "",
  aadharNumber: "",
  filingType: "Monthly",
  businessType: "Retail and wholesale",
  bankName: "",
  mailId: "",
  mailPassword: "",
  userId: "",
  userPassword: "",
  reportBy: "",
  status: "active",
}

export default function GSTTaskView() {
  const { user } = useAuth()
  const state = useGSTTasks(user)
  const [selectedFilingType, setSelectedFilingType] = useState<"all" | "monthly" | "quarterly" | "vat" | "composition">(
    () => state.filterApi.filingType
  )
  const { toast } = useToast()
  const router = useRouter()

  const role = user?.role ?? "staff"
  const currentUsername = user?.username ?? ""
  const canViewAll = role === "founder" || role === "cashier"
  const canManageAssignments = role === "founder"

  const { businessTypes, addBusinessType } = useClientBusinessTypes()

  const [dialogOpen, setDialogOpen] = useState(false)
  const [formSubmitting, setFormSubmitting] = useState(false)
  const [userOptions, setUserOptions] = useState<Array<{ username: string; fullName: string | null }>>([])
  const [periodPickerOpen, setPeriodPickerOpen] = useState(false)

  useEffect(() => {
    const loadUsers = async () => {
      if (!canManageAssignments) {
        setUserOptions([])
        return
      }
      
      // Check if Supabase client is available
      if (!supabase) {
        console.error("Failed to load team members: Supabase client is not initialized")
        setUserOptions([])
        return
      }

      try {
        const { data, error } = await supabase
          .from("users")
          .select("username, full_name")
          .eq("is_active", true)
          .order("username", { ascending: true })

        if (error) {
          console.error("Failed to load team members:", {
            message: error.message,
            details: error.details,
            hint: error.hint,
            code: error.code,
          })
          setUserOptions([])
          return
        }
        setUserOptions((data ?? []).map((user) => ({ username: user.username, fullName: user.full_name })))
      } catch (error: any) {
        console.error("Failed to load team members - network error:", {
          message: error?.message || "Unknown error",
          stack: error?.stack,
        })
        setUserOptions([])
      }
    }
    loadUsers()
  }, [canManageAssignments])

  const openCreateDialog = () => {
    setDialogOpen(true)
  }

  const closeDialog = () => {
    setDialogOpen(false)
    setFormSubmitting(false)
  }

  const getInitialValues = (): ClientFormValues => {
    return {
      ...defaultFormValues,
      businessType: businessTypes[0] ?? defaultFormValues.businessType,
      reportBy: canManageAssignments ? "" : currentUsername,
    }
  }

  const handleSubmit = async (values: ClientFormValues) => {
    setFormSubmitting(true)
    const assignedReportBy = values.reportBy.trim() || currentUsername
    if (!assignedReportBy) {
      toast({ title: "Select manager", description: "Please choose a report handler for this client.", variant: "destructive" })
      setFormSubmitting(false)
      return
    }

    const payload = {
      name: values.name.trim(),
      email: values.email.trim(),
      phone: values.phone.trim(),
      alt_phone: values.altPhone.trim(),
      address: values.address.trim(),
      gst_number: values.gstNumber.trim(),
      pan_number: values.panNumber.trim(),
      aadhar_number: values.aadharNumber.trim(),
      filing_type: values.filingType,
      business_type: values.businessType || businessTypes[0] || defaultFormValues.businessType,
      bank_name: values.bankName.trim(),
      mail_id: values.mailId?.trim() || "",
      mail_password: values.mailPassword || "",
      user_id: values.userId?.trim() || "",
      user_password: values.userPassword,
      managed_by: assignedReportBy,
      status: canManageAssignments ? values.status : "active",
    }

    const { error } = await supabase.from("clients").insert({
      ...payload,
      join_date: new Date().toISOString().split("T")[0],
    })
    if (error) {
      toast({ title: "Creation failed", description: error.message || "Unable to create client.", variant: "destructive" })
    } else {
      toast({ title: "Client added", description: `${values.name} added to directory.` })
      closeDialog()
      // The clients list will refresh automatically via Supabase subscriptions
    }
    setFormSubmitting(false)
  }

  const handleAddBusinessType = async (label: string) => {
    const result = await addBusinessType(label)
    if (result.success) {
      toast({ title: "Business type added", description: `${label.trim()} is now available.` })
      return { success: true }
    }
    return result
  }

  // Sync selectedFilingType with filterApi.filingType
  useEffect(() => {
    setSelectedFilingType(state.filterApi.filingType)
  }, [state.filterApi.filingType])

  if (!user) return null

  // Get overdue counts - Monthly and VAT use month view, Quarterly and Composition use year view
  const getOverdueCount = (filingType: "monthly" | "quarterly" | "vat" | "composition") => {
    // Month view for monthly and VAT
    if (filingType === "monthly" || filingType === "vat") {
      const selectedMonth = state.filterApi.month ?? new Date().getMonth() + 1
      if (filingType === "monthly") {
        return state.stats.monthlyOverdueByMonth?.[selectedMonth] || 0
      }
      if (filingType === "vat") {
        return state.stats.vatOverdueByMonth?.[selectedMonth] || 0
      }
    }
    
    // Year view for quarterly and composition
    if (filingType === "quarterly") {
      const q1 = state.stats.quarterlyOverdueByQuarter?.[1] || 0
      const q2 = state.stats.quarterlyOverdueByQuarter?.[2] || 0
      const q3 = state.stats.quarterlyOverdueByQuarter?.[3] || 0
      const q4 = state.stats.quarterlyOverdueByQuarter?.[4] || 0
      return q1 + q2 + q3 + q4
    }
    if (filingType === "composition") {
      const q1 = state.stats.compositionOverdueByQuarter?.[1] || 0
      const q2 = state.stats.compositionOverdueByQuarter?.[2] || 0
      const q3 = state.stats.compositionOverdueByQuarter?.[3] || 0
      const q4 = state.stats.compositionOverdueByQuarter?.[4] || 0
      return q1 + q2 + q3 + q4
    }
    
    return 0
  }

  // Get quarter breakdown for quarterly and composition (always year view)
  const getQuarterBreakdown = (filingType: "quarterly" | "composition") => {
    const overdueByQuarter = filingType === "quarterly" 
      ? state.stats.quarterlyOverdueByQuarter 
      : state.stats.compositionOverdueByQuarter
    
    return {
      q1: overdueByQuarter?.[1] || 0,
      q2: overdueByQuarter?.[2] || 0,
      q3: overdueByQuarter?.[3] || 0,
      q4: overdueByQuarter?.[4] || 0,
    }
  }

  // Helper function to get status level based on completion rate and overdue count
  const getStatusLevel = (completionRate: number, overdueCount: number): "healthy" | "warning" | "critical" => {
    if (completionRate >= 80 && overdueCount === 0) return "healthy"
    if (completionRate >= 50 && overdueCount <= 2) return "warning"
    return "critical"
  }

  // Helper function to format trend value
  const formatTrendValue = (trendPercentage: number) => {
    if (trendPercentage === 0) return null
    const isPositive = trendPercentage > 0
    const absValue = Math.abs(trendPercentage)
    return {
      value: absValue,
      isPositive,
      display: `${isPositive ? "+" : ""}${absValue}%`,
    }
  }

  // Get stats for a filing type
  const getFilingTypeStats = (filingType: "monthly" | "quarterly" | "vat" | "composition") => {
    const defaultStats = {
      completionRate: 0,
      pendingCount: 0,
      completedCount: 0,
      trendPercentage: 0,
      previousPeriodCount: 0,
    }
    switch (filingType) {
      case "monthly":
        return state.stats.monthlyStats ?? defaultStats
      case "quarterly":
        return state.stats.quarterlyStats ?? defaultStats
      case "vat":
        return state.stats.vatStats ?? defaultStats
      case "composition":
        return state.stats.compositionStats ?? defaultStats
    }
  }

  return (
    <div className="space-y-4 md:space-y-6">
      {/* KPI cards - Clickable to filter */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 md:gap-4">
        <KpiCard 
          label="Total Clients" 
          value={state.stats.total} 
          accent="bg-slate-500/10 text-slate-600 dark:text-slate-300" 
          Icon={UsersRound}
          onClick={() => {
            setSelectedFilingType("all")
            state.filterApi.setFilingType("all")
          }}
          isActive={selectedFilingType === "all"}
          completionRate={state.stats.overallCompletionRate ?? 0}
          trend={formatTrendValue(state.stats.overallTrendPercentage ?? 0)}
          pendingCount={(state.stats.monthlyStats?.pendingCount ?? 0) + (state.stats.quarterlyStats?.pendingCount ?? 0) + (state.stats.vatStats?.pendingCount ?? 0) + (state.stats.compositionStats?.pendingCount ?? 0)}
          completedCount={(state.stats.monthlyStats?.completedCount ?? 0) + (state.stats.quarterlyStats?.completedCount ?? 0) + (state.stats.vatStats?.completedCount ?? 0) + (state.stats.compositionStats?.completedCount ?? 0)}
          status={getStatusLevel(state.stats.overallCompletionRate ?? 0, getOverdueCount("monthly") + getOverdueCount("quarterly") + getOverdueCount("vat") + getOverdueCount("composition"))}
        />
        <KpiCard 
          label="Monthly Clients" 
          value={state.stats.monthly} 
          overdue={getOverdueCount("monthly")}
          accent="bg-blue-500/15 text-blue-600 dark:text-blue-400" 
          Icon={CalendarClock}
          onClick={() => {
            setSelectedFilingType("monthly")
            state.filterApi.setFilingType("monthly")
          }}
          isActive={selectedFilingType === "monthly"}
          completionRate={getFilingTypeStats("monthly").completionRate}
          trend={formatTrendValue(getFilingTypeStats("monthly").trendPercentage)}
          pendingCount={getFilingTypeStats("monthly").pendingCount}
          completedCount={getFilingTypeStats("monthly").completedCount}
          status={getStatusLevel(getFilingTypeStats("monthly").completionRate, getOverdueCount("monthly"))}
        />
        <KpiCard 
          label="Quarterly Clients" 
          value={state.stats.quarterly} 
          overdue={getOverdueCount("quarterly")}
          accent="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" 
          Icon={CalendarClock}
          onClick={() => {
            setSelectedFilingType("quarterly")
            state.filterApi.setFilingType("quarterly")
          }}
          isActive={selectedFilingType === "quarterly"}
          completionRate={getFilingTypeStats("quarterly").completionRate}
          trend={formatTrendValue(getFilingTypeStats("quarterly").trendPercentage)}
          pendingCount={getFilingTypeStats("quarterly").pendingCount}
          completedCount={getFilingTypeStats("quarterly").completedCount}
          status={getStatusLevel(getFilingTypeStats("quarterly").completionRate, getOverdueCount("quarterly"))}
        />
        <KpiCard 
          label="VAT Clients" 
          value={state.stats.vat} 
          overdue={getOverdueCount("vat")}
          accent="bg-red-500/15 text-red-600 dark:text-red-400" 
          Icon={DollarSign}
          onClick={() => {
            setSelectedFilingType("vat")
            state.filterApi.setFilingType("vat")
          }}
          isActive={selectedFilingType === "vat"}
          completionRate={getFilingTypeStats("vat").completionRate}
          trend={formatTrendValue(getFilingTypeStats("vat").trendPercentage)}
          pendingCount={getFilingTypeStats("vat").pendingCount}
          completedCount={getFilingTypeStats("vat").completedCount}
          status={getStatusLevel(getFilingTypeStats("vat").completionRate, getOverdueCount("vat"))}
        />
        <KpiCard 
          label="Composition Clients" 
          value={state.stats.composition} 
          overdue={getOverdueCount("composition")}
          accent="bg-amber-500/15 text-amber-600 dark:text-amber-400" 
          Icon={ClipboardList}
          onClick={() => {
            setSelectedFilingType("composition")
            state.filterApi.setFilingType("composition")
          }}
          isActive={selectedFilingType === "composition"}
          completionRate={getFilingTypeStats("composition").completionRate}
          trend={formatTrendValue(getFilingTypeStats("composition").trendPercentage)}
          pendingCount={getFilingTypeStats("composition").pendingCount}
          completedCount={getFilingTypeStats("composition").completedCount}
          status={getStatusLevel(getFilingTypeStats("composition").completionRate, getOverdueCount("composition"))}
        />
      </div>

      {/* Action Button */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-end gap-3 md:gap-4">
        <Button 
          onClick={openCreateDialog}
          size="default"
          className="w-full sm:w-auto whitespace-nowrap"
        >
          + Add Business Client
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-4 md:space-y-5 rounded-lg md:rounded-xl border border-border bg-card p-4 md:p-6 shadow-sm">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
          {/* Search Client */}
          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
            <Label htmlFor="client-search" className="text-sm font-medium text-foreground">
              Search
            </Label>
            <Input
              id="client-search"
              type="text"
              placeholder="Search by client name"
              value={state.filtersBar.search}
              onChange={(e) => state.filtersBar.setSearch(e.target.value)}
              className="h-10 border-border bg-background text-foreground hover:bg-muted/50 focus:outline-none focus:ring-1 focus:ring-primary/20"
            />
          </div>

          {/* Staff Filter */}
          {state.filterApi.isFounder && state.filterApi.setOwnerFilter && (
            <div className="flex flex-col gap-2">
              <Label htmlFor="owner-filter" className="text-sm font-medium text-foreground">Staff</Label>
              <Select
                value={state.filterApi.ownerFilter || "__all__"}
                onValueChange={(value) => state.filterApi.setOwnerFilter?.(value === "__all__" ? "" : value)}
              >
                <SelectTrigger className="h-10 w-full border-border bg-background text-foreground hover:bg-muted/50" aria-label="Filter by staff" title="Filter by staff">
                  <SelectValue placeholder="All staff" />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  <SelectItem value="__all__">All staff</SelectItem>
                  {state.filterApi.ownerOptions?.map((o) => (
                    <SelectItem key={o.value} value={o.value}>
                      {o.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Period Filter with Reset Button */}
          <div className="flex flex-col gap-2 sm:col-span-2 lg:col-span-1">
            <Label htmlFor="period-picker" className="text-sm font-medium text-foreground">
              Period
            </Label>
            <div className="flex gap-2 md:gap-3">
              <Popover open={periodPickerOpen} onOpenChange={setPeriodPickerOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="period-picker"
                    variant="outline"
                    size="default"
                    className="h-10 flex-1 justify-start text-left font-normal bg-background border-border text-foreground hover:bg-muted/50"
                  >
                    <CalendarIcon className="mr-2 h-4 w-4" />
                    <span className="truncate">{state.filterApi.currentPeriodLabel || "Select period"}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
                  <Calendar
                    mode="single"
                    selected={(() => {
                      const currentMonth = state.filterApi.month ?? new Date().getMonth() + 1
                      const currentYear = state.filterApi.year
                      return new Date(currentYear, currentMonth - 1, 1)
                    })()}
                    onSelect={(date) => {
                      if (date) {
                        const selectedMonth = date.getMonth() + 1
                        const selectedYear = date.getFullYear()
                        // Ensure year is at least 2023
                        if (selectedYear >= 2023) {
                          state.filterApi.setYear(selectedYear)
                          state.filterApi.setMonth?.(selectedMonth)
                          // For quarterly/composition, set quarter based on month
                          if (state.filterApi.filingType === "quarterly" || state.filterApi.filingType === "composition") {
                            const quarter = Math.floor((selectedMonth - 1) / 3) + 1
                            state.filterApi.setQuarter?.(quarter)
                          }
                          // Close the popover after selection
                          setPeriodPickerOpen(false)
                        }
                      }
                    }}
                    defaultMonth={(() => {
                      const currentMonth = state.filterApi.month ?? new Date().getMonth() + 1
                      const currentYear = state.filterApi.year
                      return new Date(currentYear, currentMonth - 1, 1)
                    })()}
                    captionLayout="dropdown"
                    fromYear={2023}
                    toYear={2032}
                    className="rounded-md border-0"
                  />
                  <div className="flex items-center justify-between p-3 border-t border-border">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        const currentYear = new Date().getFullYear()
                        state.filterApi.setYear(currentYear < 2023 ? 2023 : currentYear)
                        state.filterApi.setMonth?.(new Date().getMonth() + 1)
                        if (state.filterApi.setQuarter) {
                          const currentMonth = new Date().getMonth() + 1
                          const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1
                          state.filterApi.setQuarter(currentQuarter)
                        }
                        setPeriodPickerOpen(false)
                      }}
                    >
                      Today
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => setPeriodPickerOpen(false)}
                    >
                      Close
                    </Button>
                  </div>
                </PopoverContent>
              </Popover>
              <Button
                variant="outline"
                size="default"
                onClick={() => {
                  state.filtersBar.setSearch("")
                  const currentYear = new Date().getFullYear()
                  state.filterApi.setYear(currentYear < 2023 ? 2023 : currentYear)
                  state.filterApi.setMonth?.(new Date().getMonth() + 1)
                  if (state.filterApi.setOwnerFilter) {
                    state.filterApi.setOwnerFilter("")
                  }
                  setSelectedFilingType("all")
                  state.filterApi.setFilingType("all")
                }}
                className="h-10 whitespace-nowrap border-border bg-background text-foreground hover:bg-muted/50"
              >
                Reset filters
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Client list with period navigation */}
      <GSTClientList
        clients={(state.clients as any) ?? []}
        month={state.filterApi.month ?? new Date().getMonth() + 1}
        year={state.filterApi.year}
        onView={(c) => router.push(`/clients?id=${c.id}`)}
        statusByClient={state.statusByClient}
        onViewGst={(c) => router.push(`/dashboard/gst-task/client?id=${c.id}&year=${state.filterApi.year}`)}
        onEditGst={(c) => {
          // For quarterly/composition, use first month of the quarter
          // For monthly/VAT, use the current month
          const filingType = (c.filing_type || "monthly").toString().toLowerCase()
          const isQuarterly = filingType === "quarterly" || filingType === "composition"
          const editMonth = isQuarterly 
            ? ((state.filterApi.quarter ?? 1) - 1) * 3 + 1  // Q1=Jan(1), Q2=Apr(4), Q3=Jul(7), Q4=Oct(10)
            : (state.filterApi.month ?? new Date().getMonth() + 1)
          router.push(`/dashboard/gst-task/client?id=${c.id}&year=${state.filterApi.year}&month=${editMonth}&view=edit`)
        }}
        onStatusChange={async (clientId, field, value) => {
          // Wrap updateStatus to show error toasts for Tauri desktop app
          try {
            await state.updateStatus(clientId, field, value)
            // Only show success toast after update completes without error
            // The updateStatus function will throw if there's any issue
            toast({
              title: "Updated",
              description: `GST task field updated successfully`,
              duration: 2000,
            })
          } catch (error: any) {
            console.error("GST task update failed:", error)
            // Show error toast - this is visible in Tauri desktop app
            const errorMessage = error?.message || error?.details?.error?.message || "Failed to update GST task. Please check your internet connection and try again."
            toast({
              title: "Update failed",
              description: errorMessage,
              variant: "destructive",
              duration: 6000,
            })
          }
        }}
        currentPeriodLabel={state.filterApi.currentPeriodLabel}
        onPrevPeriod={state.filterApi.goToPrevPeriod}
        onNextPeriod={state.filterApi.goToNextPeriod}
      />

      {/* View action navigates to full client page with sidebar and navigation */}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-4xl bg-card border border-border">
          <DialogHeader>
            <DialogTitle>Register New Client</DialogTitle>
          </DialogHeader>
          <ClientForm
            mode="create"
            initialValues={getInitialValues()}
            submitting={formSubmitting}
            businessTypeOptions={businessTypes}
            onCancelAction={closeDialog}
            onSubmitAction={handleSubmit}
            canEditReportBy={canManageAssignments}
            currentUserName={currentUsername}
            canEditStatus={canManageAssignments}
            userOptions={userOptions}
            onCreateBusinessType={canManageAssignments ? handleAddBusinessType : undefined}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

function KpiCard({
  label,
  value,
  overdue,
  quarterBreakdown,
  accent,
  Icon,
  onClick,
  isActive,
  completionRate,
  trend,
  pendingCount,
  completedCount,
  status,
}: {
  label: string
  value: number
  overdue?: number
  quarterBreakdown?: { q1: number; q2: number; q3: number; q4: number } | null
  accent: string
  Icon: React.ComponentType<{ className?: string }>
  onClick?: () => void
  isActive?: boolean
  completionRate?: number
  trend?: { value: number; isPositive: boolean; display: string } | null
  pendingCount?: number
  completedCount?: number
  status?: "healthy" | "warning" | "critical"
}) {
  // Status badge colors
  const statusColors = {
    healthy: "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
    warning: "bg-amber-500/20 text-amber-600 dark:text-amber-400 border-amber-500/30",
    critical: "bg-red-500/20 text-red-600 dark:text-red-400 border-red-500/30",
  }

  const statusLabels = {
    healthy: "Healthy",
    warning: "Warning",
    critical: "Critical",
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-full overflow-hidden rounded-xl md:rounded-2xl border border-border/80 p-4 md:p-5 lg:p-6 text-left transition-shadow hover:shadow-md focus:outline-none focus-visible:ring-0 ${accent} ${isActive ? "ring-2 ring-primary/60" : ""}`}
    >
      <div className="relative z-10 space-y-3">
        {/* Header with label and status badge */}
        <div className="flex items-center justify-between">
          <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">{label}</div>
          {status && (
            <div className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${statusColors[status]}`}>
              {statusLabels[status]}
            </div>
          )}
        </div>

        {/* Main value with overdue */}
        <div className="flex items-baseline gap-2">
          <div className="text-2xl md:text-3xl font-semibold text-foreground">{value}</div>
          {overdue !== undefined && overdue > 0 && (
            <div className="text-base md:text-lg font-semibold text-red-600 dark:text-red-400">
              /{overdue}
            </div>
          )}
        </div>

        {/* Completion rate with progress bar */}
        {completionRate !== undefined && (
          <div className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground">Completion</span>
              <span className="font-semibold text-foreground">{completionRate}%</span>
            </div>
            <div className="h-1.5 w-full rounded-full bg-muted/50 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  completionRate >= 80
                    ? "bg-emerald-500"
                    : completionRate >= 50
                      ? "bg-amber-500"
                      : "bg-red-500"
                }`}
                style={{ width: `${completionRate}%` }}
              />
            </div>
          </div>
        )}

        {/* Trend indicator */}
        {trend && (
          <div className={`flex items-center gap-1 text-xs font-medium ${
            trend.isPositive
              ? "text-emerald-600 dark:text-emerald-400"
              : trend.value > 0
                ? "text-red-600 dark:text-red-400"
                : "text-muted-foreground"
          }`}>
            {trend.isPositive ? (
              <TrendingUp className="h-3 w-3" />
            ) : trend.value > 0 ? (
              <TrendingDown className="h-3 w-3" />
            ) : null}
            <span>{trend.display} vs previous period</span>
          </div>
        )}

        {/* Pending vs Completed breakdown */}
        {pendingCount !== undefined && completedCount !== undefined && (
          <div className="flex items-center gap-2 text-xs text-muted-foreground pt-1 border-t border-border/30">
            <span className="flex items-center gap-1">
              <span className="font-medium text-foreground">{completedCount}</span>
              <span>completed</span>
            </span>
            <span>•</span>
            <span className="flex items-center gap-1">
              <span className="font-medium text-foreground">{pendingCount}</span>
              <span>pending</span>
            </span>
          </div>
        )}

        {/* Quarter breakdown */}
        {quarterBreakdown && (
          <div className="mt-2 pt-2 border-t border-border/50">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Q1:</span>
                <span className={`font-semibold ${quarterBreakdown.q1 > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                  {quarterBreakdown.q1}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Q2:</span>
                <span className={`font-semibold ${quarterBreakdown.q2 > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                  {quarterBreakdown.q2}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Q3:</span>
                <span className={`font-semibold ${quarterBreakdown.q3 > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                  {quarterBreakdown.q3}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">Q4:</span>
                <span className={`font-semibold ${quarterBreakdown.q4 > 0 ? 'text-red-600 dark:text-red-400' : 'text-foreground'}`}>
                  {quarterBreakdown.q4}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
      <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
        <Icon className="h-16 w-16 md:h-20 md:w-20" />
      </span>
    </button>
  )
}


