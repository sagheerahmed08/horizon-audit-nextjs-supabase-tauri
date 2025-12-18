import type { PostgrestSingleResponse } from "@supabase/supabase-js"
import { SOP_BUCKET, type SopCategory, type SopFileRecord, type SopRecord, type SopStatus } from "./types"

export const SOP_ALLOWED_EXTENSIONS = ["pdf", "doc", "docx"] as const

export interface SopTableRow {
  id: number
  title: string
  category: SopCategory | null
  status: SopStatus | "archived" | null
  summary: string | null
  version: string | null
  download_version: string | null
  last_updated: string
}

export interface SopFileTableRow {
  id: number
  sop_id: number
  file_name: string
  file_url: string
  file_path: string | null
  version: string
  notes: string | null
  created_at: string
}

export function nextMinorVersion(current: string) {
  const numeric = current.replace(/^v/i, "")
  const [major, minor = "0"] = numeric.split(".")
  const majorNumber = Number.parseInt(major, 10) || 1
  const minorNumber = Number.parseInt(minor, 10)
  const nextMinor = Number.isNaN(minorNumber) ? 1 : minorNumber + 1
  return `v${majorNumber}.${nextMinor}`
}

export function sanitizeFileName(name: string) {
  return name.replace(/[^a-zA-Z0-9._-]/g, "_")
}

export function mapSopRowToRecord(row: SopTableRow): SopRecord {
  const status = row.status === "archived" ? "achieved" : (row.status ?? "draft")
  const category = (row.category ?? "auditing") as SopCategory
  const version = row.version?.startsWith("v") ? row.version : `v${row.version ?? "1.0"}`
  const downloadVersion = row.download_version
    ? row.download_version.startsWith("v")
      ? row.download_version
      : `v${row.download_version}`
    : undefined

  return {
    id: String(row.id),
    title: row.title,
    category,
    status,
    summary: row.summary,
    currentVersion: version,
    downloadVersion,
    lastUpdated: row.last_updated,
  }
}

export function mapSopFileRowToRecord(row: SopFileTableRow): SopFileRecord {
  return {
    id: String(row.id),
    sop_id: String(row.sop_id),
    file_name: row.file_name,
    file_url: row.file_url,
    file_path: row.file_path,
    version: row.version.startsWith("v") ? row.version : `v${row.version}`,
    notes: row.notes,
    created_at: row.created_at,
  }
}

export function getStoragePathFromUrl(url: string) {
  try {
    const parsed = new URL(url)
    const marker = `/storage/v1/object/public/${SOP_BUCKET}/`
    const index = parsed.pathname.indexOf(marker)
    if (index === -1) return null
    return decodeURIComponent(parsed.pathname.slice(index + marker.length))
  } catch (error) {
    console.warn("Unable to parse storage path from URL", error)
    return null
  }
}

export function assertSupabaseResponse<T>(response: PostgrestSingleResponse<T>) {
  if (response.error) {
    throw response.error
  }
  return response.data
}


