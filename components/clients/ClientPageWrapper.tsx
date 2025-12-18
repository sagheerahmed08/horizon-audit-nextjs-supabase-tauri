"use client"

import { useSearchParams } from "next/navigation"
import ClientDetailsPage from "./ClientDetailsPage"
import ClientTransactionsPage from "./ClientTransactionsPage"

export default function ClientPageWrapper() {
  const searchParams = useSearchParams()
  const view = searchParams?.get("view") ?? null
  const clientId = searchParams?.get("id") ?? null
  
  // If no client ID, show a message or redirect
  if (!clientId) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <h1 className="text-2xl font-semibold mb-2">No Client Selected</h1>
          <p className="text-muted-foreground">Please select a client to view details.</p>
        </div>
      </div>
    )
  }
  
  // If view=transactions, show transactions view, otherwise show details view
  if (view === "transactions") {
    return <ClientTransactionsPage />
  }
  
  return <ClientDetailsPage />
}









