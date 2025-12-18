"use client"

import type { ChangeEvent } from "react"

import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"

import type { Meeting, MeetingFormState, OwnerOption } from "../types"
import { TimeSelectRow } from "./TimeSelectRow"

interface MeetingDialogProps {
  open: boolean
  setOpen: (value: boolean) => void
  editingMeeting: Meeting | null
  formData: MeetingFormState
  handleFormChange: <K extends keyof MeetingFormState>(key: K, value: MeetingFormState[K]) => void
  handleDescriptionChange: (event: ChangeEvent<HTMLTextAreaElement>) => void
  descriptionLimitReached: boolean
  isFounder: boolean
  isStaffOrCashier: boolean
  assignableOwners: OwnerOption[]
  currentUserOwnerId: string
  saveMeeting: () => Promise<void>
  canCreate: boolean
}

export function MeetingDialog({
  open,
  setOpen,
  editingMeeting,
  formData,
  handleFormChange,
  handleDescriptionChange,
  descriptionLimitReached,
  isFounder,
  isStaffOrCashier,
  assignableOwners,
  currentUserOwnerId,
  saveMeeting,
  canCreate,
}: MeetingDialogProps) {
  const canAssignOwner = isFounder || isStaffOrCashier

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="bg-card border border-border w-full max-w-md px-6 py-5 max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            {editingMeeting ? "Edit Meeting" : "Schedule New Meeting"}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-5">
          <div>
            <Label htmlFor="title" className="text-foreground">
              Meeting Title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              placeholder="e.g., Client Review Meeting"
              value={formData.title}
              onChange={(event) => handleFormChange("title", event.target.value)}
              className="mt-2"
            />
          </div>
          <div>
            <Label htmlFor="description" className="text-foreground">
              Description
            </Label>
            <Textarea
              id="description"
              placeholder="Meeting agenda and notes"
              value={formData.description}
              maxLength={150}
              onChange={handleDescriptionChange}
              className="mt-2 h-24 max-h-32 resize-none wrap-anywhere whitespace-pre-wrap"
              rows={3}
              wrap="hard"
            />
            {descriptionLimitReached && (
              <p className="text-xs text-red-500 mt-1 text-right">Only 150 characters are allowed.</p>
            )}
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="date" className="text-foreground">
                Date <span className="text-red-500">*</span>
              </Label>
              <Input
                id="date"
                type="date"
                value={formData.date}
                onChange={(event) => handleFormChange("date", event.target.value)}
                className="mt-2"
              />
            </div>
            <div className="flex-1">
              <Label className="text-foreground">
                Time <span className="text-red-500">*</span>
              </Label>
              <TimeSelectRow
                hour={formData.timeHour}
                minute={formData.timeMinute}
                meridiem={formData.timeMeridiem}
                onHourChange={(value) => handleFormChange("timeHour", value)}
                onMinuteChange={(value) => handleFormChange("timeMinute", value)}
                onMeridiemChange={(value) => handleFormChange("timeMeridiem", value)}
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1">
              <Label htmlFor="location" className="text-foreground">
                Location <span className="text-red-500">*</span>
              </Label>
              <Input
                id="location"
                placeholder="e.g., Office"
                value={formData.location}
                onChange={(event) => handleFormChange("location", event.target.value)}
                className="mt-2"
              />
            </div>
            <div className="flex-1">
              <Label htmlFor="client-name" className="text-foreground">
                Client (Optional)
              </Label>
              <Input
                id="client-name"
                value={formData.client_name}
                onChange={(event) => handleFormChange("client_name", event.target.value)}
                placeholder="Enter client name"
                className="mt-2"
              />
            </div>
          </div>
          <div className="flex flex-col sm:flex-row gap-4">
            {canAssignOwner && (
              <div className="flex-1">
                <Label htmlFor="owner" className="text-foreground">
                  Assign To <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={formData.owner_username || currentUserOwnerId}
                  onValueChange={(value) => handleFormChange("owner_username", value)}
                >
                  <SelectTrigger className="mt-2">
                    <SelectValue placeholder="Select a team member" />
                  </SelectTrigger>
                  <SelectContent>
                    {assignableOwners.map((option) => (
                      <SelectItem key={option.username} value={option.username}>
                        {(option.fullName?.trim() || option.username) ?? option.username}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <div className="flex-1">
              <Label htmlFor="attendees" className="text-foreground">
                Attendees (comma-separated)
              </Label>
              <Input
                id="attendees"
                placeholder="John Doe, Jane Smith, Client Rep"
                value={formData.attendees}
                onChange={(event) => handleFormChange("attendees", event.target.value)}
                className="mt-2"
              />
            </div>
          </div>
          <div className="flex gap-3 pt-2">
            <Button onClick={saveMeeting} className="flex-1 bg-primary hover:bg-primary/90" disabled={!canCreate}>
              {editingMeeting ? "Update Meeting" : "Schedule Meeting"}
            </Button>
            <Button variant="outline" onClick={() => setOpen(false)} className="flex-1">
              Cancel
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

