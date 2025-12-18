import type { Meridiem } from "../types"

export const HOURS: readonly string[] = Array.from({ length: 12 }, (_, index) =>
  String(index + 1).padStart(2, "0"),
)

export const MINUTES: readonly string[] = Array.from({ length: 12 }, (_, index) =>
  String(index * 5).padStart(2, "0"),
)

export const MERIDIEMS: readonly Meridiem[] = ["AM", "PM"]

export function normalizeHour(hour: string): string {
  const parsed = Number(hour)
  if (!Number.isFinite(parsed) || parsed < 1) return "01"
  if (parsed > 12) {
    const normalized = ((parsed - 1) % 12) + 1
    return String(normalized).padStart(2, "0")
  }
  return String(parsed).padStart(2, "0")
}

export function normalizeMinute(minute: string): string {
  const parsed = Number(minute)
  if (!Number.isFinite(parsed) || parsed < 0) return "00"
  if (parsed > 59) return "55"
  const rounded = Math.round(parsed / 5) * 5
  return String(rounded).padStart(2, "0")
}

export function normalizeMeridiem(meridiem: string): Meridiem {
  return meridiem?.toUpperCase() === "PM" ? "PM" : "AM"
}

export function formatTimeString(hour: string, minute: string, meridiem: Meridiem): string {
  const normalizedHour = normalizeHour(hour)
  const normalizedMinute = normalizeMinute(minute)
  const normalizedMeridiem = normalizeMeridiem(meridiem)
  const hourNumber = Number(normalizedHour)
  return `${hourNumber}:${normalizedMinute} ${normalizedMeridiem}`
}

export function getTimeComponents(time: string | null | undefined): {
  hour: string
  minute: string
  meridiem: Meridiem
} {
  if (typeof time === "string") {
    const match = time.trim().match(/(\d{1,2}):(\d{2})\s*(am|pm)?/i)
    if (match) {
      const hour = normalizeHour(match[1])
      const minute = normalizeMinute(match[2])
      const meridiem = normalizeMeridiem(match[3] ?? "AM")
      return { hour, minute, meridiem }
    }
  }
  return { hour: "10", minute: "00", meridiem: "AM" }
}

export function parseTimeString(value: string): number | null {
  if (!value) return null
  const trimmed = value.trim().toLowerCase()
  if (!trimmed) return null

  const match = trimmed.match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/)
  if (!match) return null

  let hours = Number(match[1])
  const minutes = match[2] ? Number(match[2]) : 0
  const meridiem = match[3]

  if (Number.isNaN(hours) || Number.isNaN(minutes)) {
    return null
  }

  if (meridiem) {
    if (hours === 12) {
      hours = meridiem === "am" ? 0 : 12
    } else if (meridiem === "pm") {
      hours += 12
    }
  } else if (hours >= 24 || minutes >= 60) {
    return null
  }

  return hours * 60 + minutes
}

export function parseTimeRange(value: string, fallbackDurationMinutes: number): [number, number] | null {
  if (!value) return null
  const parts = value.split("-").map((part) => part.trim()).filter(Boolean)
  if (parts.length === 0) return null

  const start = parseTimeString(parts[0])
  if (start === null) return null

  let end = parts.length > 1 ? parseTimeString(parts[1]) : null
  if (end === null || end <= start) {
    end = start + fallbackDurationMinutes
  }

  return [start, end]
}

export function timeRangesOverlap(rangeA: [number, number], rangeB: [number, number]): boolean {
  return rangeA[0] < rangeB[1] && rangeB[0] < rangeA[1]
}

export function enforceDescriptionLimit(text: string, maxLength: number) {
  if (text.length <= maxLength) {
    return { value: text, limited: false }
  }
  return { value: text.slice(0, maxLength), limited: true }
}

