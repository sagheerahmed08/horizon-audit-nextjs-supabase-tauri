export type QuotationStatus = "draft" | "sent" | "accepted" | "rejected"

export const STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: "Draft",
  sent: "Pending",
  accepted: "Accepted",
  rejected: "Rejected",
}

export const QUICK_DATE_RANGES = {
  today: () => {
    const now = new Date()
    const start = new Date(now)
    start.setHours(0, 0, 0, 0)
    const end = new Date(now)
    end.setHours(23, 59, 59, 999)
    return { start, end }
  },
  week: () => {
    const now = new Date()
    const start = new Date(now)
    start.setDate(now.getDate() - now.getDay())
    start.setHours(0, 0, 0, 0)
    const end = new Date(start)
    end.setDate(start.getDate() + 6)
    end.setHours(23, 59, 59, 999)
    return { start, end }
  },
  month: () => {
    const now = new Date()
    const start = new Date(now.getFullYear(), now.getMonth(), 1)
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    start.setHours(0, 0, 0, 0)
    end.setHours(23, 59, 59, 999)
    return { start, end }
  },
  year: () => {
    const now = new Date()
    const start = new Date(now.getFullYear(), 0, 1)
    const end = new Date(now.getFullYear(), 11, 31)
    start.setHours(0, 0, 0, 0)
    end.setHours(23, 59, 59, 999)
    return { start, end }
  },
} as const

export const formatCurrency = (amount: number) => `₹${amount.toFixed(2)}`

export const formatDisplayDate = (dateString: string | null | undefined) => {
  if (!dateString) return "—"
  const parsed = new Date(dateString)
  if (Number.isNaN(parsed.getTime())) return "—"
  return parsed.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  })
}

export function numberToWords(num: number) {
  const a = ["", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen"]
  const b = ["", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"]
  const str = Math.floor(num).toString().padStart(9, "0")
  const regex = /^([0-9]{2})([0-9]{2})([0-9]{2})([0-9]{1})([0-9]{2})$/
  const match = regex.exec(str)
  if (!match) return ""
  const [, n1, n2, n3, n4, n5] = match.map(Number)
  let words = ""
  const toWords = (n: number) => (n < 20 ? a[n] : `${b[Math.floor(n / 10)]}${n % 10 ? ` ${a[n % 10]}` : ""}`)
  if (n1) words += `${toWords(n1)} crore `
  if (n2) words += `${toWords(n2)} lakh `
  if (n3) words += `${toWords(n3)} thousand `
  if (n4) words += `${toWords(n4)} hundred `
  if (n5) words += `${words ? "and " : ""}${toWords(n5)}`
  words = words.trim()
  return words ? `${words.charAt(0).toUpperCase()}${words.slice(1)} Only` : "Zero Only"
}

export const getStatusBadgeClasses = (status: QuotationStatus) => {
  switch (status) {
    case "draft":
      return "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30"
    case "sent":
      return "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30"
    case "accepted":
      return "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
    case "rejected":
    default:
      return "bg-red-500/20 text-red-700 dark:text-red-400 border-red-500/30"
  }
}

export const generateQuotationNumber = (quotes: Array<{ number: string }>) => {
  const year = new Date().getFullYear()
  const maxNum =
    quotes
      .filter((q) => q.number.startsWith(`Q${year}-`))
      .map((q) => Number.parseInt(q.number.split("-")[1], 10))
      .sort((a, b) => b - a)[0] || 0
  return `Q${year}-${String(maxNum + 1).padStart(3, "0")}`
}
