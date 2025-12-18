"use client"

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

import type { OwnerOption } from "../types"

interface OwnerFilterControlProps {
  role: string
  ownerFilter: string
  setOwnerFilter: (value: string) => void
  isFounder: boolean
  isStaffOrCashier: boolean
  currentUserName: string
  currentUserFullName: string | null
  currentUserOwnerId: string
  ownerOptions: OwnerOption[]
  founderUsernames: string[]
  staffAndCashierUsernames: string[]
}

export function OwnerFilterControl({
  role,
  ownerFilter,
  setOwnerFilter,
  isFounder,
  isStaffOrCashier,
  currentUserName,
  currentUserFullName,
  currentUserOwnerId,
  ownerOptions,
  founderUsernames,
  staffAndCashierUsernames,
}: OwnerFilterControlProps) {
  if (role === "intern") {
    return null
  }

  const renderTabs = (options: Array<{ value: string; label: string }>, label: string) => (
    <div className="flex flex-col gap-2 w-full sm:w-auto">
      <span className="text-xs uppercase tracking-wide text-muted-foreground font-medium">{label}</span>
      <Tabs value={ownerFilter} onValueChange={setOwnerFilter} className="w-full">
        <TabsList className="flex flex-wrap justify-start gap-1.5 sm:gap-2 rounded-full bg-muted/40 p-1">
          {options.map((option) => (
            <TabsTrigger
              key={option.value}
              value={option.value}
              className="rounded-full px-3 py-2 sm:py-1.5 text-xs sm:text-sm data-[state=active]:bg-background data-[state=active]:text-foreground min-h-[36px] sm:min-h-0"
            >
              {option.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>
    </div>
  )

  if (isFounder) {
    const founderPeers = ownerOptions
      .filter((option) => option.role === "founder" && option.username !== currentUserOwnerId)
      .map((option) => ({
        value: option.username,
        label: option.fullName?.trim() || option.username,
      }))

    const currentUserLabel =
      currentUserFullName?.trim() || currentUserName || currentUserOwnerId || "My meetings"

    const options: Array<{ value: string; label: string }> = [{ value: "self", label: currentUserLabel }]

    if (founderPeers.length > 0) {
      options.push(...founderPeers)
    }

    if (staffAndCashierUsernames.length > 0) {
      options.push({ value: "team", label: "Staff & Cashier" })
    }

    return renderTabs(options, "Users")
  }

  if (isStaffOrCashier) {
    const options: Array<{ value: string; label: string }> = [{ value: "self", label: "My meetings" }]
    if (founderUsernames.length > 0) {
      options.push({ value: "founder", label: "Founder meetings" })
    }

    return renderTabs(options, "Filter")
  }

  return null
}

