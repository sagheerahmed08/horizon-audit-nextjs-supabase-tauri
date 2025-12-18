"use client"

import { Suspense } from "react"
import ClientPageWrapper from "@/components/clients/ClientPageWrapper"

function LoadingFallback() {
  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-muted-foreground">Loading client details...</div>
    </div>
  )
}

export default function ClientsPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ClientPageWrapper />
    </Suspense>
  )
}

