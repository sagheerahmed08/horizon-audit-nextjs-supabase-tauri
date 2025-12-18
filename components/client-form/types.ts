"use client"

import type { ClientFormValues } from "@/components/clients/form/schema"

export const STEP_ORDER = ["basic", "tax", "access", "other"] as const

export type StepKey = (typeof STEP_ORDER)[number]

export type ClientFormErrors = Partial<Record<keyof ClientFormValues, string>>

export type UserOption = { username: string; fullName: string | null }
