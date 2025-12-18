import type { SupabaseClient } from "@supabase/supabase-js"

export const SOP_BUCKET = "sop-files"

export const SOP_CATEGORIES = [
  "auditing",
  "operations",
  "compliance",
  "documentation",
  "training",
  "quality assurance",
] as const

export type SopCategory = (typeof SOP_CATEGORIES)[number]

export const SOP_STATUSES = ["draft", "active", "achieved"] as const
export type SopStatus = (typeof SOP_STATUSES)[number]

export interface SopRecord {
  id: string
  title: string
  category: SopCategory
  status: SopStatus
  summary?: string | null
  currentVersion: string
  downloadVersion?: string
  lastUpdated: string
}

export interface SopFileRecord {
  id: string
  sop_id: string
  file_name: string
  file_url: string
  file_path: string | null
  version: string
  notes: string | null
  created_at: string
}

export interface SopFilters {
  status: "all" | SopStatus
  category: "all" | SopCategory
}

export interface SopSearchState {
  query: string
  filters: SopFilters
  page: number
}

export type SupabaseClientType = SupabaseClient


