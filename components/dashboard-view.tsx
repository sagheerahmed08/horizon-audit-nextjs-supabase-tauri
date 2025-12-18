"use client"

import { Fragment } from "react"
import { Card } from "@/components/ui/card"
import { useAuth } from "@/lib/auth-context"
import { useDashboard, type UseDashboardResult, type RevenuePeriod } from "@/hooks/useDashboard"
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, XAxis } from "recharts"
import { TrendingUp, ClipboardList, Trophy, GaugeCircle, CalendarClock, CheckCircle2, FileText, Receipt } from "lucide-react"
import { useRouter, useSearchParams } from "next/navigation"
import { Button } from "@/components/ui/button"

export default function DashboardView() {
  const { user } = useAuth()
  const searchParams = useSearchParams()
  const router = useRouter()
  const period = (searchParams.get("period") as RevenuePeriod) || "month"
  const setPeriod = (p: RevenuePeriod) => {
    const params = new URLSearchParams(searchParams)
    params.set("period", p)
    router.replace(`?${params.toString()}`, { scroll: false })
  }
  const { loading, error, founderData, cashierData, personalData, revenueTotal, revenueSeries } = useDashboard(
    user?.role,
    user?.username ?? null,
    period,
  )

  if (!user) {
    return null
  }

  if (loading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center text-muted-foreground">
        Loading your dashboard...
      </div>
    )
  }

  if (error) {
    return (
      <Card className="p-8 border border-destructive/50 bg-destructive/10 text-destructive">
        <p>{error}</p>
      </Card>
    )
  }

  if (user.role === "founder" && founderData) {
    return (
      <FounderDashboard
        data={founderData}
        period={period}
        setPeriod={setPeriod}
        revenueTotal={revenueTotal}
        revenueSeries={revenueSeries}
      />
    )
  }

  if (user.role === "cashier" && cashierData) {
    return <CashierDashboard data={cashierData} />
  }

  if (personalData) {
    return <PersonalDashboard data={personalData} />
  }

  return (
    <Card className="p-8">
      <p className="text-muted-foreground">No dashboard data available.</p>
    </Card>
  )
}

function FounderDashboard({
  data,
  period,
  setPeriod,
  revenueTotal,
  revenueSeries,
}: {
  data: NonNullable<UseDashboardResult["founderData"]>
  period: RevenuePeriod
  setPeriod: (p: RevenuePeriod) => void
  revenueTotal: number
  revenueSeries: Array<{ label: string; revenue: number }>
}) {
  const revenueHelper =
    period === "day" ? "Paid today" : period === "month" ? "Last 30 days" : "Year-to-date revenue"

  const totalMeetings = data.meetingPipeline.reduce((acc, item) => acc + item.count, 0)

  return (
    <div className="space-y-8">
      {/* Consolidated Revenue KPI + Pending Tasks + GST Completion Rate + Meetings + IT Filings */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        <div className="relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              Revenue ({period.toUpperCase()})
            </div>
            <div className="mt-2 text-3xl font-semibold text-foreground">{formatCurrency(revenueTotal)}</div>
            <div className="text-xs text-muted-foreground mt-1">{revenueHelper}</div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <TrendingUp className="h-20 w-20" />
          </span>
        </div>

        <div className="relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 bg-amber-500/15 text-amber-600 dark:text-amber-400">
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              Pending Tasks
            </div>
            <div className="mt-2 text-3xl font-semibold text-foreground">{data.kpis.pendingTasks}</div>
            <div className="text-xs text-muted-foreground mt-1">Open tasks across team</div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <ClipboardList className="h-20 w-20" />
          </span>
        </div>

        <div className="relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 bg-blue-500/15 text-blue-600 dark:text-blue-400">
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              GST Task Completion
            </div>
            <div className="mt-2 text-3xl font-semibold text-foreground">{data.kpis.gstTaskCompletionRate}%</div>
            <div className="text-xs text-muted-foreground mt-1">
              {period === "day" || period === "month" ? "Current month tasks" : "Year to date tasks"}
            </div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <CheckCircle2 className="h-20 w-20" />
          </span>
        </div>


        <div className="relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 bg-violet-500/15 text-violet-600 dark:text-violet-400">
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              Upcoming Meetings
            </div>
            <div className="mt-2 text-3xl font-semibold text-foreground">{data.kpis.upcomingMeetings}</div>
            <div className="text-xs text-muted-foreground mt-1">Scheduled for future</div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <CalendarClock className="h-20 w-20" />
          </span>
        </div>

        <div className="relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 bg-rose-500/15 text-rose-600 dark:text-rose-400">
          <div className="relative z-10">
            <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">
              Pending IT Payments
            </div>
            <div className="mt-2 text-3xl font-semibold text-foreground">{data.kpis.pendingITFilings}</div>
            <div className="text-xs text-muted-foreground mt-1">Unpaid for current FY</div>
          </div>
          <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
            <FileText className="h-20 w-20" />
          </span>
        </div>
      </div>

      {/* Global Filter Bar (moved below KPIs) */}
      <div className="flex items-center justify-between gap-4">
        <div className="text-sm text-muted-foreground"></div>
        <div className="flex gap-2">
          <Button
            variant={period === "day" ? "default" : "outline"}
            onClick={() => setPeriod("day")}
          >
            Day
          </Button>
          <Button
            variant={period === "month" ? "default" : "outline"}
            onClick={() => setPeriod("month")}
          >
            Month
          </Button>
          <Button
            variant={period === "year" ? "default" : "outline"}
            onClick={() => setPeriod("year")}
          >
            Year
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Revenue Trend</p>
              <p className="text-lg font-semibold text-foreground">
                {period === "day" ? "Today (Hourly)" : period === "month" ? "Last 30 Days" : "Year to Date"}
              </p>
            </div>
          </div>
          <ChartContainer
            config={{
              revenue: {
                label: "Revenue",
                // Bright emerald for revenue line
                color: "#22c55e",
              },
            }}
            className="h-[280px]"
          >
            <AreaChart data={revenueSeries}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="var(--color-revenue)"
                fill="var(--color-revenue)"
                fillOpacity={0.25}
              />
            </AreaChart>
          </ChartContainer>
        </Card>

        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Task Flow</p>
              <p className="text-lg font-semibold text-foreground">Status by Month</p>
            </div>
          </div>
          <ChartContainer
            config={{
              // Vibrant colors: Amber for pending, Sky for in-progress, Emerald for completed
              pending: { label: "Pending", color: "#f59e0b" },
              inProgress: { label: "In Progress", color: "#3b82f6" },
              completed: { label: "Completed", color: "#22c55e" },
            }}
            className="h-[280px]"
          >
            <BarChart data={data.taskStackSeries}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
              <Bar dataKey="pending" stackId="status" radius={[4, 4, 0, 0]} fill="var(--color-pending)" />
              <Bar dataKey="inProgress" stackId="status" radius={[4, 4, 0, 0]} fill="var(--color-inProgress)" />
              <Bar dataKey="completed" stackId="status" radius={[4, 4, 0, 0]} fill="var(--color-completed)" />
            </BarChart>
          </ChartContainer>
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">


        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Team Performance</p>
              <p className="text-lg font-semibold text-foreground">Top Contributors</p>
            </div>
          </div>
          <div className="space-y-3">
            {data.staffPerformance.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">No task assignments available.</p>
            )}
            {data.staffPerformance.map((member) => {
              const completion = member.total > 0 ? Math.round((member.completed / member.total) * 100) : 0
              return (
                <div key={member.name} className="rounded-lg border border-border/60 px-4 py-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-foreground capitalize">{member.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {member.completed} / {member.total} tasks
                      </p>
                    </div>
                    <p className="text-lg font-semibold">{completion}%</p>
                  </div>
                  <div className="mt-2 h-2 rounded-full bg-muted">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${completion}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Meeting Performance</p>
              <p className="text-3xl font-semibold text-foreground mt-2">{totalMeetings}</p>
              <p className="text-sm text-muted-foreground mt-1">User Breakdown</p>
            </div>
          </div>
          <div className="space-y-3">
            {data.userMeetingStats.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-6">No meeting data available.</p>
            )}
            {data.userMeetingStats.map((stat) => (
              <div key={stat.username} className="rounded-lg border border-border/60 px-4 py-3">
                <div className="flex items-center justify-between mb-2">
                  <p className="font-medium text-foreground capitalize">{stat.username}</p>
                  <p className="text-sm font-semibold">{stat.total} Total</p>
                </div>
                <div className="grid grid-cols-3 gap-2 text-xs">
                  <div className="flex flex-col items-center p-2 rounded bg-violet-500/10 text-violet-600 dark:text-violet-400">
                    <span className="font-bold text-lg">{stat.scheduled}</span>
                    <span>Scheduled</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
                    <span className="font-bold text-lg">{stat.completed}</span>
                    <span>Completed</span>
                  </div>
                  <div className="flex flex-col items-center p-2 rounded bg-red-500/10 text-red-600 dark:text-red-400">
                    <span className="font-bold text-lg">{stat.cancelled}</span>
                    <span>Cancelled</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}

function PersonalDashboard({ data }: { data: NonNullable<UseDashboardResult["personalData"]> }) {
  const kpis = [
    {
      key: "assigned",
      label: "Assigned Tasks",
      value: data.kpis.assigned.toString(),
      helper: "Tasks assigned to you",
      accent: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
      Icon: ClipboardList,
    },
    {
      key: "completed",
      label: "Completed Tasks",
      value: data.kpis.completed.toString(),
      helper: "Finished in total",
      accent: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      Icon: Trophy,
    },
    {
      key: "rate",
      label: "Completion Rate",
      value: `${data.kpis.completionRate}%`,
      helper: "Completed vs assigned",
      accent: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
      Icon: GaugeCircle,
    },
    {
      key: "upcoming",
      label: "Upcoming Meetings",
      value: data.kpis.upcomingMeetings.toString(),
      helper: "Scheduled meetings",
      accent: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
      Icon: CalendarClock,
    },
    {
      key: "gst",
      label: "Pending GST Tasks",
      value: data.kpis.gstTasksPending.toString(),
      helper: "GST tasks to be completed",
      accent: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
      Icon: CheckCircle2,
    },
  ]

  const donutConfig = {
  // Vibrant personal task split colors
    completed: { label: "Completed", color: "#22c55e" },     // emerald green
    "in-progress": { label: "In Progress", color: "#3b82f6" }, // bright blue
    pending: { label: "Pending", color: "#f59e0b" },         // amber orange
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {kpis.map(({ key, label, value, helper, accent, Icon }) => (
          <div
            key={key}
            className={`relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 ${accent}`}
          >
            <div className="relative z-10">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">{label}</div>
              <div className="mt-2 text-3xl font-semibold text-foreground">{value}</div>
              <div className="text-xs text-muted-foreground mt-1">{helper}</div>
            </div>
            <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
              <Icon className="h-20 w-20" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Task Status</p>
              <p className="text-lg font-semibold text-foreground">Your workload split</p>
            </div>
          </div>
          <ChartContainer config={donutConfig} className="h-[260px]">
            <PieChart>
              <Pie
                data={data.taskStatus}
                dataKey="value"
                nameKey="status"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                stroke="transparent"
              >
                {data.taskStatus.map((entry) => (
                  <Cell key={entry.status} fill={`var(--color-${entry.status})`} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
            </PieChart>
          </ChartContainer>
        </Card>

        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Meetings</p>
              <p className="text-lg font-semibold text-foreground">Status overview</p>
            </div>
          </div>
          <ChartContainer
            config={{
              // Colorful meeting status bars
              scheduled: { label: "Scheduled", color: "#8b5cf6" },     // purple
              completed: { label: "Completed", color: "#22c55e" },    // green
              cancelled: { label: "Cancelled", color: "#ef4444" },    // red
              value: { label: "Meetings", color: "#a78bfa" },
            }}
            className="h-[260px]"
          >
            <BarChart data={data.meetingStatus}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="status" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {data.meetingStatus.map((entry, index) => {
                  const colors = ["#8b5cf6", "#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#ec4899"]
                  return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                })}
              </Bar>
            </BarChart>
          </ChartContainer>
        </Card>
      </div>

      <Card className="p-6 border border-border/70 bg-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Recent Tasks</p>
            <p className="text-lg font-semibold text-foreground">Latest updates</p>
          </div>
        </div>
        <div className="space-y-3">
          {data.recentTasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No recent tasks</p>}
          {data.recentTasks.map((task, idx) => (
            <Fragment key={`${task.title}-${idx}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{task.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {task.due ? `Due ${new Date(task.due).toLocaleDateString()}` : "No due date"}
                  </p>
                </div>
                <span className="rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs capitalize text-muted-foreground">
                  {task.status}
                </span>
              </div>
              {idx !== data.recentTasks.length - 1 && <div className="h-px w-full bg-border/60" />}
            </Fragment>
          ))}
        </div>
      </Card>
    </div>
  )
}

function CashierDashboard({ data }: { data: NonNullable<UseDashboardResult["cashierData"]> }) {
  const kpis = [
    {
      key: "assigned",
      label: "Assigned Tasks",
      value: data.kpis.assigned.toString(),
      helper: "Tasks assigned to you",
      accent: "bg-slate-500/10 text-slate-600 dark:text-slate-300",
      Icon: ClipboardList,
    },
    {
      key: "completed",
      label: "Completed Tasks",
      value: data.kpis.completed.toString(),
      helper: "Finished in total",
      accent: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
      Icon: Trophy,
    },
    {
      key: "upcoming",
      label: "Upcoming Meetings",
      value: data.kpis.upcomingMeetings.toString(),
      helper: "Scheduled meetings",
      accent: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
      Icon: CalendarClock,
    },
    {
      key: "invoices",
      label: "Invoices Created",
      value: data.kpis.invoicesCreated.toString(),
      helper: "Total invoices generated",
      accent: "bg-blue-500/15 text-blue-600 dark:text-blue-400",
      Icon: Receipt,
    },
    {
      key: "quotations",
      label: "Quotations Created",
      value: data.kpis.quotationsCreated.toString(),
      helper: "Total quotations generated",
      accent: "bg-pink-500/15 text-pink-600 dark:text-pink-400",
      Icon: FileText,
    },
    {
      key: "gst",
      label: "Pending GST Tasks",
      value: data.kpis.gstTasksPending.toString(),
      helper: "GST tasks to be completed",
      accent: "bg-orange-500/15 text-orange-600 dark:text-orange-400",
      Icon: CheckCircle2,
    },
  ]

  const donutConfig = {
    completed: { label: "Completed", color: "#22c55e" },
    "in-progress": { label: "In Progress", color: "#3b82f6" },
    pending: { label: "Pending", color: "#f59e0b" },
  }

  return (
    <div className="space-y-8">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {kpis.map(({ key, label, value, helper, accent, Icon }) => (
          <div
            key={key}
            className={`relative w-full overflow-hidden rounded-2xl border border-border/80 p-6 ${accent}`}
          >
            <div className="relative z-10">
              <div className="text-xs font-semibold uppercase tracking-[0.25em] text-muted-foreground/80">{label}</div>
              <div className="mt-2 text-3xl font-semibold text-foreground">{value}</div>
              <div className="text-xs text-muted-foreground mt-1">{helper}</div>
            </div>
            <span className="pointer-events-none absolute -right-3 -bottom-3 opacity-[0.08]" aria-hidden>
              <Icon className="h-20 w-20" />
            </span>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Task Status</p>
              <p className="text-lg font-semibold text-foreground">Your workload split</p>
            </div>
          </div>
          <ChartContainer config={donutConfig} className="h-[260px]">
            <PieChart>
              <Pie
                data={data.taskStatus}
                dataKey="value"
                nameKey="status"
                innerRadius={60}
                outerRadius={90}
                paddingAngle={4}
                stroke="transparent"
              >
                {data.taskStatus.map((entry) => (
                  <Cell key={entry.status} fill={`var(--color-${entry.status})`} />
                ))}
              </Pie>
              <ChartTooltip content={<ChartTooltipContent />} />
              <ChartLegend content={<ChartLegendContent />} />
            </PieChart>
          </ChartContainer>
        </Card>

        <Card className="p-6 border border-border/70 bg-card">
          <div className="flex items-center justify-between mb-4">
            <div>
              <p className="text-sm text-muted-foreground">Meetings</p>
              <p className="text-lg font-semibold text-foreground">Status overview</p>
            </div>
          </div>
          <ChartContainer
            config={{
              scheduled: { label: "Scheduled", color: "#8b5cf6" },
              completed: { label: "Completed", color: "#22c55e" },
              cancelled: { label: "Cancelled", color: "#ef4444" },
              value: { label: "Meetings", color: "#a78bfa" },
            }}
            className="h-[260px]"
          >
            <BarChart data={data.meetingStatus}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="status" tickLine={false} axisLine={false} />
              <ChartTooltip content={<ChartTooltipContent />} />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {data.meetingStatus.map((entry, index) => {
                  const colors = ["#8b5cf6", "#22c55e", "#ef4444", "#3b82f6", "#f59e0b", "#ec4899"]
                  return <Cell key={`cell-${index}`} fill={colors[index % colors.length]} />
                })}
              </Bar>
            </BarChart>
          </ChartContainer>
        </Card>
      </div>

      <Card className="p-6 border border-border/70 bg-card">
        <div className="flex items-center justify-between mb-4">
          <div>
            <p className="text-sm text-muted-foreground">Recent Tasks</p>
            <p className="text-lg font-semibold text-foreground">Latest updates</p>
          </div>
        </div>
        <div className="space-y-3">
          {data.recentTasks.length === 0 && <p className="text-sm text-muted-foreground text-center py-6">No recent tasks</p>}
          {data.recentTasks.map((task, idx) => (
            <Fragment key={`${task.title}-${idx}`}>
              <div className="flex items-center justify-between">
                <div>
                  <p className="font-medium text-foreground">{task.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {task.due ? `Due ${new Date(task.due).toLocaleDateString()}` : "No due date"}
                  </p>
                </div>
                <span className="rounded-full border border-border/60 bg-muted/40 px-3 py-1 text-xs capitalize text-muted-foreground">
                  {task.status}
                </span>
              </div>
              {idx !== data.recentTasks.length - 1 && <div className="h-px w-full bg-border/60" />}
            </Fragment>
          ))}
        </div>
      </Card>
    </div>
  )
}

function formatCurrency(value: number) {
  if (value === 0) return "₹0"
  if (value >= 10000000) return `₹${(value / 10000000).toFixed(1)}Cr`
  if (value >= 100000) return `₹${(value / 100000).toFixed(1)}L`
  if (value >= 1000) return `₹${(value / 1000).toFixed(1)}K`
  return `₹${value.toLocaleString()}`
}

