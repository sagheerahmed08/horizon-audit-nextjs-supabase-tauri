/**
 * Date utility functions for Income Tax module
 */

/**
 * Format financial year string (e.g., "2024-25")
 */
export function formatFinancialYear(startYear: number): string {
  const endYear = (startYear + 1).toString().slice(-2)
  return `${startYear}-${endYear}`
}

/**
 * Get current financial year based on date
 * Financial year: April to March (April 1 to March 31)
 */
export function getCurrentFinancialYear(): string {
  const now = new Date()
  const month = now.getMonth() + 1 // 1-12
  const year = now.getFullYear()
  
  // April (4) to December (12): Current year is the start year
  // January (1) to March (3): Previous year is the start year
  const startYear = month >= 4 ? year : year - 1
  return formatFinancialYear(startYear)
}

/**
 * Parse financial year string to start year number
 */
export function parseFinancialYear(fyString: string): number | null {
  const match = fyString.match(/^(\d{4})-\d{2}$/)
  if (!match) return null
  return parseInt(match[1], 10)
}

/**
 * Generate list of financial years from start to current
 */
export function generateFinancialYears(startYear: number = 2023): string[] {
  const currentFY = parseFinancialYear(getCurrentFinancialYear())
  if (!currentFY) return []
  
  const years: string[] = []
  for (let year = startYear; year <= currentFY; year++) {
    years.push(formatFinancialYear(year))
  }
  
  return years.reverse() // Most recent first
}

/**
 * Format date for display (short format)
 */
export function formatDisplayDate(dateString: string | null | undefined): string {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    return date.toLocaleDateString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
    })
  } catch {
    return ""
  }
}

/**
 * Format datetime for display (with time)
 */
export function formatDisplayDateTime(dateString: string | null | undefined): string {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    return date.toLocaleString("en-IN", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  } catch {
    return ""
  }
}

/**
 * Format date for input (YYYY-MM-DD)
 */
export function formatDateForInput(dateString: string | null | undefined): string {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    return date.toISOString().split("T")[0]
  } catch {
    return ""
  }
}

/**
 * Format datetime for input (datetime-local format)
 */
export function formatDateTimeForInput(dateString: string | null | undefined): string {
  if (!dateString) return ""
  try {
    const date = new Date(dateString)
    return date.toISOString().slice(0, 16)
  } catch {
    return ""
  }
}




