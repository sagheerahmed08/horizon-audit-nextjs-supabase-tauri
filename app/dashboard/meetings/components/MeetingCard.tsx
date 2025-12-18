"use client"

import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import type { Meeting } from "../types"
import { EditIcon, TrashIcon } from "./Icons"

interface MeetingCardProps {
  meeting: Meeting
  canManageMeeting: (meeting?: Meeting | null) => boolean
  onEdit: (meeting: Meeting) => void
  onDelete: (id: string, title: string, meeting: Meeting) => void
  onStatusChange: (id: string, status: "scheduled" | "completed" | "cancelled") => void
  getStatusBadge: (status: string) => string
  getOwnerDisplayName: (username: string) => string
}

export function MeetingCard({
  meeting,
  canManageMeeting,
  onEdit,
  onDelete,
  onStatusChange,
  getStatusBadge,
  getOwnerDisplayName,
}: MeetingCardProps) {
  return (
    <Card
      className={`p-6 border transition-colors ${
        meeting.status === "completed"
          ? "bg-muted/50 border-muted opacity-75"
          : meeting.status === "cancelled"
          ? "bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-800"
          : "bg-card border-border hover:border-primary/50"
      }`}
    >
      <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
        <div className="flex-1 min-w-0">
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3 mb-3">
            <div className="flex-1 min-w-0">
              <h3
                className={`text-lg sm:text-xl font-semibold mb-1 wrap-break-word ${
                  meeting.status === "completed"
                    ? "line-through text-muted-foreground"
                    : meeting.status === "cancelled"
                    ? "text-red-700 dark:text-red-400"
                    : "text-foreground"
                }`}
              >
                {meeting.title}
              </h3>
              {meeting.description && (
                <p className="text-sm text-muted-foreground mb-3 wrap-break-word">{meeting.description}</p>
              )}
            </div>
            <span
              className={`text-xs px-3 py-1 rounded-full ${getStatusBadge(meeting.status)} capitalize shrink-0 self-start`}
            >
              {meeting.status}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-4">
            <div className="flex items-start gap-2 text-muted-foreground">
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <div>
                <span className="font-medium block sm:inline">Time: </span>
                <span>{meeting.time}</span>
              </div>
            </div>
            <div className="flex items-start gap-2 text-muted-foreground">
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
              </svg>
              <div className="min-w-0">
                <span className="font-medium block sm:inline">Location: </span>
                <span className="wrap-break-word">{meeting.location}</span>
              </div>
            </div>
            <div className="flex items-start gap-2 text-muted-foreground">
              <svg className="w-4 h-4 shrink-0 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13a4 4 0 118 0m-4 4h8a4 4 0 014 4v1H1v-1a4 4 0 014-4h4z" />
              </svg>
              <div className="min-w-0">
                <span className="font-medium block sm:inline">Created by: </span>
                <span className="wrap-break-word">{getOwnerDisplayName(meeting.owner_username)}</span>
              </div>
            </div>
            {meeting.client_name && (
              <div className="flex items-center gap-2 text-muted-foreground">
                <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <div>
                  <span className="font-medium block sm:inline">Client: </span>
                  <span className="px-2 py-1 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400 text-xs inline-block mt-1 sm:mt-0">
                    {meeting.client_name}
                  </span>
                </div>
              </div>
            )}
            <div className="flex items-center gap-2 text-muted-foreground">
              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
              <div>
                <span className="font-medium block sm:inline">Attendees: </span>
                <span>{meeting.attendees.length} person{meeting.attendees.length !== 1 ? "s" : ""}</span>
              </div>
            </div>
          </div>

          {meeting.attendees.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {meeting.attendees.map((attendee, index) => (
                <span key={`${attendee}-${index}`} className="px-2 py-1 rounded-full bg-primary/20 text-primary text-xs">
                  {attendee}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-3 shrink-0 w-full lg:w-auto">
          <div>
            <Label className="text-xs text-muted-foreground mb-1 block">Status</Label>
            <Select
              value={meeting.status}
              disabled={!canManageMeeting(meeting)}
              onValueChange={async (value: "scheduled" | "completed" | "cancelled") => {
                if (value !== meeting.status) {
                  await onStatusChange(meeting.id, value)
                }
              }}
            >
              <SelectTrigger className={`w-full lg:w-32 border ${getStatusBadge(meeting.status)}`} disabled={!canManageMeeting(meeting)}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="bg-card border border-border">
                <SelectItem value="scheduled">Scheduled</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="cancelled">Cancelled</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="flex gap-2 pt-2 border-t lg:border-t-0 lg:pt-0 lg:flex-col">
            {canManageMeeting(meeting) && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => onEdit(meeting)}
                className="flex-1 lg:flex-none"
                title="Edit meeting"
              >
                <EditIcon />
                <span className="ml-2 sm:hidden lg:inline">Edit</span>
              </Button>
            )}
            <Button
              variant="outline"
              size="sm"
              onClick={() => onDelete(meeting.id, meeting.title, meeting)}
              className="flex-1 lg:flex-none text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
              title="Delete meeting"
            >
              <TrashIcon />
              <span className="ml-2 sm:hidden lg:inline">Delete</span>
            </Button>
          </div>
        </div>
      </div>
    </Card>
  )
}

