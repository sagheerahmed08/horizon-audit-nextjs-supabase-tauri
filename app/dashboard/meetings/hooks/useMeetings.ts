"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import type { ChangeEvent } from "react"

import { supabase } from "@/lib/supabase"
import { useToast } from "@/hooks/use-toast"
import type { UserRole } from "@/lib/auth-context"

import { Meeting, MeetingFormState, MeetingStats, OwnerOption, UserRecord } from "../types"

export interface MeetingStatusVisual {
  label: string
  pill: string
  dot: string
  dayContainer: string
  dayDate: string
}
import {
  enforceDescriptionLimit,
  formatTimeString,
  getTimeComponents,
  parseTimeRange,
  timeRangesOverlap,
} from "../utils/time"

const STATUS_VISUALS: Record<string, MeetingStatusVisual> = {
  scheduled: {
    label: "Scheduled",
    pill: "bg-sky-500/15 text-sky-900 dark:text-sky-50 border border-sky-500/30 hover:bg-sky-500/20",
    dot: "bg-sky-400",
    dayContainer:
      "bg-gradient-to-br from-sky-500/15 to-sky-500/5 border-sky-500/40 hover:border-sky-500/60",
    dayDate: "text-sky-700 dark:text-sky-200 font-semibold",
  },
  completed: {
    label: "Completed",
    pill: "bg-emerald-500/15 text-emerald-900 dark:text-emerald-50 border border-emerald-500/30 hover:bg-emerald-500/20",
    dot: "bg-emerald-400",
    dayContainer:
      "bg-gradient-to-br from-emerald-500/15 to-emerald-500/5 border-emerald-500/40 hover:border-emerald-500/60",
    dayDate: "text-emerald-700 dark:text-emerald-200 font-semibold",
  },
  cancelled: {
    label: "Cancelled",
    pill: "bg-rose-500/15 text-rose-900 dark:text-rose-50 border border-rose-500/30 hover:bg-rose-500/20",
    dot: "bg-rose-400",
    dayContainer:
      "bg-gradient-to-br from-rose-500/15 to-rose-500/5 border-rose-500/40 hover:border-rose-500/60",
    dayDate: "text-rose-700 dark:text-rose-200 font-semibold",
  },
  default: {
    label: "Other",
    pill: "bg-slate-500/15 text-slate-900 dark:text-slate-50 border border-slate-500/30 hover:bg-slate-500/20",
    dot: "bg-slate-400",
    dayContainer:
      "bg-gradient-to-br from-slate-500/10 to-slate-500/0 border-slate-500/30 hover:border-slate-500/50",
    dayDate: "text-slate-600 dark:text-slate-200 font-semibold",
  },
}

interface UseMeetingsResult {
  meetings: Meeting[]
  visibleMeetings: Meeting[]
  loading: boolean
  viewMode: "calendar" | "day"
  setViewMode: (mode: "calendar" | "day") => void
  selectedDate: string | null
  setSelectedDate: (date: string | null) => void
  showDialog: boolean
  setShowDialog: (value: boolean) => void
  editingMeeting: Meeting | null
  openDialog: (meeting?: Meeting, date?: string) => void
  saveMeeting: () => Promise<void>
  deleteMeeting: (id: string) => Promise<void>
  updateMeetingStatus: (id: string, newStatus: "scheduled" | "completed" | "cancelled") => Promise<void>
  canCreate: boolean
  canManageMeeting: (meeting?: Meeting | null) => boolean
  stats: MeetingStats
  ownerFilter: string
  setOwnerFilter: (value: string) => void
  ownerOptions: OwnerOption[]
  assignableOwners: OwnerOption[]
  founderUsernames: string[]
  staffAndCashierUsernames: string[]
  currentMonth: Date
  navigateMonth: (direction: "prev" | "next") => void
  goToToday: () => void
  daysInMonth: number
  firstDayOfMonth: number
  dayNames: string[]
  monthNames: string[]
  viewDayMeetings: (date: Date) => void
  goBackToCalendar: () => void
  dayMeetings: Meeting[]
  formatDateDisplay: (dateString: string) => string
  getStatusBadge: (status: string) => string
  getStatusVisual: (status: string) => MeetingStatusVisual
  getCalendarDayStyles: (meetings: Meeting[], isCurrentDay: boolean) => {
    container: string
    date: string
  }
  getMeetingsForDate: (date: Date) => Meeting[]
  isToday: (date: Date) => boolean
  getOwnerDisplayName: (username: string) => string
  formData: MeetingFormState
  handleFormChange: <K extends keyof MeetingFormState>(key: K, value: MeetingFormState[K]) => void
  handleDescriptionChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  descriptionLimitReached: boolean
  currentUserName: string
  currentUserFullName: string | null
  currentUserOwnerId: string
  isFounder: boolean
  isStaffOrCashier: boolean
}

export function useMeetings(user: { username?: string; full_name?: string | null; role?: UserRole } | null): UseMeetingsResult {
  const { toast } = useToast()

  const currentUserName = useMemo(
    () => (user?.full_name?.trim() ? user.full_name!.trim() : user?.username || ""),
    [user],
  )
  const currentUserFullName = user?.full_name?.trim() || null
  const currentUserUsername = user?.username || ""
  const currentUserOwnerId = currentUserUsername || currentUserName
  const role = user?.role || ""
  const isFounder = role === "founder"
  const isStaffOrCashier = role === "staff" || role === "cashier"
  const ownerFilterDefault = "self"

  const [meetings, setMeetings] = useState<Meeting[]>([])
  const [users, setUsers] = useState<UserRecord[]>([])
  const [founderUsers, setFounderUsers] = useState<UserRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [showDialog, setShowDialog] = useState(false)
  const [editingMeeting, setEditingMeeting] = useState<Meeting | null>(null)
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [viewMode, setViewMode] = useState<"calendar" | "day">("calendar")
  const [currentMonth, setCurrentMonth] = useState(new Date())
  const [ownerFilter, setOwnerFilter] = useState<string>(ownerFilterDefault)
  const [descriptionLimitReached, setDescriptionLimitReached] = useState(false)
  const [formData, setFormDataState] = useState<MeetingFormState>({
    title: "",
    description: "",
    date: new Date().toISOString().split("T")[0],
    timeHour: "10",
    timeMinute: "00",
    timeMeridiem: "AM",
    location: "",
    attendees: "",
    client_name: "",
    owner_username: "",
  })

  useEffect(() => {
    setOwnerFilter(ownerFilterDefault)
  }, [ownerFilterDefault])

  useEffect(() => {
    if (!isFounder) return
    const loadUsers = async () => {
      const { data } = await supabase
        .from("users")
        .select("username, full_name, role")
        .eq("is_active", true)
        .order("full_name", { ascending: true })
      if (data) {
        const casted = data as UserRecord[]
        setUsers(casted)
        setFounderUsers(casted.filter((record) => record.role === "founder"))
      }
    }
    loadUsers()
  }, [isFounder])

  useEffect(() => {
    if (!isStaffOrCashier) return
    const loadFounders = async () => {
      const { data } = await supabase
        .from("users")
        .select("username, full_name, role")
        .eq("role", "founder")
        .eq("is_active", true)
        .order("full_name", { ascending: true })
      if (data) {
        setFounderUsers(data as UserRecord[])
      }
    }
    loadFounders()
  }, [isStaffOrCashier])

  useEffect(() => {
    if (role === "intern") {
      setMeetings([])
      setLoading(false)
      return
    }

    const load = async () => {
      const { data, error } = await supabase
        .from("meetings")
        .select(`
          id,
          title,
          description,
          date,
          time,
          location,
          attendees,
          status,
          client_name,
          owner_username
        `)
        .order("date", { ascending: true })
      if (!error && data) {
        setMeetings(
          data.map((m: any) => {
            const attendeesList = Array.isArray(m.attendees) ? m.attendees : []
            const fallbackOwner = m.owner_username || (attendeesList.length > 0 ? attendeesList[0] : "")
            return {
              id: String(m.id),
              title: m.title,
              description: m.description,
              date: m.date,
              time: m.time,
              location: m.location,
              attendees: attendeesList,
              status: m.status,
              client_name: m.client_name || null,
              owner_username: fallbackOwner,
            }
          }),
        )
      }
      setLoading(false)
    }
    load()
    const channel = supabase
      .channel("meetings-changes")
      .on("postgres_changes", { event: "*", schema: "public", table: "meetings" }, () => load())
      .subscribe()
    return () => {
      supabase.removeChannel(channel)
    }
  }, [role])

  const founderUsernames = useMemo(
    () => founderUsers.map((founderUser) => founderUser.username),
    [founderUsers],
  )
  const staffAndCashierUsernames = useMemo(
    () => users.filter((u) => u.role === "staff" || u.role === "cashier").map((user) => user.username),
    [users],
  )
  const founderUsernamesKey = useMemo(() => founderUsernames.join("|"), [founderUsernames])
  const staffAndCashierUsernamesKey = useMemo(
    () => staffAndCashierUsernames.join("|"),
    [staffAndCashierUsernames],
  )

  useEffect(() => {
    if (!isFounder && ownerFilter === "founder" && founderUsernames.length === 0) {
      setOwnerFilter("self")
    }
  }, [isFounder, ownerFilter, founderUsernames.length])

  const visibleMeetings = useMemo(() => {
    if (role === "intern") {
      return []
    }
    if (isFounder) {
      if (ownerFilter === "self") {
        return meetings.filter((meeting) => meeting.owner_username === currentUserOwnerId)
      }
      if (ownerFilter === "team") {
        if (staffAndCashierUsernames.length === 0) return []
        return meetings.filter((meeting) => staffAndCashierUsernames.includes(meeting.owner_username))
      }
      return meetings.filter((meeting) => meeting.owner_username === ownerFilter)
    }
    if (isStaffOrCashier) {
      if (ownerFilter === "founder") {
        if (founderUsernames.length === 0) return []
        return meetings.filter((meeting) => founderUsernames.includes(meeting.owner_username))
      }
      return meetings.filter((meeting) => meeting.owner_username === currentUserOwnerId)
    }
    return meetings
  }, [
    meetings,
    ownerFilter,
    isFounder,
    isStaffOrCashier,
    founderUsernames,
    currentUserOwnerId,
    staffAndCashierUsernames,
    role,
  ])

  const ownerOptions = useMemo(() => {
    if (!isFounder) return []
    const map = new Map<string, OwnerOption>()
    users.forEach((userRecord) => {
      if (userRecord.role === "intern") return
      map.set(userRecord.username, {
        username: userRecord.username,
        fullName: userRecord.full_name,
        role: userRecord.role,
      })
    })
    meetings.forEach((meeting) => {
      if (!map.has(meeting.owner_username)) {
        map.set(meeting.owner_username, {
          username: meeting.owner_username,
          fullName: meeting.owner_username,
          role: undefined,
        })
      }
    })
    return Array.from(map.values()).sort((a, b) => (a.fullName || a.username).localeCompare(b.fullName || b.username))
  }, [isFounder, users, meetings])

  const ownerOptionsKey = useMemo(
    () => ownerOptions.map((option) => option.username).join("|"),
    [ownerOptions],
  )

  const ownerDisplayNameMap = useMemo(() => {
    const map = new Map<string, string>()
    ownerOptions.forEach((option) => {
      map.set(option.username, option.fullName?.trim() || option.username)
    })
    meetings.forEach((meeting) => {
      if (!map.has(meeting.owner_username)) {
        map.set(meeting.owner_username, meeting.owner_username)
      }
    })
    return map
  }, [ownerOptions, meetings])

  const canCreate = useMemo(() => isFounder || role === "staff" || role === "cashier", [isFounder, role])

  const assignableOwners = useMemo(() => {
    const moveCurrentUserFirst = (list: OwnerOption[]) => {
      if (!currentUserOwnerId) {
        return list
      }
      const currentUserEntry = list.find((option) => option.username === currentUserOwnerId)
      if (!currentUserEntry) {
        return list
      }
      const remaining = list.filter((option) => option.username !== currentUserOwnerId)
      return [currentUserEntry, ...remaining]
    }

    if (isFounder) {
      const filtered = ownerOptions.filter((option) => option.role !== "intern")
      const sorted = filtered.sort((a, b) => (a.fullName || a.username).localeCompare(b.fullName || b.username))
      return moveCurrentUserFirst(sorted)
    }
    if (isStaffOrCashier) {
      const entries = new Map<string, OwnerOption>()
      entries.set(currentUserOwnerId, {
        username: currentUserOwnerId,
        fullName: currentUserFullName,
        role: role,
      })
      founderUsers.forEach((founderUser) => {
        entries.set(founderUser.username, {
          username: founderUser.username,
          fullName: founderUser.full_name,
          role: founderUser.role,
        })
      })
      const sorted = Array.from(entries.values()).sort((a, b) => (a.fullName || a.username).localeCompare(b.fullName || b.username))
      return moveCurrentUserFirst(sorted)
    }
    return []
  }, [
    isFounder,
    isStaffOrCashier,
    ownerOptions,
    founderUsers,
    currentUserName,
    currentUserFullName,
    currentUserOwnerId,
    role,
  ])

  useEffect(() => {
    if (!isFounder) return
    if (!canCreate) return
    if (assignableOwners.length === 0) return
    if (assignableOwners.some((option) => option.username === formData.owner_username)) return
    const fallbackOwner =
      assignableOwners.find((option) => option.username === currentUserOwnerId) ?? assignableOwners[0]
    setFormDataState((prev) => ({ ...prev, owner_username: fallbackOwner.username }))
  }, [assignableOwners, formData.owner_username, currentUserOwnerId, canCreate, isFounder])

  useEffect(() => {
    if (role === "intern") {
      return
    }

    let validValues: string[] = []
    if (isFounder) {
      validValues = ["self"]
      if (staffAndCashierUsernames.length > 0) {
        validValues.push("team")
      }
      const otherFounders = ownerOptions
        .filter((option) => option.role === "founder" && option.username !== currentUserOwnerId)
        .map((option) => option.username)
      validValues.push(...otherFounders)
    } else if (isStaffOrCashier) {
      validValues = ["self"]
      if (founderUsernames.length > 0) {
        validValues.push("founder")
      }
    }

    if (validValues.length > 0 && !validValues.includes(ownerFilter)) {
      setOwnerFilter(validValues[0])
    }
  }, [
    founderUsernamesKey,
    isFounder,
    isStaffOrCashier,
    ownerFilter,
    ownerOptionsKey,
    role,
    staffAndCashierUsernamesKey,
    currentUserOwnerId,
  ])

  const canManageMeeting = useCallback(
    (meeting?: Meeting | null) => {
      if (isFounder) return true
      return meeting ? meeting.owner_username === currentUserOwnerId : role === "staff" || role === "cashier"
    },
    [isFounder, currentUserOwnerId, role],
  )

  const handleFormChange = useCallback(
    <K extends keyof MeetingFormState>(key: K, value: MeetingFormState[K]) => {
      setFormDataState((prev) => ({ ...prev, [key]: value }))
    },
    [],
  )

  const handleDescriptionChange = useCallback(
    (event: ChangeEvent<HTMLTextAreaElement>) => {
      const result = enforceDescriptionLimit(event.target.value, 150)
      setFormDataState((prev) => ({
        ...prev,
        description: result.value,
      }))
      setDescriptionLimitReached(result.limited)
    },
    [],
  )

  const openDialog = useCallback(
    (meeting?: Meeting, date?: string) => {
      if (meeting && !canManageMeeting(meeting)) {
        alert("You can only edit your own meetings.")
        return
      }

      if (meeting) {
        setEditingMeeting(meeting)
        const attendeesList = meeting.attendees || []
        const ensuredAttendees =
          currentUserName && !attendeesList.includes(currentUserName)
            ? [...attendeesList, currentUserName]
            : attendeesList
        const timeParts = getTimeComponents(meeting.time)
        const descriptionResult = enforceDescriptionLimit(meeting.description || "", 150)
        setDescriptionLimitReached(descriptionResult.limited)
        const meetingOwner = meeting.owner_username
        const ownerIsAssignable = assignableOwners.some((option) => option.username === meetingOwner)
        setFormDataState({
          title: meeting.title,
          description: descriptionResult.value,
          date: meeting.date,
          timeHour: timeParts.hour,
          timeMinute: timeParts.minute,
          timeMeridiem: timeParts.meridiem,
          location: meeting.location,
          attendees: ensuredAttendees.join(", "),
          client_name: meeting.client_name || "",
          owner_username: ownerIsAssignable ? meetingOwner : currentUserOwnerId,
        })
      } else {
        if (!canCreate) return
        setEditingMeeting(null)
        setDescriptionLimitReached(false)
        setFormDataState({
          title: "",
          description: "",
          date: date || new Date().toISOString().split("T")[0],
          timeHour: "10",
          timeMinute: "00",
          timeMeridiem: "AM",
          location: "",
          attendees: currentUserName,
          client_name: "",
          owner_username: currentUserOwnerId,
        })
      }
      setShowDialog(true)
    },
    [
      assignableOwners,
      canCreate,
      canManageMeeting,
      currentUserName,
      currentUserOwnerId,
    ],
  )

  const saveMeeting = useCallback(async () => {
    if (!formData.title.trim() || !formData.location.trim()) {
      alert("Please fill in all required fields")
      return
    }

    if (editingMeeting && !canManageMeeting(editingMeeting)) {
      alert("You can only edit your own meetings.")
      return
    }

    const ownerUsername = isFounder
      ? formData.owner_username || currentUserOwnerId
      : isStaffOrCashier
      ? formData.owner_username || currentUserOwnerId
      : currentUserOwnerId

    if (!ownerUsername) {
      alert("Meeting owner is required")
      return
    }

    const newMeetingRange = parseTimeRange(
      formatTimeString(formData.timeHour, formData.timeMinute, formData.timeMeridiem),
      30,
    )
    if (newMeetingRange) {
      const hasConflict = meetings.some((meeting) => {
        if (meeting.date !== formData.date) return false
        if (meeting.owner_username !== ownerUsername) return false
        if (editingMeeting && meeting.id === editingMeeting.id) return false
        const existingRange = parseTimeRange(meeting.time, 30)
        return existingRange ? timeRangesOverlap(existingRange, newMeetingRange) : false
      })

      if (hasConflict) {
        toast({
          title: "Meeting conflict",
          description: "This meeting time overlaps with another meeting for the assigned user. Please choose a different time.",
          variant: "destructive",
        })
        return
      }
    }

    const attendeesArray = formData.attendees
      .split(",")
      .map((a) => a.trim())
      .filter((a) => a.length > 0)

    if (currentUserName && !attendeesArray.includes(currentUserName)) {
      attendeesArray.push(currentUserName)
    }

    const clientNameValue = formData.client_name.trim() || null

    if (editingMeeting) {
      await supabase
        .from("meetings")
        .update({
          title: formData.title,
          description: formData.description,
          date: formData.date,
          time: formatTimeString(formData.timeHour, formData.timeMinute, formData.timeMeridiem),
          location: formData.location,
          attendees: attendeesArray,
          client_name: clientNameValue,
          owner_username: ownerUsername,
        })
        .eq("id", Number(editingMeeting.id))
    } else {
      await supabase.from("meetings").insert({
        title: formData.title,
        description: formData.description,
        date: formData.date,
        time: formatTimeString(formData.timeHour, formData.timeMinute, formData.timeMeridiem),
        location: formData.location,
        attendees: attendeesArray,
        status: "scheduled",
        client_name: clientNameValue,
        owner_username: ownerUsername,
      })
    }
    setShowDialog(false)
    if (viewMode !== "day") {
      setSelectedDate(null)
    }
  }, [
    canManageMeeting,
    currentUserName,
    currentUserOwnerId,
    editingMeeting,
    formData.attendees,
    formData.client_name,
    formData.date,
    formData.description,
    formData.location,
    formData.owner_username,
    formData.timeHour,
    formData.timeMeridiem,
    formData.timeMinute,
    formData.title,
    isFounder,
    isStaffOrCashier,
    meetings,
    toast,
    viewMode,
  ])

  const deleteMeeting = useCallback(
    async (id: string) => {
      const meeting = meetings.find((m) => m.id === id)
      if (!meeting || !canManageMeeting(meeting)) {
        alert("You can only delete your own meetings.")
        return
      }
      await supabase.from("meetings").delete().eq("id", Number(id))
    },
    [meetings, canManageMeeting],
  )

  const updateMeetingStatus = useCallback(
    async (id: string, newStatus: "scheduled" | "completed" | "cancelled") => {
      const meeting = meetings.find((m) => m.id === id)
      if (!meeting) {
        toast({
          title: "Meeting not found",
          description: "Unable to update status. The meeting could not be found.",
          variant: "destructive",
        })
        return
      }
      
      if (!isFounder && meeting.owner_username !== currentUserOwnerId) {
        toast({
          title: "Permission denied",
          description: "You can only update your own meetings.",
          variant: "destructive",
        })
        return
      }

      if (meeting.status === newStatus) {
        return
      }

      const previousStatus = meeting.status
      setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, status: newStatus } : m)))

      const { error } = await supabase
        .from("meetings")
        .update({ status: newStatus })
        .eq("id", Number(id))

      if (error) {
        console.error("Error updating meeting status:", error)
        toast({
          title: "Update failed",
          description: "Failed to update meeting status. Please try again.",
          variant: "destructive",
        })
        setMeetings((prev) => prev.map((m) => (m.id === id ? { ...m, status: previousStatus } : m)))
      } else {
        toast({
          title: "Status updated",
          description: `Meeting status changed to ${newStatus}.`,
        })
      }
    },
    [meetings, isFounder, currentUserOwnerId, toast],
  )

  const navigateMonth = useCallback((direction: "prev" | "next") => {
    setCurrentMonth((prev) => {
      const newDate = new Date(prev)
      if (direction === "prev") {
        newDate.setMonth(prev.getMonth() - 1)
      } else {
        newDate.setMonth(prev.getMonth() + 1)
      }
      return newDate
    })
  }, [])

  const goToToday = useCallback(() => {
    setCurrentMonth(new Date())
  }, [])

  const formatDateKey = useCallback((date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }, [])

  const viewDayMeetings = useCallback(
    (date: Date) => {
      const dateKey = formatDateKey(date)
      setSelectedDate(dateKey)
      setViewMode("day")
    },
    [formatDateKey],
  )

  const goBackToCalendar = useCallback(() => {
    setViewMode("calendar")
    setSelectedDate(null)
  }, [])

  const dayMeetings = useMemo(() => {
    if (!selectedDate) return []
    return visibleMeetings
      .filter((m) => m.date === selectedDate)
      .sort((a, b) => a.time.toLowerCase().localeCompare(b.time.toLowerCase()))
  }, [selectedDate, visibleMeetings])

  const formatDateDisplay = useCallback((dateString: string) => {
    const [year, month, day] = dateString.split("-").map(Number)
    const date = new Date(year, month - 1, day)
    return date.toLocaleDateString("en-US", {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }, [])

  const daysInMonth = useMemo(
    () => new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate(),
    [currentMonth],
  )

  const firstDayOfMonth = useMemo(
    () => new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay(),
    [currentMonth],
  )

  const dayNames = useMemo(() => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"], [])
  const monthNames = useMemo(
    () => [
      "January",
      "February",
      "March",
      "April",
      "May",
      "June",
      "July",
      "August",
      "September",
      "October",
      "November",
      "December",
    ],
    [],
  )

  const getMeetingsForDate = useCallback(
    (date: Date) => {
      const dateKey = formatDateKey(date)
      return visibleMeetings.filter((m) => m.date === dateKey && m.status !== "cancelled")
    },
    [formatDateKey, visibleMeetings],
  )

  const isToday = useCallback((date: Date) => {
    const today = new Date()
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    )
  }, [])

  const getStatusVisual = useCallback(
    (status: string): MeetingStatusVisual => STATUS_VISUALS[status] ?? STATUS_VISUALS.default,
    [],
  )

  const getStatusBadge = useCallback(
    (status: string) => getStatusVisual(status).pill,
    [getStatusVisual],
  )

  const getOwnerDisplayName = useCallback(
    (username: string) => ownerDisplayNameMap.get(username) || username,
    [ownerDisplayNameMap],
  )

  const getCalendarDayStyles = useCallback(
    (dayMeetingsList: Meeting[], today: boolean) => {
      if (today) {
        return {
          container:
            "bg-gradient-to-br from-primary/30 to-primary/5 border-primary/60 ring-2 ring-primary/25 shadow-lg shadow-primary/15",
          date: "text-primary-foreground font-semibold",
        }
      }

      if (dayMeetingsList.length === 0) {
        return {
          container:
            "bg-muted/20 border-border/60 hover:border-primary/30 hover:bg-primary/5 shadow-sm hover:shadow-lg transition-all",
          date: "text-muted-foreground",
        }
      }

      const uniqueStatuses = Array.from(new Set(dayMeetingsList.map((meeting) => meeting.status)))

      if (uniqueStatuses.length === 1) {
        const visual = getStatusVisual(uniqueStatuses[0])
        return {
          container: `${visual.dayContainer} shadow-sm transition-colors`,
          date: visual.dayDate,
        }
      }

      return {
        container:
          "bg-gradient-to-br from-purple-500/15 via-indigo-500/10 to-cyan-500/10 border-purple-500/40 hover:border-purple-500/60 shadow-sm shadow-purple-500/15",
        date: "text-purple-600 dark:text-purple-200 font-semibold",
      }
    },
    [getStatusVisual],
  )

  const statsMonthStart = useMemo(() => {
    const start = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1)
    start.setHours(0, 0, 0, 0)
    return start
  }, [currentMonth])

  const statsMonthEnd = useMemo(() => {
    const end = new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0)
    end.setHours(23, 59, 59, 999)
    return end
  }, [currentMonth])

  const meetingsInMonth = useMemo(() => {
    return visibleMeetings.filter((meeting) => {
      const meetingDate = new Date(meeting.date)
      return meetingDate >= statsMonthStart && meetingDate <= statsMonthEnd
    })
  }, [visibleMeetings, statsMonthStart, statsMonthEnd])

  const stats = useMemo<MeetingStats>(
    () => ({
      total: meetingsInMonth.length,
      scheduled: meetingsInMonth.filter((m) => m.status === "scheduled").length,
      completed: meetingsInMonth.filter((m) => m.status === "completed").length,
      cancelled: meetingsInMonth.filter((m) => m.status === "cancelled").length,
    }),
    [meetingsInMonth],
  )

  return {
    meetings,
    visibleMeetings,
    loading,
    viewMode,
    setViewMode,
    selectedDate,
    setSelectedDate,
    showDialog,
    setShowDialog,
    editingMeeting,
    openDialog,
    saveMeeting,
    deleteMeeting,
    updateMeetingStatus,
    canCreate,
    canManageMeeting,
    stats,
    ownerFilter,
    setOwnerFilter,
    ownerOptions,
    assignableOwners,
    founderUsernames,
    staffAndCashierUsernames,
    currentMonth,
    navigateMonth,
    goToToday,
    daysInMonth,
    firstDayOfMonth,
    dayNames,
    monthNames,
    viewDayMeetings,
    goBackToCalendar,
    dayMeetings,
    formatDateDisplay,
    getStatusBadge,
    getStatusVisual,
    getCalendarDayStyles,
    getMeetingsForDate,
    isToday,
    getOwnerDisplayName,
    formData,
    handleFormChange,
    handleDescriptionChange,
    descriptionLimitReached,
    currentUserName,
    currentUserFullName,
    currentUserOwnerId,
    isFounder,
    isStaffOrCashier,
  }
}

