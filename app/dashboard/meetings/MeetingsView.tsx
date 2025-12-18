"use client"

import { useAuth } from "@/lib/auth-context"
import { Card } from "@/components/ui/card"

import { MeetingCalendar } from "./components/MeetingCalendar"
import { MeetingDayView } from "./components/MeetingDayView"
import { MeetingDialog } from "./components/MeetingDialog"
import { StatsHeader } from "./components/StatsHeader"
import { useMeetings } from "./hooks/useMeetings"

export default function MeetingsView() {
  const { user } = useAuth()
  const {
    loading,
    viewMode,
    selectedDate,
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
  } = useMeetings(user)

  // Access is governed by navigation permissions (user_tab_permissions).
  // Do not hard-block interns here; interns may be granted access by founder.

  const ownerFilterProps = {
    role: user?.role || "",
    ownerFilter,
    setOwnerFilter,
    isFounder,
    isStaffOrCashier,
    currentUserName,
    currentUserFullName,
    currentUserOwnerId,
    ownerOptions,
    founderUsernames,
    staffAndCashierUsernames,
  }

  return (
    <div className="space-y-6">
      {viewMode === "calendar" ? (
        <>
          <StatsHeader stats={stats} canCreate={canCreate} onCreate={() => canCreate && openDialog()} />
          <MeetingCalendar
            loading={loading}
            currentMonth={currentMonth}
            navigateMonth={navigateMonth}
            goToToday={goToToday}
            dayNames={dayNames}
            monthNames={monthNames}
            daysInMonth={daysInMonth}
            firstDayOfMonth={firstDayOfMonth}
            getMeetingsForDate={getMeetingsForDate}
            isToday={isToday}
            getCalendarDayStyles={getCalendarDayStyles}
            viewDayMeetings={viewDayMeetings}
            ownerFilterProps={ownerFilterProps}
            getStatusBadge={getStatusBadge}
            getStatusVisual={getStatusVisual}
            getOwnerDisplayName={getOwnerDisplayName}
          />
        </>
      ) : selectedDate ? (
        <MeetingDayView
          selectedDate={selectedDate}
          loading={loading}
          dayMeetings={dayMeetings}
          formatDateDisplay={formatDateDisplay}
          goBackToCalendar={goBackToCalendar}
          canCreate={canCreate}
          openDialog={openDialog}
          updateMeetingStatus={updateMeetingStatus}
          canManageMeeting={canManageMeeting}
          deleteMeeting={deleteMeeting}
          getStatusBadge={getStatusBadge}
          getOwnerDisplayName={getOwnerDisplayName}
        />
      ) : null}

      <MeetingDialog
        open={showDialog}
        setOpen={setShowDialog}
        editingMeeting={editingMeeting}
        formData={formData}
        handleFormChange={handleFormChange}
        handleDescriptionChange={handleDescriptionChange}
        descriptionLimitReached={descriptionLimitReached}
        isFounder={isFounder}
        isStaffOrCashier={isStaffOrCashier}
        assignableOwners={assignableOwners}
        currentUserOwnerId={currentUserOwnerId}
        saveMeeting={saveMeeting}
        canCreate={canCreate}
      />
    </div>
  )
}

