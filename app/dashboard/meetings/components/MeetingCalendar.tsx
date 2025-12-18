"use client"

import { useMemo } from "react"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

import type { Meeting, OwnerOption } from "../types"
import type { MeetingStatusVisual } from "../hooks/useMeetings"
import { ChevronLeftIcon, ChevronRightIcon } from "./Icons"
import { OwnerFilterControl } from "./OwnerFilterControl"
import { MeetingStatusLegend } from "./MeetingStatusLegend"

interface MeetingCalendarProps {
  loading: boolean
  currentMonth: Date
  navigateMonth: (direction: "prev" | "next") => void
  goToToday: () => void
  dayNames: string[]
  monthNames: string[]
  daysInMonth: number
  firstDayOfMonth: number
  getMeetingsForDate: (date: Date) => Meeting[]
  isToday: (date: Date) => boolean
  getCalendarDayStyles: (meetings: Meeting[], isCurrentDay: boolean) => {
    container: string
    date: string
  }
  viewDayMeetings: (date: Date) => void
  ownerFilterProps: {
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
  getStatusBadge: (status: string) => string
  getStatusVisual: (status: string) => MeetingStatusVisual
  getOwnerDisplayName: (username: string) => string
}

export function MeetingCalendar({
  loading,
  currentMonth,
  navigateMonth,
  goToToday,
  dayNames,
  monthNames,
  daysInMonth,
  firstDayOfMonth,
  getMeetingsForDate,
  isToday,
  getCalendarDayStyles,
  viewDayMeetings,
  ownerFilterProps,
  getStatusBadge,
  getStatusVisual,
  getOwnerDisplayName,
}: MeetingCalendarProps) {
  const days: (Date | null)[] = useMemo(() => {
    const result: (Date | null)[] = []
    for (let i = 0; i < firstDayOfMonth; i++) {
      result.push(null)
    }
    for (let day = 1; day <= daysInMonth; day++) {
      result.push(new Date(currentMonth.getFullYear(), currentMonth.getMonth(), day))
    }
    return result
  }, [currentMonth, daysInMonth, firstDayOfMonth])

  const formatDateKey = (date: Date) => {
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 sm:gap-3 rounded-2xl border border-border/60 bg-card/80 p-3 sm:p-4">
          <Button
            variant="outline"
            size="icon"
            aria-label="Previous month"
            onClick={() => navigateMonth("prev")}
            className="shrink-0 h-10 w-10 sm:h-9 sm:w-9"
          >
            <ChevronLeftIcon />
          </Button>
          <h3 className="text-lg sm:text-xl font-semibold text-foreground text-center flex-1 min-w-[140px] sm:min-w-[160px]">
            {monthNames[currentMonth.getMonth()]} {currentMonth.getFullYear()}
          </h3>
          <Button
            variant="outline"
            size="icon"
            aria-label="Next month"
            onClick={() => navigateMonth("next")}
            className="shrink-0 h-10 w-10 sm:h-9 sm:w-9"
          >
            <ChevronRightIcon />
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={goToToday}
            className="grow sm:grow-0 justify-center font-medium h-10 sm:h-9 px-4"
          >
            Today
          </Button>
        </div>

        <div className="w-full lg:w-auto">
          <OwnerFilterControl {...ownerFilterProps} />
        </div>
      </div>

      <MeetingStatusLegend
        statuses={["scheduled", "completed", "cancelled"]}
        getStatusVisual={getStatusVisual}
      />

      {loading ? (
        <Card className="p-8 bg-card border border-border text-center">
          <p className="text-muted-foreground">Loading meetings…</p>
        </Card>
      ) : (
        <TooltipProvider delayDuration={120}>
          <Card className="bg-card border border-border overflow-hidden">
            <div className="p-2 sm:p-4 overflow-x-auto">
              <div className="min-w-[720px] space-y-2">
                <div className="grid grid-cols-7 gap-1 sm:gap-2">
                  {dayNames.map((day) => (
                    <div key={`${day}-full`} className="hidden sm:block text-center text-sm font-semibold text-muted-foreground py-2 uppercase tracking-wide">
                      {day}
                    </div>
                  ))}
                  {dayNames.map((day) => (
                    <div key={`${day}-short`} className="sm:hidden text-center text-xs font-semibold text-muted-foreground py-1 uppercase">
                      {day.substring(0, 1)}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
                  {days.map((date, index) => {
                    if (!date) {
                      return <div key={`empty-${index}`} className="rounded-2xl border border-transparent" />
                    }

                    const dateMeetings = getMeetingsForDate(date)
                    const isCurrentDay = isToday(date)
                    const isCurrentMonth = date.getMonth() === currentMonth.getMonth()
                    const dayStyles = getCalendarDayStyles(dateMeetings, isCurrentDay)

                    return (
                      <div
                        key={formatDateKey(date)}
                        role="button"
                        tabIndex={0}
                        className={cn(
                          "flex flex-col justify-start rounded-2xl border p-2.5 sm:p-4 text-left transition-all duration-200 ease-out focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 min-h-[120px] sm:min-h-[140px]",
                          dayStyles.container,
                          !isCurrentMonth && "opacity-45",
                        )}
                        onClick={() => viewDayMeetings(date)}
                        onKeyDown={(event) => {
                          if (event.key === "Enter" || event.key === " ") {
                            event.preventDefault()
                            viewDayMeetings(date)
                          }
                        }}
                      >
                        <div className={cn("text-xs sm:text-sm mb-1 font-medium", dayStyles.date)}>
                          {date.getDate()}
                        </div>
                        <div className="space-y-1 overflow-hidden">
                          {dateMeetings.slice(0, isCurrentDay ? 3 : 2).map((meeting) => {
                            const visual = getStatusVisual(meeting.status)
                            return (
                              <Tooltip key={meeting.id}>
                                <TooltipTrigger asChild>
                                  <button
                                    type="button"
                                    className={cn(
                                      "flex w-full items-center gap-1.5 rounded-lg px-1.5 py-1 text-[11px] sm:text-xs truncate transition",
                                      visual.pill,
                                    )}
                                    onClick={(event) => {
                                      event.stopPropagation()
                                      viewDayMeetings(date)
                                    }}
                                  >
                                    <span className={cn("h-1.5 w-1.5 rounded-full", visual.dot)} />
                                    <span className="truncate">{meeting.time}</span>
                                    <span className="hidden sm:inline text-muted-foreground/80">•</span>
                                    <span className="truncate">{meeting.title}</span>
                                  </button>
                                </TooltipTrigger>
                                <TooltipContent side="top" align="start" className="max-w-xs space-y-1">
                                  <p className="text-sm font-semibold text-foreground">{meeting.title}</p>
                                  <p className="text-xs text-muted-foreground">
                                    {meeting.time} · {visual.label}
                                  </p>
                                  <p className="text-xs text-muted-foreground">
                                    Owner: {getOwnerDisplayName(meeting.owner_username)}
                                  </p>
                                  {meeting.location && (
                                    <p className="text-xs text-muted-foreground">Location: {meeting.location}</p>
                                  )}
                                </TooltipContent>
                              </Tooltip>
                            )
                          })}
                          {dateMeetings.length > (isCurrentDay ? 3 : 2) && (
                            <div className="text-[11px] sm:text-xs text-muted-foreground font-medium">
                              +{dateMeetings.length - (isCurrentDay ? 3 : 2)} more
                            </div>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          </Card>
        </TooltipProvider>
      )}
    </div>
  )
}

