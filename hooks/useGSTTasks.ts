"use client"

import { useAuth } from "@/lib/auth-context"
import { supabase } from "@/lib/supabase"
import { useCallback, useEffect, useMemo, useState, useRef } from "react"
import type { FilingType } from "@/components/gst/GSTTaskFilters"
import type { GSTTaskRow } from "@/components/gst/GSTTaskTable"
import { normalizeValue } from "@/lib/tasks/utils"

type UserLike = { role?: string | null; username?: string | null; full_name?: string | null }

export function useGSTTasks(user?: UserLike | null) {
  const isFounder = user?.role === "founder"

  const [loading, setLoading] = useState(true)
  const [filingType, setFilingType] = useState<FilingType>("all")
  const [year, setYear] = useState<number>(() => {
    const currentYear = new Date().getFullYear()
    // Default to 2023 if current year is before 2023, otherwise use current year
    return currentYear < 2023 ? 2023 : currentYear
  })
  const [month, setMonth] = useState<number | null>(new Date().getMonth() + 1)
  const [quarter, setQuarter] = useState<number | null>(null)
  const [ownerFilter, setOwnerFilter] = useState<string>("")
  const [rows, setRows] = useState<GSTTaskRow[]>([])
  const [savingKey, setSavingKey] = useState<string | null>(null)
  const [ownerOptions, setOwnerOptions] = useState<Array<{ value: string; label: string }>>([])
  const [clientsState, setClientsState] = useState<Array<any>>([])
  const [search, setSearch] = useState<string>("")
  const isNavigatingPeriod = useRef(false)

  // ensure correct period pairing
  useEffect(() => {
    if (filingType === "all") {
      // For "all", default to monthly view
      if (!month) setMonth(new Date().getMonth() + 1)
      setQuarter(null)
    } else if (filingType === "monthly" || filingType === "vat") {
      if (!month) setMonth(new Date().getMonth() + 1)
      setQuarter(null)
    } else if (filingType === "quarterly" || filingType === "composition") {
      // For quarterly/composition, set quarter based on current month
      const currentMonth = new Date().getMonth() + 1
      const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1
      if (!quarter) setQuarter(currentQuarter)
      setMonth(null)
    }
  }, [filingType])

  const load = useCallback(async (silent = false) => {
    if (!user) return
    if (!silent) setLoading(true)

    // Build clients query with role scoping
    let clientsQuery = supabase
      .from("clients")
      .select("id,name,managed_by,filing_type,mail_id,phone,gst_number,pan_number,aadhar_number,business_type")

    if (!isFounder) {
      const meUser = (user.username || "").trim()
      const meFull = (user.full_name || "").trim()
      clientsQuery = clientsQuery.or(
        `managed_by.eq.${meUser},managed_by.eq.${meFull}`,
      )
    } else if (ownerFilter) {
      clientsQuery = clientsQuery.eq("managed_by", ownerFilter)
    }

    const [clientsRes, ownersRes] = await Promise.all([
      clientsQuery.order("name", { ascending: true }),
      supabase.from("users").select("username,full_name,role"),
    ])

    const clients = clientsRes.data ?? []
    setClientsState(clients as any)
    const owners = (ownersRes.data ?? []).filter((u) => u.role !== "intern" || true)
    if (isFounder) {
      setOwnerOptions(
        owners.map((u) => ({
          value: u.username,
          label: u.full_name?.trim() || u.username,
        })),
      )
    }

    // Determine requested periods for matrix view: single selected month or all quarters
    const monthsForMatrix =
      filingType === "monthly" || filingType === "vat" || filingType === "all"
        ? [month ?? 1]
        : null

    // Load existing gst_tasks for the selected period(s)
    let tasksQuery = supabase
      .from("gst_tasks")
      .select(
        "client_id,filing_type,year,period_month,period_quarter,bill_received,bill_received_nil,bill_entered,bill_entered_nil,submitted,gst3b,gstr1,gst_fee_paid,gst_fee_paid_date",
      )
      .eq("year", year)

    // Only filter by filing_type if not "all"
    // Use case-insensitive matching by using ilike
    if (filingType !== "all") {
      tasksQuery = tasksQuery.ilike("filing_type", filingType)
    }

    if (filingType === "all") {
      // When showing "all", load both monthly and quarterly tasks
      const currentMonth = month ?? 1
      const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1

      // Load tasks where (period_month = currentMonth) OR (period_quarter = currentQuarter)
      tasksQuery = tasksQuery.or(`period_month.eq.${currentMonth},period_quarter.eq.${currentQuarter}`)
    } else if (filingType === "monthly" || filingType === "vat") {
      // For monthly/VAT, filter by current month
      if (monthsForMatrix) {
        tasksQuery = tasksQuery.in("period_month", monthsForMatrix)
      }
    } else if (filingType === "quarterly" || filingType === "composition") {
      // For quarterly/composition, load current quarter only
      const currentQuarter = quarter ?? Math.floor(((month ?? 1) - 1) / 3) + 1
      tasksQuery = tasksQuery.eq("period_quarter", currentQuarter)
    }

    // Load all tasks for the selected year for stats calculation (not filtered by period)
    const allTasksQuery = supabase
      .from("gst_tasks")
      .select(
        "client_id,filing_type,year,period_month,period_quarter,bill_received,bill_received_nil,bill_entered,bill_entered_nil,submitted,gst3b,gstr1,gst_fee_paid,gst_fee_paid_date",
      )
      .eq("year", year)

    // Load previous period tasks for trend calculation
    const previousYear = year - 1
    const previousTasksQuery = supabase
      .from("gst_tasks")
      .select(
        "client_id,filing_type,year,period_month,period_quarter,bill_received,bill_received_nil,bill_entered,bill_entered_nil,submitted,gst3b,gstr1",
      )
      .eq("year", previousYear)

    const [tasksRes, allTasksRes, previousTasksRes] = await Promise.all([
      tasksQuery,
      allTasksQuery,
      previousTasksQuery,
    ])

    const tasks = tasksRes.data ?? []
    const allTasks = allTasksRes.data ?? []
    const previousTasks = previousTasksRes.data ?? []
    setAllTasksForYear(allTasks as any)
    setPreviousYearTasks(previousTasks as any)

    // Build a nested map: client -> periodKey -> task
    const taskMap = new Map<number, Map<string, typeof tasks[number]>>()
    tasks.forEach((t) => {
      const key =
        filingType === "monthly" || filingType === "vat" || filingType === "all"
          ? `m-${t.period_month}`
          : `q-${t.period_quarter}`
      if (!taskMap.has(t.client_id)) taskMap.set(t.client_id, new Map())
      taskMap.get(t.client_id)!.set(key, t)
    })

    const merged: GSTTaskRow[] = clients.map((c) => {
      const rowMap = taskMap.get(c.id) || new Map()
      const pick = (k?: string) => (k && rowMap.get(k)) || undefined
      const baseTask =
        (monthsForMatrix
          ? pick(`m-${monthsForMatrix[0]}`)
          : pick("q-1")) || (Array.from(rowMap.values())[0] as any)

      return {
        client_id: c.id,
        client_name: c.name,
        bill_received_nil: baseTask?.bill_received_nil || false,
        bill_received: baseTask?.bill_received ? baseTask.bill_received.slice(0, 16) : null,
        bill_entered_nil: baseTask?.bill_entered_nil || false,
        bill_entered: baseTask?.bill_entered ? baseTask.bill_entered.slice(0, 16) : null,
        submitted: (baseTask?.submitted as any) || null,
        gst3b: (baseTask?.gst3b as any) || null,
        gstr1: (baseTask?.gstr1 as any) || null,
      }
    })

    setRows(merged)

    // Build status map for client list for the currently selected period
    const status = new Map<number, { submitted?: string | null; gst3b?: string | null; gstr1?: string | null; bill_received?: string | null; bill_entered?: string | null; gst_fee_paid?: string | null }>()

    // Use the actual quarter state for quarterly/composition matching
    const currentQuarter = quarter ?? Math.floor(((month ?? 1) - 1) / 3) + 1

    tasks.forEach((t) => {
      // Match based on the TASK's filing type, not the current filter
      const taskFilingType = (t.filing_type || "monthly").toString().toLowerCase()
      const isTaskMonthly = taskFilingType === "monthly" || taskFilingType === "vat"
      const isTaskQuarterly = taskFilingType === "quarterly" || taskFilingType === "composition"

      let match = false
      if (isTaskMonthly) {
        match = t.period_month === (month ?? 1)
      } else if (isTaskQuarterly) {
        match = t.period_quarter === currentQuarter
      }

      if (match) {
        status.set(t.client_id, {
          submitted: t.submitted as any,
          gst3b: t.gst3b as any,
          gstr1: t.gstr1 as any,
          bill_received: t.bill_received as any,
          bill_entered: t.bill_entered as any,
          gst_fee_paid: t.gst_fee_paid as any
        })
      }
    })

    console.log("Status map built:", {
      filingType,
      quarter,
      month,
      currentQuarter,
      tasksCount: tasks.length,
      statusCount: status.size,
      tasks: tasks.map(t => ({ client_id: t.client_id, filing_type: t.filing_type, period_quarter: t.period_quarter, period_month: t.period_month }))
    })

    setStatusByClient(status)
    if (!silent) setLoading(false)
  }, [user, isFounder, filingType, year, month, quarter, ownerFilter])

  useEffect(() => {
    // Use silent loading if we're navigating periods
    load(isNavigatingPeriod.current)
    // Reset the flag after loading
    if (isNavigatingPeriod.current) {
      isNavigatingPeriod.current = false
    }
  }, [load])

  const saveField = useCallback(
    async (clientId: number, field: keyof GSTTaskRow, value: any) => {
      if (!user) return
      if (filingType === "all") {
        // Cannot save when "all" is selected - need specific filing type
        console.warn("Cannot save when 'all' filing type is selected")
        return
      }
      setSavingKey(String(clientId))

      const payload: any = {
        client_id: clientId,
        filing_type: filingType,
        year,
        period_month: month,
        period_quarter: quarter,
      }

      if (field === "bill_received_nil") {
        payload.bill_received_nil = Boolean(value)
        if (payload.bill_received_nil) payload.bill_received = null
      } else if (field === "bill_entered_nil") {
        payload.bill_entered_nil = Boolean(value)
        if (payload.bill_entered_nil) payload.bill_entered = null
      } else if (field === "bill_received") {
        payload.bill_received = value ? new Date(value).toISOString() : null
        payload.bill_received_nil = false
      } else if (field === "bill_entered") {
        payload.bill_entered = value ? new Date(value).toISOString() : null
        payload.bill_entered_nil = false
      } else if (field === "submitted") {
        payload.submitted = value || null
      } else if (field === "gst3b") {
        payload.gst3b = value || null
      } else if (field === "gstr1") {
        payload.gstr1 = value || null
      }

      const { error } = await supabase
        .from("gst_tasks")
        .upsert(payload, { onConflict: "client_id,filing_type,year,period_month,period_quarter" })

      if (error) {
        console.error("Failed to save GST task:", error)
      } else {
        // update local row
        setRows((prev) =>
          prev.map((r) => (r.client_id === clientId ? ({ ...r, [field]: value } as GSTTaskRow) : r)),
        )
      }
      setSavingKey(null)
    },
    [user, filingType, year, month, quarter],
  )

  const [statusByClient, setStatusByClient] = useState<
    Map<number, { submitted?: string | null; gst3b?: string | null; gstr1?: string | null; bill_received?: string | null; bill_entered?: string | null; bill_received_nil?: boolean; bill_entered_nil?: boolean; gst_fee_paid?: string | null }>
  >(new Map())

  // Store all tasks for the year for stats calculation
  const [allTasksForYear, setAllTasksForYear] = useState<Array<{
    client_id: number
    filing_type: string
    period_month: number | null
    period_quarter: number | null
    bill_received: string | null
    bill_received_nil: boolean | null
    bill_entered: string | null
    bill_entered_nil: boolean | null
    submitted: string | null
    gst3b: string | null
    gstr1: string | null
  }>>([])

  // Store previous year tasks for trend calculation
  const [previousYearTasks, setPreviousYearTasks] = useState<Array<{
    client_id: number
    filing_type: string
    period_month: number | null
    period_quarter: number | null
    bill_received: string | null
    bill_received_nil: boolean | null
    bill_entered: string | null
    bill_entered_nil: boolean | null
    submitted: string | null
    gst3b: string | null
    gstr1: string | null
  }>>([])

  // Update status from client list
  const updateStatus = useCallback(
    async (clientId: number, field: "submitted" | "gst3b" | "gstr1" | "bill_received" | "bill_entered" | "gst_fee_paid", value: string | null) => {
      if (!user) return

      // Optimistically update UI first
      setStatusByClient((prev) => {
        const newMap = new Map(prev)
        const current = newMap.get(clientId) || {}
        newMap.set(clientId, { ...current, [field]: value || null })
        return newMap
      })

      // Get client to determine filing type
      const client = clientsState.find((c) => c.id === clientId)
      if (!client) return

      const clientFilingType = (client.filing_type || "monthly").toString().toLowerCase()
      const isMonthlyLike = clientFilingType === "monthly" || clientFilingType === "vat"
      const isQuarterLike = clientFilingType === "quarterly" || clientFilingType === "composition"

      const currentMonth = month ?? new Date().getMonth() + 1
      const currentQuarter = isQuarterLike ? Math.floor((currentMonth - 1) / 3) + 1 : null

      const payload: any = {
        client_id: clientId,
        filing_type: clientFilingType,
        year,
        period_month: isMonthlyLike ? currentMonth : null,
        period_quarter: currentQuarter,
      }

      // Handle date fields specially - convert to ISO string
      if (field === "bill_received" || field === "bill_entered") {
        payload[field] = value ? new Date(value).toISOString() : null
      } else if (field === "gst_fee_paid") {
        payload.gst_fee_paid = value || null
        // Set gst_fee_paid_date when paid, clear when not paid or null
        payload.gst_fee_paid_date = value === "paid" ? new Date().toISOString() : null
      } else {
        payload[field] = value || null
      }

      // Check if record exists
      // Note: Use .is() for NULL values, .eq() for non-null values
      let matchQuery = supabase
        .from("gst_tasks")
        .select("id")
        .eq("client_id", clientId)
        .eq("filing_type", clientFilingType)
        .eq("year", year)

      // Handle NULL properly: use .is() for null, .eq() for values
      if (payload.period_month === null) {
        matchQuery = matchQuery.is("period_month", null)
      } else {
        matchQuery = matchQuery.eq("period_month", payload.period_month)
      }

      if (payload.period_quarter === null) {
        matchQuery = matchQuery.is("period_quarter", null)
      } else {
        matchQuery = matchQuery.eq("period_quarter", payload.period_quarter)
      }

      const existing = await matchQuery.maybeSingle()

      // Note: maybeSingle() can return various error states including PGRST116 (not found)
      // which is expected when no record exists. We ignore all errors here and proceed
      // with insert/update logic. If there's a real error, it will be caught during
      // the actual insert/update operation below.

      let result: any = null
      if (existing.data?.id) {
        result = await supabase.from("gst_tasks").update({ [field]: value || null }).eq("id", existing.data.id)
      } else {
        result = await supabase.from("gst_tasks").insert(payload)
      }

      // Check if there was a real error (with message or code)
      const hasRealError = result.error && (result.error.message || result.error.code)

      if (hasRealError) {
        console.error("Failed to update GST task:", result.error)
        // Reload to get the correct state from database
        await load()
        return
      }

      // Reload data to ensure all tabs are in sync
      await load(true)
    },
    [user, clientsState, year, month, quarter, load],
  )

  // Save for a specific period (matrix)
  const saveForPeriod = useCallback(
    async (clientId: number, periodKind: "month" | "quarter", periodValue: number, field: keyof GSTTaskRow, value: any) => {
      if (!user) return
      if (filingType === "all") {
        // Cannot save when "all" is selected - need specific filing type
        console.warn("Cannot save when 'all' filing type is selected")
        return
      }
      setSavingKey(`${clientId}-${periodKind}-${periodValue}`)

      const payload: any = {
        client_id: clientId,
        filing_type: filingType,
        year,
        period_month: periodKind === "month" ? periodValue : null,
        period_quarter: periodKind === "quarter" ? periodValue : null,
      }

      if (field === "bill_received_nil") {
        payload.bill_received_nil = Boolean(value)
        if (payload.bill_received_nil) payload.bill_received = null
      } else if (field === "bill_entered_nil") {
        payload.bill_entered_nil = Boolean(value)
        if (payload.bill_entered_nil) payload.bill_entered = null
      } else if (field === "bill_received") {
        payload.bill_received = value ? new Date(value).toISOString() : null
        payload.bill_received_nil = false
      } else if (field === "bill_entered") {
        payload.bill_entered = value ? new Date(value).toISOString() : null
        payload.bill_entered_nil = false
      } else if (field === "submitted") {
        payload.submitted = value || null
      } else if (field === "gst3b") {
        payload.gst3b = value || null
      } else if (field === "gstr1") {
        payload.gstr1 = value || null
      }

      // Check if record exists - use proper NULL handling
      let matchQuery = supabase
        .from("gst_tasks")
        .select("id")
        .eq("client_id", clientId)
        .eq("filing_type", filingType)
        .eq("year", year)

      if (payload.period_month === null) {
        matchQuery = matchQuery.is("period_month", null)
      } else {
        matchQuery = matchQuery.eq("period_month", payload.period_month)
      }

      if (payload.period_quarter === null) {
        matchQuery = matchQuery.is("period_quarter", null)
      } else {
        matchQuery = matchQuery.eq("period_quarter", payload.period_quarter)
      }

      const existing = await matchQuery.maybeSingle()

      let error: any = null
      if (existing.data?.id) {
        const res = await supabase.from("gst_tasks").update(payload).eq("id", existing.data.id)
        error = res.error
      } else {
        const res = await supabase.from("gst_tasks").insert(payload)
        error = res.error
      }

      // Only log real errors (with message or code)
      if (error && (error.message || error.code)) {
        console.error("Failed to save GST task:", error)
      }

      setSavingKey(null)
      await load(true)
    },
    [user, filingType, year, load],
  )

  const tableApi = useMemo(
    () => {
      // filter rows by search and status
      let filtered = rows
      if (search.trim()) {
        const q = search.toLowerCase()
        filtered = filtered.filter((r) => r.client_name.toLowerCase().includes(q))
      }
      return {
        rows: filtered,
        savingKey,
        onChange: saveField,
      }
    },
    [rows, savingKey, saveField, search],
  )

  // Filter clients based on all filters (filing type, search)
  const filteredClients = useMemo((): typeof clientsState => {
    let filtered = [...clientsState]

    // Filter by filing type (when not "all")
    if (filingType !== "all") {
      filtered = filtered.filter((c) => {
        const clientFilingType = (c.filing_type || "").toLowerCase()
        return clientFilingType === filingType.toLowerCase()
      })
    }

    // Filter by search (name, email, phone)
    if (search.trim()) {
      const q = search.toLowerCase()
      filtered = filtered.filter((c) => {
        const name = (c.name || "").toLowerCase()
        const email = (c.mail_id || "").toLowerCase()
        const phone = (c.phone || "").toLowerCase()
        return name.includes(q) || email.includes(q) || phone.includes(q)
      })
    }

    return filtered
  }, [clientsState, filingType, search, statusByClient])

  const stats = useMemo(() => {
    // Calculate stats based on all clients (not filtered by search/filing type for KPI)
    let total = clientsState.length
    let monthly = 0
    let quarterly = 0
    let vat = 0
    let composition = 0

    // Overdue counts per month (1-12) for monthly/VAT
    const monthlyOverdueByMonth: Record<number, number> = {}
    const vatOverdueByMonth: Record<number, number> = {}

    // Overdue counts per quarter (1-4) for quarterly/composition
    const quarterlyOverdueByQuarter: Record<number, number> = {}
    const compositionOverdueByQuarter: Record<number, number> = {}

    // Initialize overdue maps
    for (let m = 1; m <= 12; m++) {
      monthlyOverdueByMonth[m] = 0
      vatOverdueByMonth[m] = 0
    }
    for (let q = 1; q <= 4; q++) {
      quarterlyOverdueByQuarter[q] = 0
      compositionOverdueByQuarter[q] = 0
    }

    const currentDate = new Date()
    const currentYear = currentDate.getFullYear()
    const currentMonth = currentDate.getMonth() + 1
    const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1

    // Helper function to check if all fields are filled
    const isAllFieldsFilled = (task: typeof allTasksForYear[0] | null) => {
      if (!task) return false
      const hasSubmitted = Boolean(task.submitted)
      const hasGst3b = Boolean(task.gst3b)
      const hasGstr1 = Boolean(task.gstr1)
      const hasBillReceived = Boolean(task.bill_received) || Boolean(task.bill_received_nil)
      const hasBillEntered = Boolean(task.bill_entered) || Boolean(task.bill_entered_nil)
      return hasSubmitted && hasGst3b && hasGstr1 && hasBillReceived && hasBillEntered
    }

    // Helper function to check if a period is overdue
    const isPeriodOverdue = (period: number, isQuarterly: boolean, allFilled: boolean) => {
      if (year < currentYear) {
        // Past year - all periods are overdue if not filled
        return !allFilled
      } else if (year > currentYear) {
        // Future year - no periods are overdue
        return false
      } else {
        // Current year
        if (isQuarterly) {
          // For quarters, check if period is before or equal to current quarter
          return period <= currentQuarter && !allFilled
        } else {
          // For months, check if period is before or equal to current month
          return period <= currentMonth && !allFilled
        }
      }
    }

    // Count clients by filing type
    clientsState.forEach((c) => {
      const clientFilingType = (c.filing_type || "monthly").toString().toLowerCase()
      if (clientFilingType === "monthly") {
        monthly++
      } else if (clientFilingType === "quarterly") {
        quarterly++
      } else if (clientFilingType === "vat") {
        vat++
      } else if (clientFilingType === "composition") {
        composition++
      }
    })

    // Calculate overdue counts by checking all tasks for each client
    clientsState.forEach((c) => {
      const clientFilingType = (c.filing_type || "monthly").toString().toLowerCase()
      const isMonthlyLike = clientFilingType === "monthly" || clientFilingType === "vat"
      const isQuarterlyLike = clientFilingType === "quarterly" || clientFilingType === "composition"

      // Get all tasks for this client in the selected year
      const clientTasks = allTasksForYear.filter(t => t.client_id === c.id)

      if (isMonthlyLike) {
        // For monthly/VAT, check each month (1-12)
        for (let m = 1; m <= 12; m++) {
          const monthTask = clientTasks.find(t =>
            t.period_month === m &&
            (t.filing_type?.toLowerCase() === clientFilingType)
          )
          const allFilled = isAllFieldsFilled(monthTask || null)
          const overdue = isPeriodOverdue(m, false, allFilled)

          if (overdue) {
            if (clientFilingType === "monthly") {
              monthlyOverdueByMonth[m]++
            } else if (clientFilingType === "vat") {
              vatOverdueByMonth[m]++
            }
          }
        }
      } else if (isQuarterlyLike) {
        // For quarterly/composition, check each quarter (1-4)
        for (let q = 1; q <= 4; q++) {
          const quarterTask = clientTasks.find(t =>
            t.period_quarter === q &&
            (t.filing_type?.toLowerCase() === clientFilingType)
          )
          const allFilled = isAllFieldsFilled(quarterTask || null)
          const overdue = isPeriodOverdue(q, true, allFilled)

          if (overdue) {
            if (clientFilingType === "quarterly") {
              quarterlyOverdueByQuarter[q]++
            } else if (clientFilingType === "composition") {
              compositionOverdueByQuarter[q]++
            }
          }
        }
      }
    })

    // Helper function to check if task is completed
    const isTaskCompleted = (task: typeof allTasksForYear[0] | null) => {
      if (!task) return false
      return isAllFieldsFilled(task)
    }

    // Calculate completion rates and trends for each filing type
    const calculateFilingTypeStats = (
      filingTypeKey: "monthly" | "quarterly" | "vat" | "composition",
      clientCount: number
    ) => {
      if (clientCount === 0) {
        return {
          completionRate: 0,
          pendingCount: 0,
          completedCount: 0,
          trendPercentage: 0,
          previousPeriodCount: 0,
        }
      }

      const isQuarterly = filingTypeKey === "quarterly" || filingTypeKey === "composition"
      const totalPeriods = isQuarterly ? 4 : 12
      let totalTasks = 0
      let completedTasks = 0

      // Count tasks for current year
      clientsState.forEach((c) => {
        const clientFilingType = (c.filing_type || "monthly").toString().toLowerCase()
        if (clientFilingType !== filingTypeKey) return

        const clientTasks = allTasksForYear.filter(
          (t) => t.client_id === c.id && t.filing_type?.toLowerCase() === filingTypeKey
        )

        for (let period = 1; period <= totalPeriods; period++) {
          const task = clientTasks.find(
            (t) => (isQuarterly ? t.period_quarter === period : t.period_month === period)
          )
          totalTasks++
          if (isTaskCompleted(task || null)) {
            completedTasks++
          }
        }
      })

      // Calculate previous period count for trend
      let previousPeriodCount = 0
      if (previousYearTasks.length > 0) {
        clientsState.forEach((c) => {
          const clientFilingType = (c.filing_type || "monthly").toString().toLowerCase()
          if (clientFilingType !== filingTypeKey) return

          const prevClientTasks = previousYearTasks.filter(
            (t) => t.client_id === c.id && t.filing_type?.toLowerCase() === filingTypeKey
          )
          if (prevClientTasks.length > 0) {
            previousPeriodCount++
          }
        })
      }

      const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
      const pendingCount = totalTasks - completedTasks
      const trendPercentage =
        previousPeriodCount > 0
          ? Math.round(((clientCount - previousPeriodCount) / previousPeriodCount) * 100)
          : clientCount > 0
            ? 100
            : 0

      return {
        completionRate,
        pendingCount,
        completedCount: completedTasks,
        trendPercentage,
        previousPeriodCount,
      }
    }

    // Calculate stats for each filing type
    const monthlyStats = calculateFilingTypeStats("monthly", monthly)
    const quarterlyStats = calculateFilingTypeStats("quarterly", quarterly)
    const vatStats = calculateFilingTypeStats("vat", vat)
    const compositionStats = calculateFilingTypeStats("composition", composition)

    // Calculate overall stats
    const totalTasks = monthlyStats.pendingCount + monthlyStats.completedCount +
      quarterlyStats.pendingCount + quarterlyStats.completedCount +
      vatStats.pendingCount + vatStats.completedCount +
      compositionStats.pendingCount + compositionStats.completedCount
    const totalCompleted = monthlyStats.completedCount + quarterlyStats.completedCount +
      vatStats.completedCount + compositionStats.completedCount
    const overallCompletionRate = totalTasks > 0 ? Math.round((totalCompleted / totalTasks) * 100) : 0

    // Calculate overall trend (comparing total clients)
    const previousTotalCount = previousYearTasks.length > 0
      ? new Set(previousYearTasks.map(t => t.client_id)).size
      : 0
    const overallTrendPercentage =
      previousTotalCount > 0
        ? Math.round(((total - previousTotalCount) / previousTotalCount) * 100)
        : total > 0
          ? 100
          : 0

    return {
      total,
      monthly,
      quarterly,
      vat,
      composition,
      monthlyOverdueByMonth,
      vatOverdueByMonth,
      quarterlyOverdueByQuarter,
      compositionOverdueByQuarter,
      // New enhanced stats
      monthlyStats,
      quarterlyStats,
      vatStats,
      compositionStats,
      overallCompletionRate,
      overallTrendPercentage,
    }
  }, [clientsState, allTasksForYear, previousYearTasks, year])

  const filtersBar = useMemo(
    () => ({
      search,
      setSearch,
      savingKey,
    }),
    [search, savingKey],
  )

  // Period navigation helpers
  const goToPrevPeriod = useCallback(() => {
    isNavigatingPeriod.current = true
    const isMonthly = filingType === "monthly" || filingType === "vat" || filingType === "all"
    if (isMonthly) {
      // Navigate months
      const currentMonth = month ?? new Date().getMonth() + 1
      if (currentMonth === 1) {
        const newYear = year - 1
        // Don't go before 2023
        if (newYear >= 2023) {
          setMonth(12)
          setYear(newYear)
        } else if (year === 2023) {
          // If we're at 2023, go to December 2023
          setMonth(12)
        }
      } else {
        setMonth(currentMonth - 1)
      }
    } else {
      // Navigate quarters
      const currentQuarter = quarter ?? 1
      if (currentQuarter === 1) {
        const newYear = year - 1
        // Don't go before 2023
        if (newYear >= 2023) {
          setQuarter(4)
          setYear(newYear)
        } else if (year === 2023) {
          // If we're at 2023, go to Q4 2023
          setQuarter(4)
        }
      } else {
        setQuarter(currentQuarter - 1)
      }
    }
  }, [filingType, month, quarter, year])

  const goToNextPeriod = useCallback(() => {
    isNavigatingPeriod.current = true
    const isMonthly = filingType === "monthly" || filingType === "vat" || filingType === "all"
    if (isMonthly) {
      // Navigate months
      const currentMonth = month ?? new Date().getMonth() + 1
      if (currentMonth === 12) {
        setMonth(1)
        setYear(year + 1)
      } else {
        setMonth(currentMonth + 1)
      }
    } else {
      // Navigate quarters
      const currentQuarter = quarter ?? 1
      if (currentQuarter === 4) {
        setQuarter(1)
        setYear(year + 1)
      } else {
        setQuarter(currentQuarter + 1)
      }
    }
  }, [filingType, month, quarter, year])

  const getCurrentPeriodLabel = useMemo(() => {
    const isMonthly = filingType === "monthly" || filingType === "vat" || filingType === "all"
    if (isMonthly) {
      const currentMonth = month ?? new Date().getMonth() + 1
      // Hide year if before 2023
      if (year < 2023) {
        return new Date(year, currentMonth - 1, 1).toLocaleString(undefined, { month: "long" })
      }
      return new Date(year, currentMonth - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" })
    } else {
      const currentQuarter = quarter ?? 1
      // Hide year if before 2023
      if (year < 2023) {
        return `Q${currentQuarter}`
      }
      return `Q${currentQuarter} ${year}`
    }
  }, [filingType, month, quarter, year])

  const filterApi = useMemo(
    () => ({
      filingType,
      setFilingType,
      year,
      setYear,
      month,
      setMonth,
      quarter,
      setQuarter,
      isFounder,
      ownerFilter,
      setOwnerFilter,
      ownerOptions,
      goToPrevPeriod,
      goToNextPeriod,
      currentPeriodLabel: getCurrentPeriodLabel,
    }),
    [filingType, year, month, quarter, isFounder, ownerFilter, ownerOptions, goToPrevPeriod, goToNextPeriod, getCurrentPeriodLabel],
  )


  return {
    loading,
    filterApi,
    tableApi,
    filtersBar,
    stats,
    saveForPeriod,
    updateStatus,
    monthsForMatrix: useMemo(() => (filingType === "monthly" || filingType === "vat" || filingType === "all" ? [month ?? 1] : null), [filingType, month]),
    clients: filteredClients, // expose filtered client list
    statusByClient,
  }
}


