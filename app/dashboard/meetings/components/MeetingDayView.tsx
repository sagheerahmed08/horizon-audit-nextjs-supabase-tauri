"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"

import type { Meeting } from "../types"
import { ArrowLeftIcon, PlusIcon } from "./Icons"
import { MeetingCard } from "./MeetingCard"

interface MeetingDayViewProps {
  selectedDate: string
  loading: boolean
  dayMeetings: Meeting[]
  formatDateDisplay: (dateString: string) => string
  goBackToCalendar: () => void
  canCreate: boolean
  openDialog: (meeting?: Meeting, date?: string) => void
  updateMeetingStatus: (id: string, status: "scheduled" | "completed" | "cancelled") => Promise<void>
  canManageMeeting: (meeting?: Meeting | null) => boolean
  deleteMeeting: (id: string) => Promise<void>
  getStatusBadge: (status: string) => string
  getOwnerDisplayName: (username: string) => string
}

export function MeetingDayView({
  selectedDate,
  loading,
  dayMeetings,
  formatDateDisplay,
  goBackToCalendar,
  canCreate,
  openDialog,
  updateMeetingStatus,
  canManageMeeting,
  deleteMeeting,
  getStatusBadge,
  getOwnerDisplayName,
}: MeetingDayViewProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground">{formatDateDisplay(selectedDate)}</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {dayMeetings.length} meeting{dayMeetings.length !== 1 ? "s" : ""} scheduled
          </p>
        </div>
        <div className="flex justify-end">
          <Button variant="outline" onClick={goBackToCalendar} className="shrink-0">
            <ArrowLeftIcon />
            <span className="hidden sm:inline ml-2">Back to Calendar</span>
          </Button>
        </div>
      </div>

      {loading ? (
        <Card className="p-4 bg-card border border-border">Loading meetings…</Card>
      ) : dayMeetings.length === 0 ? (
        <Card className="p-12 bg-card border border-border text-center">
          <p className="text-muted-foreground mb-4">No meetings scheduled for this day</p>
          {canCreate && (
            <div className="flex justify-center">
              <Button onClick={() => openDialog(undefined, selectedDate)} className="bg-primary hover:bg-primary/90">
                <PlusIcon /> Schedule Meeting
              </Button>
            </div>
          )}
        </Card>
      ) : (
        <div className="space-y-4">
          {dayMeetings.map((meeting) => (
            <MeetingCard
              key={meeting.id}
              meeting={meeting}
              canManageMeeting={canManageMeeting}
              getStatusBadge={getStatusBadge}
              getOwnerDisplayName={getOwnerDisplayName}
              onEdit={openDialog}
              onStatusChange={updateMeetingStatus}
              onDelete={async (id, title, currentMeeting) => {
                if (!canManageMeeting(currentMeeting)) {
                  alert("You can only delete your own meetings.")
                  return
                }
                if (confirm(`Are you sure you want to delete "${title}"?`)) {
                  await deleteMeeting(id)
                }
              }}
            />
          ))}
        </div>
      )}
    </div>
  )
}

