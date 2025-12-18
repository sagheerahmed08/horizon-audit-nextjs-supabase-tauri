"use client"

import { useEffect, useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Card } from "@/components/ui/card"
import { supabase } from "@/lib/supabase"
import { AppShell } from "@/components/app-shell"
import { useAuth } from "@/lib/auth-context"
import { buildNavDefinitions, getAllowedNavItems, type NavItem } from "@/lib/navigation"

type TaskRow = {
  bill_received: string | null
  bill_received_nil: boolean | null
  bill_entered: string | null
  bill_entered_nil: boolean | null
  submitted: string | null
  gst3b: string | null
  gstr1: string | null
  period_month?: number | null
  period_quarter?: number | null
}

interface GSTClientYearPageProps {
  clientId: number
  year: number
}

export default function GSTClientYearPageClient({ clientId, year }: GSTClientYearPageProps) {
  const router = useRouter()
  const { user } = useAuth()
  const [client, setClient] = useState<any>(null)
  const [dataByPeriod, setDataByPeriod] = useState<Map<number, TaskRow>>(new Map())

  useEffect(() => {
    ;(async () => {
      const { data: clientData } = await supabase.from("clients").select("id,name,managed_by,filing_type").eq("id", clientId).single()
      setClient(clientData)
      
      const filingType = (clientData?.filing_type || "monthly").toString().toLowerCase()
      const isQuarterly = filingType === "quarterly" || filingType === "composition"
      
      const { data: rows } = await supabase
        .from("gst_tasks")
        .select("period_month,period_quarter,bill_received,bill_received_nil,bill_entered,bill_entered_nil,submitted,gst3b,gstr1")
        .eq("client_id", clientId)
        .eq("year", year)

      const m = new Map<number, TaskRow>()
      ;(rows || []).forEach((r: any) => {
        // Use period_quarter for quarterly clients, period_month for monthly clients
        const key = isQuarterly ? r.period_quarter : r.period_month
        if (key) {
          m.set(key, {
            bill_received: r.bill_received,
            bill_received_nil: r.bill_received_nil || false,
            bill_entered: r.bill_entered,
            bill_entered_nil: r.bill_entered_nil || false,
            submitted: r.submitted,
            gst3b: r.gst3b,
            gstr1: r.gstr1,
            period_month: r.period_month,
            period_quarter: r.period_quarter,
          })
        }
      })
      setDataByPeriod(m)
    })()
  }, [clientId, year])

  const filingType = useMemo(() => (client?.filing_type || "monthly").toString().toLowerCase(), [client])
  const isQuarterly = useMemo(() => filingType === "quarterly" || filingType === "composition", [filingType])
  
  const periods = useMemo(() => {
    return isQuarterly 
      ? Array.from({ length: 4 }, (_, i) => i + 1) // Q1, Q2, Q3, Q4
      : Array.from({ length: 12 }, (_, i) => i + 1) // Jan-Dec
  }, [isQuarterly])
  
  const currentDate = useMemo(() => new Date(), [])
  const currentYear = currentDate.getFullYear()
  const currentMonth = currentDate.getMonth() + 1
  const currentQuarter = Math.floor((currentMonth - 1) / 3) + 1

  const goPrev = () => {
    const newYear = year - 1
    if (newYear >= 2023) {
      router.push(`/dashboard/gst-task/client?id=${clientId}&year=${newYear}`)
    }
  }
  const goNext = () => {
    router.push(`/dashboard/gst-task/client?id=${clientId}&year=${year + 1}`)
  }

  const isAllFieldsFilled = (period: number) => {
    const d = dataByPeriod.get(period)
    if (!d) return false // No data = not filled = red card
    
    // Check all required fields are filled
    const hasSubmitted = Boolean(d.submitted && d.submitted.trim() !== "")
    const hasGst3b = Boolean(d.gst3b && d.gst3b.trim() !== "")
    const hasGstr1 = Boolean(d.gstr1 && d.gstr1.trim() !== "")
    // Bill received is filled ONLY if it has an actual date (NIL does NOT count as completion)
    // NIL is just a marker, not a sign of completion - card stays red if no date
    const hasBillReceived = Boolean(d.bill_received)
    // Bill entered is filled ONLY if it has an actual date (NIL does NOT count as completion)
    // NIL is just a marker, not a sign of completion - card stays red if no date
    const hasBillEntered = Boolean(d.bill_entered)
    
    // All 5 fields must be filled for green card, otherwise red
    // Dates must have actual values, not just NIL checked
    return hasSubmitted && hasGst3b && hasGstr1 && hasBillReceived && hasBillEntered
  }

  const isCurrentPeriod = (period: number) => {
    if (year !== currentYear) return false
    return isQuarterly ? period === currentQuarter : period === currentMonth
  }

  // Shell state
  const allowedNav = getAllowedNavItems(user?.role, user?.tabPermissions as any)
  const navItems = buildNavDefinitions(allowedNav)

  const content = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <button
          className="px-3 py-1.5 rounded-md border bg-background border-border"
          onClick={() => router.back()}
        >
          ← Back
        </button>
        <div className="text-xl font-semibold">{client?.name || "Client"} — GST Task</div>
        <div className="flex items-center gap-3">
          <button className="px-3 py-1.5 rounded-md border bg-background border-border" onClick={goPrev}>
            ← Prev
          </button>
          <div className="text-lg font-semibold">{year}</div>
          <button className="px-3 py-1.5 rounded-md border bg-background border-border" onClick={goNext}>
            Next →
          </button>
        </div>
      </div>

      <div className={`grid ${isQuarterly ? 'grid-cols-2' : 'grid-cols-4'} gap-3`}>
        {periods.map((period) => {
          const d = dataByPeriod.get(period)
          
          // Label: "Q1", "Q2" for quarterly; "January", "February" for monthly
          // Hide year if before 2023
          const label = isQuarterly 
            ? (year < 2023 ? `Q${period}` : `Q${period} ${year}`)
            : (year < 2023 
                ? new Date(year, period - 1, 1).toLocaleString(undefined, { month: "long" })
                : new Date(year, period - 1, 1).toLocaleString(undefined, { month: "long", year: "numeric" }))
          
          // For quarterly, navigate with first month of the quarter
          const navigationMonth = isQuarterly ? (period - 1) * 3 + 1 : period
          
          const allFilled = isAllFieldsFilled(period)
          const current = isCurrentPeriod(period)
          
          let cardClasses = "p-3 border transition-all cursor-pointer hover:border-primary/50 hover:shadow-md"
          
          if (allFilled) {
            // Green if all fields are filled
            cardClasses += " border-emerald-500/50 bg-emerald-500/10"
          } else {
            // Red if any field is missing
            cardClasses += " border-red-500/50 bg-red-500/10"
          }
          
          if (current) {
            cardClasses += " ring-2 ring-primary/50 ring-offset-2 ring-offset-background"
          }
          
          const getStatusBadgeClasses = (value?: string | null) => {
            if (!value) return "bg-muted/40 text-muted-foreground border-border"
            const v = value.toLowerCase()
            if (v === "submitted") return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
            if (v === "challan") return "bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/30"
            if (v === "filed") return "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
            if (v === "not filed") return "bg-red-500/15 text-red-600 dark:text-red-400 border-red-500/30"
            if (v === "nil return filed") return "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30"
            return "bg-muted/40 text-muted-foreground border-border"
          }

          const formatStatusValue = (value?: string | null) => {
            if (!value || value.trim() === "") return "-"
            return value
          }

          return (
            <Card
              key={period}
              className={cardClasses}
              onClick={() => router.push(`/dashboard/gst-task/client?id=${clientId}&year=${year}&month=${navigationMonth}&view=edit`)}
            >
              <div className="text-left font-semibold text-foreground mb-3 text-sm">
                {label}
              </div>
              
              {/* GST Status Fields - Horizontal Layout */}
              <div className="grid grid-cols-3 gap-2 mb-3">
                <div>
                  <div className="text-[10px] text-muted-foreground mb-1">Submitted</div>
                  <div className={`px-2 py-1.5 rounded-md border text-xs font-medium ${getStatusBadgeClasses(d?.submitted)}`}>
                    {formatStatusValue(d?.submitted)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground mb-1">GST3B</div>
                  <div className={`px-2 py-1.5 rounded-md border text-xs font-medium ${getStatusBadgeClasses(d?.gst3b)}`}>
                    {formatStatusValue(d?.gst3b)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-muted-foreground mb-1">GSTR1</div>
                  <div className={`px-2 py-1.5 rounded-md border text-xs font-medium ${getStatusBadgeClasses(d?.gstr1)}`}>
                    {formatStatusValue(d?.gstr1)}
                  </div>
                </div>
              </div>

              {/* Bill Information */}
              <div className="mt-3 pt-3 border-t border-border/50 text-[10px] text-foreground/80 space-y-1">
                <div>
                  Bill Received: {
                    d?.bill_received_nil 
                      ? "NIL" 
                      : d?.bill_received 
                        ? new Date(d.bill_received).toLocaleDateString() 
                        : "-"
                  }
                </div>
                <div>
                  Bill Entered: {
                    d?.bill_entered_nil 
                      ? "NIL" 
                      : d?.bill_entered 
                        ? new Date(d.bill_entered).toLocaleDateString() 
                        : "-"
                  }
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )

  if (!user) return content

  return (
    <AppShell
      navItems={navItems}
      activeNav={"gst-task" as NavItem}
      onSelectNavAction={(nav) => router.push(`/?nav=${nav}`)}
      onLogoutAction={() => router.push("/login")}
      user={user}
      headerTitle="GST Task"
      headerSubtitle={`Client: ${client?.name || ""} - ${year}`}
    >
      {content}
    </AppShell>
  )
}

