"use client"

import { Suspense } from "react"
import { useSearchParams } from "next/navigation"
import GSTClientYearPageClient from "@/components/gst/GSTClientYearPage.client"
import GSTClientMonthPageClient from "@/components/gst/GSTClientMonthPage.client"

export default function GSTClientPage() {
  return (
    <Suspense fallback={<div className="flex items-center justify-center min-h-screen">Loading...</div>}>
      <GSTClientPageWrapper />
    </Suspense>
  )
}

function GSTClientPageWrapper() {
  const searchParams = useSearchParams()
  const id = searchParams.get("id")
  const year = searchParams.get("year")
  const month = searchParams.get("month")
  const view = searchParams.get("view")

  // If view=edit and month is provided, show the edit form
  if (view === "edit" && id && year && month) {
    return <GSTClientMonthPageClient clientId={Number(id)} year={Number(year)} month={Number(month)} />
  }

  // Otherwise, show the year calendar view
  if (id && year) {
    return <GSTClientYearPageClient clientId={Number(id)} year={Number(year)} />
  }

  return (
    <div className="flex items-center justify-center min-h-screen">
      <p className="text-muted-foreground">Invalid parameters. Please select a client.</p>
    </div>
  )
}













