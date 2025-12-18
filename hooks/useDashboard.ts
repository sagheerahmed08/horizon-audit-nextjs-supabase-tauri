"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { UserRole } from "@/lib/auth-context"
import { supabase } from "@/lib/supabase"

type TaskRow = {
  id: number
  status: "pending" | "in-progress" | "completed"
  assignee: string | null
  due_date: string | null
  created_at: string
  completed_at?: string | null
}

type MeetingRow = {
  id: number
  status: "scheduled" | "completed" | "cancelled"
  date: string
  time: string
  owner_username: string | null
  attendees: string[] | null
}

type InvoiceRow = {
  id: number
  amount: number
  status: "draft" | "sent" | "paid"
  issue_date: string
  created_at: string
  mode_of_payment?: string | null
}

type GSTTaskRow = {
  id: number
  client_id: number
  filing_type: string
  year: number
  period_month: number | null
  period_quarter: number | null
  bill_received: string | null
  bill_received_nil: boolean | null
  bill_entered: string | null
  bill_entered_nil: boolean | null
  submitted: string | null
  gst3b: string | null
  gstr1: string | null
}

type FounderDashboardData = {
  kpis: {
    monthlyRevenue: number
    dailyRevenue: number
    yearlyRevenue: number
    pendingTasks: number
    gstTaskCompletionRate: number
    upcomingMeetings: number
    pendingITFilings: number
  }
  revenueSeries: Array<{ label: string; revenue: number }>
  taskStackSeries: Array<{ label: string; pending: number; inProgress: number; completed: number }>
  meetingPipeline: Array<{ status: string; count: number }>
  staffPerformance: Array<{ name: string; completed: number; total: number }>
  userMeetingStats: Array<{ username: string; scheduled: number; completed: number; cancelled: number; total: number }>
}

type CashierDashboardData = {
  kpis: {
    assigned: number
    completed: number
    completionRate: number
    upcomingMeetings: number
    invoicesCreated: number
    quotationsCreated: number
    gstTasksPending: number
  }
  taskStatus: Array<{ status: string; value: number }>
  meetingStatus: Array<{ status: string; value: number }>
  recentTasks: Array<{ title: string; status: string; due: string | null }>
}

type PersonalDashboardData = {
  kpis: {
    assigned: number
    completed: number
    completionRate: number
    upcomingMeetings: number
    gstTasksPending: number
  }
  taskStatus: Array<{ status: string; value: number }>
  meetingStatus: Array<{ status: string; value: number }>
  recentTasks: Array<{ title: string; status: string; due: string | null }>
}

export type RevenuePeriod = "day" | "month" | "year"

export interface UseDashboardResult {
  loading: boolean
  error?: string
  founderData?: FounderDashboardData
  cashierData?: CashierDashboardData
  personalData?: PersonalDashboardData
  revenueTotal: number
  revenueSeries: Array<{ label: string; revenue: number }>
}

const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]

const getLastMonths = (count: number) => {
  return Array.from({ length: count }).map((_, idx) => {
    const date = new Date()
    date.setMonth(date.getMonth() - (count - 1 - idx))
    const label = `${MONTH_LABELS[date.getMonth()]} ${date.getFullYear()}`
    return { label, month: date.getMonth(), year: date.getFullYear() }
  })
}

export function useDashboard(
  role?: UserRole | null,
  username?: string | null,
  period: RevenuePeriod = "month",
): UseDashboardResult {
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | undefined>(undefined)
  const [founderData, setFounderData] = useState<FounderDashboardData | undefined>(undefined)
  const [cashierData, setCashierData] = useState<CashierDashboardData | undefined>(undefined)
  const [personalData, setPersonalData] = useState<PersonalDashboardData | undefined>(undefined)
  const [revenueTotal, setRevenueTotal] = useState(0)
  const [revenueSeries, setRevenueSeries] = useState<Array<{ label: string; revenue: number }>>([])

  const load = useCallback(async () => {
    if (!role || !username) return

    setLoading(true)
    setError(undefined)

    try {
      // Check if Supabase client is available
      if (!supabase) {
        throw new Error("Supabase client is not initialized. Please check your environment variables.")
      }

      const tasksPromise = role === "founder"
        ? supabase.from("tasks").select("id,status,assignee,due_date,created_at,completed_at")
        : supabase
          .from("tasks")
          .select("id,status,assignee,due_date,created_at,completed_at")
          .eq("assignee", username)

      const meetingsPromise = supabase
        .from("meetings")
        .select("id,status,date,time,owner_username,attendees")

      const invoicesPromise = role === "founder"
        ? supabase.from("invoices").select("id,amount,status,issue_date,created_at").eq("status", "paid")
        : role === "cashier"
          ? supabase.from("invoices").select("id,amount,status,issue_date,created_at") // Fetch all for count
          : Promise.resolve({ data: [], error: null })

      const quotationsPromise = role === "cashier"
        ? supabase.from("quotations").select("id,status,created_at")
        : Promise.resolve({ data: [], error: null })

      // For GST tasks, we fetch all for founder, and for others we might need to filter by client ownership
      // Since we don't have easy client ownership mapping here without fetching clients, 
      // we will fetch all GST tasks and filter in memory if needed, or just show all for now as requested "work related"
      // Ideally we should filter by clients managed by user.
      const gstTasksPromise = supabase
        .from("gst_tasks")
        .select("id,client_id,filing_type,year,period_month,period_quarter,bill_received,bill_received_nil,bill_entered,bill_entered_nil,submitted,gst3b,gstr1")

      const itClientsPromise = role === "founder"
        ? supabase.from("income_tax_clients").select("id")
        : Promise.resolve({ data: [], error: null })

      const itYearsPromise = role === "founder"
        ? supabase.from("income_tax_client_years").select("client_id, year, last_file, payment_status")
        : Promise.resolve({ data: [], error: null })

      const [tasksRes, meetingsRes, invoicesRes, gstTasksRes, quotationsRes, itClientsRes, itYearsRes] = await Promise.all([
        tasksPromise,
        meetingsPromise,
        invoicesPromise,
        gstTasksPromise,
        quotationsPromise,
        itClientsPromise,
        itYearsPromise
      ]).catch((error) => {
        console.error("Promise.all error in dashboard load:", error)
        throw new Error(`Network error: ${error.message}. Please check your internet connection and Supabase configuration.`)
      })

      // Surface detailed errors if any of the parallel queries fail
      const results = [
        { label: "tasks", res: tasksRes as any },
        { label: "meetings", res: meetingsRes as any },
        { label: "invoices", res: invoicesRes as any },
        { label: "gst_tasks", res: gstTasksRes as any },
        { label: "quotations", res: quotationsRes as any },
        { label: "it_clients", res: itClientsRes as any },
        { label: "it_years", res: itYearsRes as any },
      ]

      // Check for network errors first
      const networkError = results.find((r) => {
        const error = r.res?.error
        return error && (
          error.message?.includes("Failed to fetch") ||
          error.message?.includes("NetworkError") ||
          error.message?.includes("TypeError")
        )
      })

      if (networkError) {
        const errorMsg = networkError.res.error?.message || "Network error"
        console.error(`Dashboard ${networkError.label} query network error:`, {
          query: networkError.label,
          message: errorMsg,
          suggestion: "Please check your internet connection and Supabase configuration in .env.local",
        })
        throw new Error(`Network error: Unable to connect to Supabase. Please check your internet connection and verify NEXT_PUBLIC_SUPABASE_URL in .env.local is correct.`)
      }

      const firstError = results.find((r) => r.res?.error)
      if (firstError) {
        const e = firstError.res.error
        const payload = {
          query: firstError.label,
          message: e?.message ?? null,
          details: e?.details ?? null,
          hint: e?.hint ?? null,
          code: e?.code ?? null,
          status: firstError.res.status ?? null,
          statusText: firstError.res.statusText ?? null,
        }
        try {
          console.error("Dashboard query error: " + JSON.stringify(payload))
        } catch {
          // Fallback to minimal log
          console.error("Dashboard query error:", payload.query, payload.message)
        }
        throw new Error(`${payload.query} query failed: ${payload.message || "Unknown error"}`)
      }

      const tasks = (tasksRes.data ?? []) as TaskRow[]
      const meetingsRaw = (meetingsRes.data ?? []) as MeetingRow[]
      const meetings =
        role === "founder"
          ? meetingsRaw
          : meetingsRaw.filter((meeting) => {
            const attendeeList = Array.isArray(meeting.attendees) ? meeting.attendees : []
            return meeting.owner_username === username || attendeeList.includes(String(username))
          })
      // consider only paid revenue for founder charts
      const paidInvoices = ((invoicesRes.data ?? []) as InvoiceRow[]).filter((i) => i.status === "paid")
      const allInvoices = (invoicesRes.data ?? []) as InvoiceRow[]
      const gstTasks = (gstTasksRes?.data ?? []) as GSTTaskRow[]
      const quotations = (quotationsRes?.data ?? []) as any[]
      const itClients = (itClientsRes?.data ?? []) as any[]
      const itYears = (itYearsRes?.data ?? []) as any[]

      if (role === "founder") {
        setFounderData(buildFounderData(tasks, meetings, paidInvoices, gstTasks, itClients, itYears, period))
        setCashierData(undefined)
        setPersonalData(undefined)
      } else if (role === "cashier") {
        setFounderData(undefined)
        setCashierData(buildCashierData(tasks, meetings, allInvoices, quotations, gstTasks))
        setPersonalData(undefined)
      } else {
        setFounderData(undefined)
        setCashierData(undefined)
        setPersonalData(buildPersonalData(tasks, meetings, gstTasks))
      }

      // Compute period-specific revenue (total + series) from invoices in memory
      const { total, series } = buildRevenueForPeriod(paidInvoices, period)
      setRevenueTotal(total)
      setRevenueSeries(series)
    } catch (err: any) {
      // Ensure we always see something meaningful in the console and UI
      const safeError = {
        message: err?.message ?? null,
        details: err?.details ?? null,
        hint: err?.hint ?? null,
        code: err?.code ?? null,
        raw: err ?? null,
      }
      try {
        console.error("Dashboard load failed: " + JSON.stringify(safeError))
      } catch {
        // no-op in case console serialization itself throws
        console.error("Dashboard load failed:", safeError?.message || safeError)
      }
      setError(
        safeError.message ||
        (typeof safeError.raw === "string" ? safeError.raw : "Unable to fetch dashboard data."),
      )
    } finally {
      setLoading(false)
    }
  }, [role, username, period])

  useEffect(() => {
    if (!role || !username) return
    load()
  }, [role, username, load])

  return useMemo(
    () => ({
      loading,
      error,
      founderData,
      cashierData,
      personalData,
      revenueTotal,
      revenueSeries,
    }),
    [loading, error, founderData, cashierData, personalData, revenueTotal, revenueSeries],
  )
}

function buildFounderData(
  tasks: TaskRow[],
  meetings: MeetingRow[],
  invoices: InvoiceRow[],
  gstTasks: GSTTaskRow[],
  itClients: any[],
  itYears: any[],
  period: RevenuePeriod,
) {
  const now = new Date()
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1)
  const startOfYear = new Date(now.getFullYear(), 0, 1)
  const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate())

  // Filter data based on period
  const filteredTasks = filterByPeriod(tasks, period, "created_at")
  const filteredMeetings = filterByPeriod(meetings, period, "date")
  // Invoices might use issue_date or created_at. Let's assume issue_date for now, or we might need a better filter if it can be null.
  // But for now let's use issue_date as it's the standard for invoices.
  const filteredInvoices = filterByPeriod(invoices, period, "issue_date")

  const monthlyRevenue = sumInvoices(invoices, startOfMonth)
  const yearlyRevenue = sumInvoices(invoices, startOfYear)
  const dailyRevenue = sumInvoices(invoices, startOfDay)

  const pendingTasks = filteredTasks.filter((task) => task.status !== "completed").length

  const monthBuckets = getLastMonths(6)
  const revenueSeries = monthBuckets.map(({ label, month, year }) => {
    const total = invoices
      .filter((inv) => {
        const invDate = new Date(inv.issue_date || inv.created_at)
        return invDate.getMonth() === month && invDate.getFullYear() === year
      })
      .reduce((sum, inv) => sum + Number(inv.amount || 0), 0)
    return { label, revenue: total }
  })

  let taskStackSeries: any[] = []
  if (period === "day") {
    const buckets = Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), hour: h }))
    taskStackSeries = buckets.map(({ label, hour }) => {
      const bucketTasks = filteredTasks.filter(t => new Date(t.created_at).getHours() === hour)
      return {
        label,
        pending: bucketTasks.filter(t => t.status === "pending").length,
        inProgress: bucketTasks.filter(t => t.status === "in-progress").length,
        completed: bucketTasks.filter(t => t.status === "completed").length,
      }
    })
  } else if (period === "month") {
    const days = Array.from({ length: 30 }).map((_, i) => {
      const d = new Date(now)
      d.setDate(now.getDate() - (29 - i))
      return { label: d.toLocaleDateString(undefined, { day: "2-digit", month: "short" }), date: d }
    })
    taskStackSeries = days.map(({ label, date }) => {
      const bucketTasks = filteredTasks.filter(t => new Date(t.created_at).toDateString() === date.toDateString())
      return {
        label,
        pending: bucketTasks.filter(t => t.status === "pending").length,
        inProgress: bucketTasks.filter(t => t.status === "in-progress").length,
        completed: bucketTasks.filter(t => t.status === "completed").length,
      }
    })
  } else {
    const months = Array.from({ length: 12 }).map((_, i) => {
      const d = new Date(now.getFullYear(), i, 1)
      return { label: d.toLocaleDateString(undefined, { month: "short" }), month: i, year: now.getFullYear() }
    })
    taskStackSeries = months.map(({ label, month, year }) => {
      const bucketTasks = filteredTasks.filter(t => {
        const d = new Date(t.created_at)
        return d.getMonth() === month && d.getFullYear() === year
      })
      return {
        label,
        pending: bucketTasks.filter(t => t.status === "pending").length,
        inProgress: bucketTasks.filter(t => t.status === "in-progress").length,
        completed: bucketTasks.filter(t => t.status === "completed").length,
      }
    })
  }

  const meetingPipelineStatuses = ["scheduled", "completed", "cancelled"] as const
  const meetingPipeline = meetingPipelineStatuses.map((status) => ({
    status,
    count: filteredMeetings.filter((meeting) => meeting.status === status).length,
  }))

  const performanceMap = new Map<string, { name: string; completed: number; total: number }>()
  filteredTasks.forEach((task) => {
    const key = task.assignee || "unassigned"
    if (!performanceMap.has(key)) {
      performanceMap.set(key, {
        name: task.assignee || "Unassigned",
        completed: 0,
        total: 0,
      })
    }
    const entry = performanceMap.get(key)!
    entry.total += 1
    if (task.status === "completed") {
      entry.completed += 1
    }
  })

  const staffPerformance = Array.from(performanceMap.values())
    .sort((a, b) => b.completed - a.completed)
    .slice(0, 6)

  // Calculate GST task completion rate based on period
  const gstTaskCompletionRate = calculateGSTCompletionRate(gstTasks, period, now)

  // Calculate upcoming meetings
  const upcomingMeetings = filteredMeetings.filter((m) => {
    if (m.status !== "scheduled") return false
    // Simple check for future dates
    const meetingDate = new Date(`${m.date}T${m.time ? m.time.replace(/(am|pm)/i, "").trim() : "00:00"}`)
    return meetingDate > now
  }).length

  // Calculate pending IT filings (Pending Payments)
  // Match Income Tax page logic: count clients where payment_status is 'not_paid' or no year data exists
  const currentFY = getCurrentFinancialYear()

  // Get client IDs with year data for current FY
  const clientsWithYearData = new Map(
    itYears
      .filter((y: any) => y.year === currentFY)
      .map((y: any) => [y.client_id, y.payment_status])
  )

  // Count: clients with 'not_paid' status + clients without year data for current FY
  const pendingITFilings = itClients.filter((client: any) => {
    const paymentStatus = clientsWithYearData.get(client.id)
    // If no year data, treat as 'not_paid' (default behavior from Income Tax page)
    return paymentStatus === undefined || paymentStatus === "not_paid"
  }).length

  // Calculate user-wise meeting stats
  const meetingStatsMap = new Map<string, { username: string; scheduled: number; completed: number; cancelled: number; total: number }>()
  filteredMeetings.forEach((meeting) => {
    const owner = meeting.owner_username || "Unassigned"
    if (!meetingStatsMap.has(owner)) {
      meetingStatsMap.set(owner, { username: owner, scheduled: 0, completed: 0, cancelled: 0, total: 0 })
    }
    const stats = meetingStatsMap.get(owner)!
    stats.total += 1
    if (meeting.status === "scheduled") stats.scheduled += 1
    else if (meeting.status === "completed") stats.completed += 1
    else if (meeting.status === "cancelled") stats.cancelled += 1
  })
  const userMeetingStats = Array.from(meetingStatsMap.values()).sort((a, b) => b.total - a.total)

  return {
    kpis: {
      monthlyRevenue,
      dailyRevenue,
      yearlyRevenue,
      pendingTasks,
      gstTaskCompletionRate,
      upcomingMeetings,
      pendingITFilings,
    },
    revenueSeries,
    taskStackSeries,
    meetingPipeline,
    staffPerformance,
    userMeetingStats,
  }
}

// Helper function to check if a GST task is completed
function isGSTTaskCompleted(task: GSTTaskRow): boolean {
  const hasSubmitted = Boolean(task.submitted)
  const hasGst3b = Boolean(task.gst3b)
  const hasGstr1 = Boolean(task.gstr1)
  const hasBillReceived = Boolean(task.bill_received) || Boolean(task.bill_received_nil)
  const hasBillEntered = Boolean(task.bill_entered) || Boolean(task.bill_entered_nil)
  return hasSubmitted && hasGst3b && hasGstr1 && hasBillReceived && hasBillEntered
}

// Calculate GST task completion rate based on period filter
function calculateGSTCompletionRate(gstTasks: GSTTaskRow[], period: RevenuePeriod, now: Date): number {
  if (gstTasks.length === 0) return 0

  let filteredTasks: GSTTaskRow[] = []

  if (period === "day") {
    // For day, show tasks from the current month
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    filteredTasks = gstTasks.filter(
      (task) =>
        task.year === currentYear &&
        ((task.period_month === currentMonth && task.period_month !== null) ||
          (task.period_quarter === Math.floor((currentMonth - 1) / 3) + 1 && task.period_quarter !== null))
    )
  } else if (period === "month") {
    // For month, show tasks from last 30 days (current month)
    const currentMonth = now.getMonth() + 1
    const currentYear = now.getFullYear()
    filteredTasks = gstTasks.filter(
      (task) =>
        task.year === currentYear &&
        ((task.period_month === currentMonth && task.period_month !== null) ||
          (task.period_quarter === Math.floor((currentMonth - 1) / 3) + 1 && task.period_quarter !== null))
    )
  } else {
    // For year, show all tasks from the current year
    const currentYear = now.getFullYear()
    filteredTasks = gstTasks.filter((task) => task.year === currentYear)
  }

  if (filteredTasks.length === 0) return 0

  const completedTasks = filteredTasks.filter(isGSTTaskCompleted).length
  return Math.round((completedTasks / filteredTasks.length) * 100)
}

function buildCashierData(
  tasks: TaskRow[],
  meetings: MeetingRow[],
  invoices: InvoiceRow[],
  quotations: any[],
  gstTasks: GSTTaskRow[]
): CashierDashboardData {
  const personalStats = buildPersonalData(tasks, meetings, gstTasks)

  return {
    ...personalStats,
    kpis: {
      ...personalStats.kpis,
      invoicesCreated: invoices.length,
      quotationsCreated: quotations.length,
    }
  }
}

function buildPersonalData(tasks: TaskRow[], meetings: MeetingRow[], gstTasks: GSTTaskRow[]): PersonalDashboardData {
  const assigned = tasks.length
  const completed = tasks.filter((task) => task.status === "completed").length
  const completionRate = assigned > 0 ? Math.round((completed / assigned) * 100) : 0
  // Upcoming = meetings marked 'scheduled' and strictly in the future (date > now)
  const now = new Date()

  function combineDateAndTime(dateStr?: string | null, timeStr?: string | null): Date | null {
    if (!dateStr) return null
    // Parse YYYY-MM-DD safely
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr)
    if (!m) return null
    const year = Number(m[1])
    const month = Number(m[2]) - 1
    const day = Number(m[3])

    let hours = 0
    let minutes = 0
    if (timeStr && typeof timeStr === "string") {
      const t = timeStr.trim()
      // Support "h:mm AM/PM" and "HH:mm"
      const ampm = /(am|pm)$/i.exec(t)
      if (ampm) {
        const parts = t.replace(/\s?(am|pm)$/i, "").split(":")
        hours = Number(parts[0])
        minutes = Number(parts[1] || "0")
        const isPM = ampm[1].toLowerCase() === "pm"
        if (isPM && hours < 12) hours += 12
        if (!isPM && hours === 12) hours = 0
      } else {
        const parts = t.split(":")
        hours = Number(parts[0])
        minutes = Number(parts[1] || "0")
      }
      if (Number.isNaN(hours) || Number.isNaN(minutes)) {
        hours = 0
        minutes = 0
      }
    }
    return new Date(year, month, day, hours, minutes, 0, 0) // local time
  }

  const upcomingMeetings = meetings.filter((m) => {
    if (m.status !== "scheduled") return false
    const dt = combineDateAndTime(m.date as any, (m as any).time as any)
    if (!dt) return false
    return dt.getTime() > now.getTime()
  }).length

  // Calculate pending GST tasks
  // For now, we count all GST tasks that are not completed as pending
  // In a real scenario, we should filter by clients assigned to this user
  const gstTasksPending = gstTasks.filter(t => !isGSTTaskCompleted(t)).length

  const taskStatusCounts = [
    { status: "completed", value: completed },
    { status: "in-progress", value: tasks.filter((task) => task.status === "in-progress").length },
    { status: "pending", value: tasks.filter((task) => task.status === "pending").length },
  ]

  const meetingStatusCounts = ["scheduled", "completed", "cancelled"].map((status) => ({
    status,
    value: meetings.filter((meeting) => meeting.status === (status as MeetingRow["status"])).length,
  }))

  const recentTasks = tasks
    .slice()
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5)
    .map((task) => ({
      title: `Task #${task.id}`,
      status: task.status,
      due: task.due_date,
    }))

  return {
    kpis: {
      assigned,
      completed,
      completionRate,
      upcomingMeetings,
      gstTasksPending,
    },
    taskStatus: taskStatusCounts,
    meetingStatus: meetingStatusCounts,
    recentTasks,
  }
}

function sumInvoices(invoices: InvoiceRow[], since: Date) {
  return invoices
    .filter((invoice) => {
      const date = new Date(invoice.issue_date || invoice.created_at)
      return date >= since
    })
    .reduce((sum, invoice) => sum + Number(invoice.amount || 0), 0)
}

function buildRevenueForPeriod(invoices: InvoiceRow[], period: RevenuePeriod) {
  const now = new Date()
  if (period === "day") {
    // hourly buckets 0-23
    const buckets = Array.from({ length: 24 }, (_, h) => ({ label: String(h).padStart(2, "0"), revenue: 0 }))
    let total = 0
    invoices.forEach((inv) => {
      const d = new Date(inv.issue_date || inv.created_at)
      if (d.toDateString() === now.toDateString()) {
        const h = d.getHours()
        const amt = Number(inv.amount || 0)
        buckets[h].revenue += amt
        total += amt
      }
    })
    return { total, series: buckets }
  }

  if (period === "month") {
    // last 30 days, daily buckets
    const days = Array.from({ length: 30 }).map((_, i) => {
      const d = new Date(now)
      d.setDate(now.getDate() - (29 - i))
      return d
    })
    const series = days.map((d) => ({ label: d.toLocaleDateString(undefined, { month: "short", day: "2-digit" }), revenue: 0 }))
    let total = 0
    invoices.forEach((inv) => {
      const d = new Date(inv.issue_date || inv.created_at)
      const diff = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24)
      if (diff >= 0 && diff < 30) {
        const index = 29 - Math.floor(diff)
        const amt = Number(inv.amount || 0)
        series[index].revenue += amt
        total += amt
      }
    })
    return { total, series }
  }

  // year -> monthly buckets Jan..Dec up to current month
  const startOfYear = new Date(now.getFullYear(), 0, 1)
  const months = Array.from({ length: 12 }).map((_, m) => new Date(now.getFullYear(), m, 1))
  const series = months
    .filter((m) => m <= now)
    .map((m) => ({ label: m.toLocaleDateString(undefined, { month: "short" }), revenue: 0 }))
  let total = 0
  invoices.forEach((inv) => {
    const d = new Date(inv.issue_date || inv.created_at)
    if (d >= startOfYear && d <= now) {
      const monthIndex = d.getMonth()
      const idx = Math.min(series.length - 1, monthIndex)
      const amt = Number(inv.amount || 0)
      series[idx].revenue += amt
      total += amt
    }
  })
  return { total, series }
}

function getCurrentFinancialYear(): string {
  const now = new Date()
  const month = now.getMonth() + 1
  const year = now.getFullYear()

  // Financial year: April (month 4) to March (month 3)
  if (month >= 4) {
    // April to December: FY YYYY-YY where YYYY is current year
    const nextYear = (year + 1).toString().slice(-2)
    return `${year}-${nextYear}`
  } else {
    // January to March: FY YYYY-YY where YYYY is previous year
    const prevYear = year - 1
    const currentYear = year.toString().slice(-2)
    return `${prevYear}-${currentYear}`
  }
}

function filterByPeriod<T>(data: T[], period: RevenuePeriod, dateField: keyof T): T[] {
  const now = new Date()
  return data.filter((item) => {
    const dateVal = item[dateField]
    if (!dateVal) return false
    const d = new Date(dateVal as string)

    if (period === "day") {
      return d.toDateString() === now.toDateString()
    } else if (period === "month") {
      const diffTime = Math.abs(now.getTime() - d.getTime())
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
      return diffDays <= 30
    } else {
      return d.getFullYear() === now.getFullYear()
    }
  })
}
