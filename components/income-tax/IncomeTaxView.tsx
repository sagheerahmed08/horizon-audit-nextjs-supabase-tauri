"use client"

import React, { useEffect, useState, useCallback, useMemo, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Calendar } from "@/components/ui/calendar"
import { useIncomeTax } from "@/hooks/useIncomeTax"
import { IncomeTaxTable } from "./IncomeTaxTable"
import { IncomeTaxClientForm } from "./IncomeTaxClientForm"
import { useToast } from "@/hooks/use-toast"
import { 
  Edit2, 
  Eye, 
  Plus, 
  UsersRound, 
  CheckCircle, 
  XCircle, 
  Search,
  RotateCcw,
  CalendarIcon,
  ChevronLeft,
  ChevronRight,
  IndianRupee
} from "lucide-react"
import type { IncomeTaxClient } from "@/lib/income-tax/types"
import { generateFinancialYears, formatFinancialYear, parseFinancialYear } from "@/lib/income-tax/utils/date"
import { Skeleton } from "@/components/ui/skeleton"
import { formatCurrency } from "@/lib/invoices/utils"
import { cn } from "@/lib/utils"

export function IncomeTaxView() {
  const { toast } = useToast()
  const {
    loading,
    clients,
    saving,
    loadClients,
    createClient,
    updateClient,
    updateClientYear,
    getLatestYear,
    getCurrentFinancialYear,
  } = useIncomeTax()

  const [selectedYear, setSelectedYear] = useState<string>("")
  const [isEditMode, setIsEditMode] = useState(false)
  const [formOpen, setFormOpen] = useState(false)
  const [availableYears] = useState<string[]>(generateFinancialYears(2023))
  const [searchQuery, setSearchQuery] = useState("")
  const [paymentStatusFilter, setPaymentStatusFilter] = useState<"all" | "paid" | "not_paid">("all")
  const [calendarOpen, setCalendarOpen] = useState(false)
  const initializedRef = useRef(false)

  // Initialize year on mount
  useEffect(() => {
    if (initializedRef.current || availableYears.length === 0) return
    
    const initializeYear = async () => {
      initializedRef.current = true
      try {
        const latestYear = await getLatestYear()
        const yearToUse = availableYears.includes(latestYear) ? latestYear : availableYears[0]
        if (yearToUse) {
          setSelectedYear(yearToUse)
          await loadClients(yearToUse)
        }
      } catch (error) {
        console.error("Error initializing year:", error)
        if (availableYears.length > 0) {
          const yearToUse = availableYears[0]
          setSelectedYear(yearToUse)
          loadClients(yearToUse).catch(console.error)
        }
      }
    }
    
    initializeYear()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availableYears.length])

  const handleYearChange = useCallback(async (year: string) => {
    setSelectedYear(year)
    await loadClients(year)
  }, [loadClients])

  const handleAddClient = useCallback(async (client: IncomeTaxClient) => {
    await loadClients(selectedYear)
    setFormOpen(false)
  }, [loadClients, selectedYear])

  const handleUpdateClient = useCallback(
    async (clientId: number, field: string, value: any) => {
      try {
        await updateClient(clientId, { [field]: value })
        await loadClients(selectedYear)
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to update client",
          variant: "destructive",
        })
        throw error
      }
    },
    [updateClient, loadClients, selectedYear, toast],
  )

  const handleUpdateYear = useCallback(
    async (clientId: number, year: string, field: string, value: any) => {
      try {
        const updateValue = field === "fees" && value !== "" ? parseInt(value, 10) : value === "" ? null : value
        await updateClientYear(clientId, year, { [field]: updateValue })
        await loadClients(selectedYear)
      } catch (error: any) {
        toast({
          title: "Error",
          description: error.message || "Failed to update year data",
          variant: "destructive",
        })
        throw error
      }
    },
    [updateClientYear, loadClients, selectedYear, toast],
  )

  // Calculate stats from clients
  const stats = useMemo(() => {
    const total = clients.length
    const paid = clients.filter((c) => (c.yearData?.payment_status ?? "not_paid") === "paid").length
    const notPaid = clients.filter((c) => (c.yearData?.payment_status ?? "not_paid") === "not_paid").length
    
    // Calculate outstanding fees: sum of fees where payment_status is not paid (default)
    const outstanding = clients.reduce((sum, client) => {
      const status = client.yearData?.payment_status ?? "not_paid"
      const fees = client.yearData?.fees
      
      if (status === "not_paid" && fees !== null && fees !== undefined) {
        return sum + fees
      }
      return sum
    }, 0)
    
    return { total, paid, notPaid, outstanding }
  }, [clients])

  // Filter clients based on search and payment status
  const filteredClients = useMemo(() => {
    let result = clients

    // Filter by payment status
    if (paymentStatusFilter !== "all") {
      result = result.filter((client) => {
        const status = client.yearData?.payment_status ?? "not_paid"
        return status === paymentStatusFilter
      })
    }
    
    if (!searchQuery.trim()) return result
    
    const query = searchQuery.toLowerCase().trim()
    return result.filter((client) =>
      client.name.toLowerCase().includes(query) ||
      client.file_number.toLowerCase().includes(query) ||
      client.pan.toLowerCase().includes(query) ||
      client.father_name.toLowerCase().includes(query) ||
      client.ph_no.includes(query)
    )
  }, [clients, searchQuery, paymentStatusFilter])

  const handleResetFilters = () => {
    setSearchQuery("")
    setPaymentStatusFilter("all")
    const currentFY = getCurrentFinancialYear()
    if (currentFY !== selectedYear) {
      handleYearChange(currentFY)
    }
  }

  // Get the start year of the selected financial year for calendar display
  const selectedStartYear = selectedYear ? parseFinancialYear(selectedYear) : undefined
  // Convert financial year to date for calendar (using April 1st of start year)
  const calendarSelectedDate = selectedStartYear ? new Date(selectedStartYear, 3, 1) : undefined
  
  // Year navigation state
  const [displayYear, setDisplayYear] = useState<number>(
    selectedStartYear || new Date().getFullYear()
  )

  // Update display year when selected year changes
  useEffect(() => {
    if (selectedStartYear) {
      setDisplayYear(selectedStartYear)
    }
  }, [selectedStartYear])

  // Navigate to previous year
  const handlePreviousYear = () => {
    const newYear = displayYear - 1
    if (newYear >= 2023) {
      setDisplayYear(newYear)
      const fyString = formatFinancialYear(newYear)
      if (availableYears.includes(fyString)) {
        handleYearChange(fyString)
      }
    }
  }

  // Navigate to next year
  const handleNextYear = () => {
    const newYear = displayYear + 1
    const currentYear = parseFinancialYear(getCurrentFinancialYear()) || new Date().getFullYear()
    if (newYear <= currentYear) {
      setDisplayYear(newYear)
      const fyString = formatFinancialYear(newYear)
      if (availableYears.includes(fyString)) {
        handleYearChange(fyString)
      }
    }
  }

  // Handle direct year selection from dropdown
  const handleYearSelect = (yearStr: string) => {
    const year = parseFinancialYear(yearStr)
    if (year) {
      setDisplayYear(year)
      handleYearChange(yearStr)
      setCalendarOpen(false)
    }
  }

  return (
    <div className="space-y-6 animate-in fade-in-50 duration-500">
      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
        <KpiCard
          label="Total Clients"
          value={stats.total}
          icon={UsersRound}
          accent="bg-slate-500/15 text-slate-600 dark:text-slate-300"
          onClick={() => setPaymentStatusFilter("all")}
          isActive={paymentStatusFilter === "all"}
        />
        <KpiCard
          label="Paid"
          value={stats.paid}
          icon={CheckCircle}
          accent="bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
          onClick={() => setPaymentStatusFilter("paid")}
          isActive={paymentStatusFilter === "paid"}
        />
        <KpiCard
          label="Not Paid"
          value={stats.notPaid}
          icon={XCircle}
          accent="bg-red-500/15 text-red-600 dark:text-red-400"
          onClick={() => setPaymentStatusFilter("not_paid")}
          isActive={paymentStatusFilter === "not_paid"}
        />
        <KpiCard
          label="Outstanding (fee)"
          value={formatCurrency(stats.outstanding)}
          icon={IndianRupee}
          accent="bg-amber-500/15 text-amber-600 dark:text-amber-400"
          onClick={() => setPaymentStatusFilter("not_paid")}
          isActive={paymentStatusFilter === "not_paid"}
        />
      </div>

      {/* Year Navigation and Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Label htmlFor="year-picker" className="text-sm font-medium text-foreground whitespace-nowrap">
            Financial Year:
          </Label>
          <Popover open={calendarOpen} onOpenChange={setCalendarOpen}>
            <PopoverTrigger asChild>
              <Button
                id="year-picker"
                variant="outline"
                size="default"
                className="h-10 w-[140px] justify-start text-left font-normal bg-background border-border text-foreground hover:bg-muted/50"
              >
                <CalendarIcon className="mr-2 h-4 w-4" />
                <span className="truncate">{selectedYear || "Select year"}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0 bg-card border-border" align="start">
              <div className="p-4">
                <div className="mb-3">
                  <label className="text-sm font-medium text-foreground mb-3 block">Select Financial Year</label>
                  <div className="flex items-center justify-center gap-2">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={handlePreviousYear}
                      disabled={displayYear <= 2023}
                    >
                      <ChevronLeft className="h-4 w-4" />
                    </Button>
                    <Select
                      value={selectedYear || ""}
                      onValueChange={handleYearSelect}
                    >
                      <SelectTrigger className="h-8 w-[140px] bg-background border-border">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border-border">
                        {availableYears.map((year) => (
                          <SelectItem key={year} value={year}>
                            {year}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-8 w-8"
                      onClick={handleNextYear}
                      disabled={displayYear >= (parseFinancialYear(getCurrentFinancialYear()) || new Date().getFullYear())}
                    >
                      <ChevronRight className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-border">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => {
                      const currentFY = getCurrentFinancialYear()
                      handleYearChange(currentFY)
                      setCalendarOpen(false)
                    }}
                  >
                    Current FY
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 text-xs"
                    onClick={() => setCalendarOpen(false)}
                  >
                    Close
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant={isEditMode ? "default" : "outline"}
            size="sm"
            onClick={() => setIsEditMode(!isEditMode)}
            className="bg-background/80 backdrop-blur-sm border-border/60 hover:bg-muted/50 transition-all shadow-sm"
          >
            {isEditMode ? (
              <>
                <Eye className="h-4 w-4 mr-2" />
                View Mode
              </>
            ) : (
              <>
                <Edit2 className="h-4 w-4 mr-2" />
                Edit
              </>
            )}
          </Button>
          <Button 
            size="sm" 
            onClick={() => setFormOpen(true)}
            className="bg-primary hover:bg-primary/90 shadow-lg shadow-primary/20 transition-all"
          >
            <Plus className="h-4 w-4 mr-2" />
            Add Client
          </Button>
        </div>
      </div>

      {/* Premium Filter Section */}
      <div className="rounded-xl border border-border/60 bg-card/80 backdrop-blur-md p-5 shadow-xl shadow-black/5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="flex flex-col gap-2">
            <Label htmlFor="client-search" className="text-sm font-semibold text-foreground/90">
              Search Client
            </Label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                id="client-search"
                type="text"
                placeholder="Search by name, file number, PAN..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 pl-9 bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all"
              />
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="payment-status-filter" className="text-sm font-semibold text-foreground/90">
              Payment Status
            </Label>
            <Select
              value={paymentStatusFilter}
              onValueChange={(value: "all" | "paid" | "not_paid") => setPaymentStatusFilter(value)}
            >
              <SelectTrigger id="payment-status-filter" className="h-10 bg-background/80 backdrop-blur-sm border-border/60 focus:ring-2 focus:ring-primary/30 transition-all">
                <SelectValue placeholder="All Statuses" />
              </SelectTrigger>
              <SelectContent className="bg-card border-border">
                <SelectItem value="all">All Statuses</SelectItem>
                <SelectItem value="paid">Paid</SelectItem>
                <SelectItem value="not_paid">Not Paid</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex flex-col gap-2">
            <Label className="text-sm font-semibold text-foreground/90 opacity-0">Actions</Label>
            <Button
              variant="outline"
              size="default"
              onClick={handleResetFilters}
              className="h-10 bg-background/80 backdrop-blur-sm border-border/60 hover:bg-muted/50 transition-all"
            >
              <RotateCcw className="h-4 w-4 mr-2" />
              Reset Filters
            </Button>
          </div>
          <div className="mt-4 text-sm text-muted-foreground">
          Showing {filteredClients.length} of {clients.length} clients
        </div>
        </div>
      </div>

      {/* Premium Table */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-xl bg-muted/30" />
          ))}
        </div>
      ) : (
        <IncomeTaxTable
          clients={filteredClients}
          isEditMode={isEditMode}
          savingKey={saving}
          year={selectedYear}
          onUpdateClient={handleUpdateClient}
          onUpdateYear={handleUpdateYear}
        />
      )}

      {/* Add Client Form */}
      <IncomeTaxClientForm
        open={formOpen}
        onOpenChange={setFormOpen}
        onSuccess={handleAddClient}
        createClient={createClient}
      />
    </div>
  )
}

// KPI Card Component
interface KpiCardProps {
  label: string
  value: number | string
  icon: React.ComponentType<{ className?: string }>
  accent: string
  onClick?: () => void
  isActive?: boolean
}

function KpiCard({
  label,
  value,
  icon: Icon,
  accent,
  onClick,
  isActive,
}: KpiCardProps) {
  return (
    <div 
      onClick={onClick}
      className={cn(
        "relative w-full overflow-hidden rounded-xl md:rounded-2xl border border-border/80 p-4 md:p-5 lg:p-6 text-left transition-all hover:shadow-md",
        accent,
        onClick && "cursor-pointer hover:scale-[1.02] active:scale-[0.98]",
        isActive && "ring-2 ring-primary"
      )}
    >
      <div className="relative z-10">
        <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">{label}</div>
        <div className="mt-2 text-2xl md:text-3xl font-semibold text-foreground">{value}</div>
      </div>
      <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
        <Icon className="h-16 w-16 md:h-20 md:w-20" />
      </span>
    </div>
  )
}
  