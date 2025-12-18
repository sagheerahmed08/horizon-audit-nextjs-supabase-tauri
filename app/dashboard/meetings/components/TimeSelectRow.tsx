"use client"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

import type { Meridiem } from "../types"
import { HOURS, MERIDIEMS, MINUTES, normalizeHour, normalizeMinute } from "../utils/time"

interface TimeSelectRowProps {
  hour: string
  minute: string
  meridiem: Meridiem
  onHourChange: (value: string) => void
  onMinuteChange: (value: string) => void
  onMeridiemChange: (value: Meridiem) => void
}

export function TimeSelectRow({
  hour,
  minute,
  meridiem,
  onHourChange,
  onMinuteChange,
  onMeridiemChange,
}: TimeSelectRowProps) {
  return (
    <div className="mt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
      <div className="flex flex-col gap-2">
        <Select value={normalizeHour(hour)} onValueChange={onHourChange}>
          <SelectTrigger className="w-full sm:w-18">
            <SelectValue placeholder="HH" />
          </SelectTrigger>
          <SelectContent>
            {HOURS.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Select value={normalizeMinute(minute)} onValueChange={onMinuteChange}>
          <SelectTrigger className="w-full sm:w-18">
            <SelectValue placeholder="MM" />
          </SelectTrigger>
          <SelectContent>
            {MINUTES.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <div className="flex flex-col gap-2">
        <Select value={meridiem} onValueChange={(value) => onMeridiemChange(value as Meridiem)}>
          <SelectTrigger className="w-full sm:w-18">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {MERIDIEMS.map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  )
}

