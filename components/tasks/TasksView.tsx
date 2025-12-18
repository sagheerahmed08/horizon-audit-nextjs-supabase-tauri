"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { TaskList } from "./TaskList"
import { TaskStats } from "./TaskStats"
import { TaskFilters } from "./TaskFilters"
import { TaskDialogAdd } from "./TaskDialogAdd"
import { TaskDialogEdit } from "./TaskDialogEdit"
import { TaskDialogView } from "./TaskDialogView"
import { useTasks, invalidateTasks } from "@/hooks/useTasks"
import { useTaskAssignees, useTaskClients } from "@/hooks/useTaskResources"
import { useAuth } from "@/lib/auth-context"
import type { Task, TaskPriority, TaskStatus, TaskDateMode } from "@/lib/tasks/types"
import { TaskIcon } from "./TaskIcons"
import { useQueryClient } from "@tanstack/react-query"
import { supabase } from "@/lib/supabase"
import { enforceCharLimit, normalizeValue } from "@/lib/tasks/utils"
import { useToast } from "@/hooks/use-toast"
import { useDebounce } from "@/hooks/useDebounce"
import type { TaskStatsProps } from "./TaskStats"

interface TaskFormState {
  title: string
  description: string
  status: TaskStatus
  priority: TaskPriority
  dueDate: string
  assignee: string
  client_id: string
  clientName: string
}

const DEFAULT_FORM: TaskFormState = {
  title: "",
  description: "",
  status: "pending",
  priority: "medium",
  dueDate: new Date().toISOString().split("T")[0],
  assignee: "none",
  client_id: "none",
  clientName: "",
}

function useAssigneeLabelMap(
  assignees: Array<{ username: string; full_name: string | null }>,
): Map<string, string> {
  return useMemo(() => {
    const map = new Map<string, string>()
    assignees.forEach((user) => map.set(user.username, user.full_name?.trim() || user.username))
    return map
  }, [assignees])
}

function useFilteredTasks({
  tasks,
  isAdmin,
  assigneeFilter,
  currentUsername,
  currentAssignee,
  userLabelLookup,
  filter,
  showBy,
  dateMode,
  selectedMonth,
  selectedYear,
  searchQuery,
}: {
  tasks: Task[]
  isAdmin: boolean
  assigneeFilter: string
  currentUsername: string
  currentAssignee: string
  userLabelLookup: Map<string, string>
  filter: "pending" | "in-progress" | "completed" | "all"
  showBy: "month" | "year" | "today" | "all"
  dateMode: TaskDateMode
  selectedMonth: string
  selectedYear: string
  searchQuery: string
}) {
  return useMemo(() => {
    let filtered = [...tasks]

    const getRelevantDate = (task: Task) => (dateMode === "created" ? task.createdDate : task.dueDate)

    if (!isAdmin) {
      filtered = filtered.filter((task) => {
        const normalizedAssignee = normalizeValue(task.assignee)
        return (
          normalizedAssignee === normalizeValue(currentUsername) ||
          normalizedAssignee === normalizeValue(currentAssignee)
        )
      })
    } else if (assigneeFilter !== "all") {
      const targetUsername = assigneeFilter
      const targetLabel = userLabelLookup.get(targetUsername)
      const targetNormalized = targetUsername === "none" ? "" : normalizeValue(targetUsername)
      const targetLabelNormalized = targetLabel ? normalizeValue(targetLabel) : null
      filtered = filtered.filter((task) => {
        const normalizedAssignee = normalizeValue(task.assignee)
        return (
          normalizedAssignee === targetNormalized ||
          (targetLabelNormalized ? normalizedAssignee === targetLabelNormalized : false) ||
          (targetUsername === "none" && !task.assignee)
        )
      })
    }

    filtered = filtered.filter((task) => {
      const rawDate = getRelevantDate(task)
      const taskDate = new Date(rawDate)
      if (Number.isNaN(taskDate.getTime())) return false

      if (showBy === "all") {
        return true
      }

      if (showBy === "today") {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const compareDate = new Date(taskDate)
        compareDate.setHours(0, 0, 0, 0)
        return today.getTime() === compareDate.getTime()
      }

      if (showBy === "year") {
        const targetYear = Number(selectedYear) || new Date().getFullYear()
        return taskDate.getFullYear() === targetYear
      }

      const [year, month] = selectedMonth.split("-").map(Number)
      if (!year || !month) return true
      return taskDate.getFullYear() === year && taskDate.getMonth() + 1 === month
    })

    if (filter !== "all") {
      filtered = filtered.filter((task) => task.status === filter)
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter((task) => {
        const assigneeLabel = normalizeValue(userLabelLookup.get(task.assignee) ?? task.assignee)
        return (
          task.title.toLowerCase().includes(query) ||
          task.client_name?.toLowerCase().includes(query) ||
          assigneeLabel.includes(query)
        )
      })
    }

    filtered.sort((a, b) => {
      const dateA = new Date(getRelevantDate(a)).getTime()
      const dateB = new Date(getRelevantDate(b)).getTime()
      if (Number.isNaN(dateA) || Number.isNaN(dateB)) {
        return 0
      }
      return dateA - dateB
    })
    return filtered
  }, [
    assigneeFilter,
    currentAssignee,
    currentUsername,
    filter,
    dateMode,
    isAdmin,
    searchQuery,
    selectedMonth,
    selectedYear,
    showBy,
    tasks,
    userLabelLookup,
  ])
}

function isOverdue(dueDate: string) {
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  const target = new Date(dueDate)
  target.setHours(0, 0, 0, 0)
  return target < today
}

export default function TasksView() {
  const { user, isAdmin } = useAuth()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const { data: tasks = [], isLoading: tasksLoading } = useTasks()
  const { data: clients = [], isLoading: clientsLoading } = useTaskClients()
  const { data: assigneeOptionsRaw = [], isLoading: assigneesLoading } = useTaskAssignees()

  const loading = tasksLoading || clientsLoading || assigneesLoading
  const [filter, setFilter] = useState<"pending" | "in-progress" | "completed" | "all">("all")
  const now = useMemo(() => new Date(), [])
  const defaultMonth = useMemo(
    () => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`,
    [now],
  )
  const defaultYear = useMemo(() => String(now.getFullYear()), [now])
  const [showBy, setShowBy] = useState<"month" | "year" | "today" | "all">("month")
  const [dateMode, setDateMode] = useState<TaskDateMode>("due")
  const [selectedMonth, setSelectedMonth] = useState<string>(defaultMonth)
  const [selectedYear, setSelectedYear] = useState<string>(defaultYear)
  const [searchQuery, setSearchQuery] = useState("")
  const [editingTask, setEditingTask] = useState<Task | null>(null)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [showViewDialog, setShowViewDialog] = useState(false)
  const [viewingTask, setViewingTask] = useState<Task | null>(null)
  const [clientSearch, setClientSearch] = useState("")
  const [descriptionLimited, setDescriptionLimited] = useState({ add: false, edit: false })
  const [assigneeFilter, setAssigneeFilter] = useState<string>("all")
  const [showOverdueOnly, setShowOverdueOnly] = useState(false)

  const currentAssignee = useMemo(
    () => (user?.full_name?.trim() ? user.full_name!.trim() : user?.username || ""),
    [user],
  )
  const currentUsername = user?.username || ""

  const [addForm, setAddForm] = useState<TaskFormState>({
    ...DEFAULT_FORM,
    assignee: isAdmin ? "none" : currentUsername,
  })
  const [editForm, setEditForm] = useState<TaskFormState>(DEFAULT_FORM)

  const userLabelLookup = useAssigneeLabelMap(assigneeOptionsRaw)
  const assigneeOptions = useMemo(
    () =>
      assigneeOptionsRaw.map((option) => ({
        username: option.username,
        label: option.full_name?.trim() || option.username,
      })),
    [assigneeOptionsRaw],
  )

  const filteredClients = useMemo(() => {
    const query = clientSearch.trim().toLowerCase()
    if (!query) {
      return clients.slice(0, 8)
    }
    return clients.filter((client) => client.name.toLowerCase().includes(query)).slice(0, 8)
  }, [clients, clientSearch])

  const updateAddForm = useCallback((updater: (prev: TaskFormState) => TaskFormState) => {
    setAddForm((prev) => {
      const updated = updater(prev)
      const limited = enforceCharLimit(updated.description, 150)
      setDescriptionLimited((state) => ({ ...state, add: limited.limited }))
      return { ...updated, description: limited.value }
    })
  }, [])

  const updateEditForm = useCallback((updater: (prev: TaskFormState) => TaskFormState) => {
    setEditForm((prev) => {
      const updated = updater(prev)
      const limited = enforceCharLimit(updated.description, 150)
      setDescriptionLimited((state) => ({ ...state, edit: limited.limited }))
      return { ...updated, description: limited.value }
    })
  }, [])

  const debouncedSearchQuery = useDebounce(searchQuery, 250)

  const getDateForMode = useCallback(
    (task: Task) => (dateMode === "created" ? task.createdDate : task.dueDate),
    [dateMode],
  )

  const filteredTasks = useFilteredTasks({
    tasks,
    isAdmin,
    assigneeFilter,
    currentUsername,
    currentAssignee,
    userLabelLookup,
    filter,
    showBy,
    dateMode,
    selectedMonth,
    selectedYear,
    searchQuery: debouncedSearchQuery,
  })

  const statsTasks = tasks
    .filter((task) => {
      const normalizedAssignee = normalizeValue(task.assignee)
      if (isAdmin) {
        if (assigneeFilter === "all") {
          return true
        }
        const targetLabel = userLabelLookup.get(assigneeFilter)
        const targetNormalized = assigneeFilter === "none" ? "" : normalizeValue(assigneeFilter)
        const targetLabelNormalized = targetLabel ? normalizeValue(targetLabel) : null
        return (
          normalizedAssignee === targetNormalized ||
          (targetLabelNormalized ? normalizedAssignee === targetLabelNormalized : false) ||
          (assigneeFilter === "none" && !task.assignee)
        )
      }
      return (
        normalizedAssignee === normalizeValue(currentUsername) ||
        normalizedAssignee === normalizeValue(currentAssignee)
      )
    })
    .filter((task) => {
      const date = new Date(getDateForMode(task))
      if (Number.isNaN(date.getTime())) return false

      if (showBy === "all") {
        return true
      }

      if (showBy === "today") {
        const today = new Date()
        today.setHours(0, 0, 0, 0)
        const compare = new Date(date)
        compare.setHours(0, 0, 0, 0)
        return compare.getTime() === today.getTime()
      }

      if (showBy === "year") {
        const targetYear = Number(selectedYear) || now.getFullYear()
        return date.getFullYear() === targetYear
      }
      const [year, month] = selectedMonth.split("-").map(Number)
      if (!year || !month) return true
      return date.getFullYear() === year && date.getMonth() + 1 === month
    })

  const pendingTasksCount = statsTasks.filter((t) => t.status === "pending").length
  const inProgressTasksCount = statsTasks.filter((t) => t.status === "in-progress").length
  const completedTasksCount = statsTasks.filter((t) => t.status === "completed").length
  const overdueTasks = useMemo(
    () =>
      filteredTasks.filter(
        (task) => isOverdue(task.dueDate) && task.status !== "completed",
      ),
    [filteredTasks],
  )

  const handleSelectKpi = useCallback(
    (type: "all" | "pending" | "in-progress" | "completed" | "overdue") => {
      if (type === "overdue") {
        setShowOverdueOnly((prev) => (prev ? false : overdueTasks.length > 0))
        return
      }

      setShowOverdueOnly(false)
      if (type === "all") {
        setFilter("all")
        return
      }
      setFilter(type)
    },
    [overdueTasks.length],
  )

  useEffect(() => {
    if (showOverdueOnly && overdueTasks.length === 0) {
      setShowOverdueOnly(false)
    }
  }, [overdueTasks.length, showOverdueOnly])

  useEffect(() => {
    if (showBy === "month" && !selectedMonth) {
      setSelectedMonth(defaultMonth)
    }
    if (showBy === "year" && !selectedYear) {
      setSelectedYear(defaultYear)
    }
  }, [defaultMonth, defaultYear, selectedMonth, selectedYear, showBy])

  const tasksToDisplay = showOverdueOnly ? overdueTasks : filteredTasks

  function getPriorityColor(priority: TaskPriority) {
    switch (priority) {
      case "high":
        return "bg-red-500/20 text-red-700"
      case "medium":
        return "bg-yellow-500/20 text-yellow-700"
      case "low":
        return "bg-green-500/20 text-green-700"
      default:
        return "bg-gray-500/20 text-gray-700"
    }
  }

  function getStatusColor(status: TaskStatus) {
    switch (status) {
      case "completed":
        return "text-green-500"
      case "in-progress":
        return "text-blue-500"
      case "pending":
        return "text-gray-500"
      default:
        return "text-gray-500"
    }
  }

  function getStatusBadgeClasses(status: TaskStatus) {
    switch (status) {
      case "completed":
        return "bg-green-500/20 text-green-700 dark:text-green-400 border-green-500/30"
      case "in-progress":
        return "bg-blue-500/20 text-blue-700 dark:text-blue-400 border-blue-500/30"
      case "pending":
        return "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30"
      default:
        return "bg-gray-500/20 text-gray-700 dark:text-gray-400 border-gray-500/30"
    }
  }

  const getAssigneeLabel = (value?: string | null) => {
    if (!value || value === "none") return "Unassigned"
    const label = userLabelLookup.get(value)
    return label ?? value
  }

  const formatDisplayDate = (dateString: string) => {
    if (!dateString) return "—"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "—"
    return date.toLocaleDateString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
    })
  }

  const formatDisplayDateTime = (dateString: string | null | undefined) => {
    if (!dateString) return "—"
    const date = new Date(dateString)
    if (Number.isNaN(date.getTime())) return "—"
    return date.toLocaleString(undefined, {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  const handleOpenAdd = useCallback(() => {
    updateAddForm(() => ({
      ...DEFAULT_FORM,
      dueDate: new Date().toISOString().split("T")[0],
      assignee: isAdmin ? "none" : currentUsername,
    }))
    setDescriptionLimited((prev) => ({ ...prev, add: false }))
    setClientSearch("")
    setShowAddDialog(true)
  }, [currentUsername, isAdmin, updateAddForm])

  const handleAddTask = useCallback(async () => {
    if (!addForm.title.trim()) {
      toast({
        title: "Title required",
        description: "Please provide a name before creating the task.",
        variant: "destructive",
      })
      return
    }
    if (!addForm.dueDate) {
      toast({
        title: "Due date missing",
        description: "Select when this task should be completed.",
        variant: "destructive",
      })
      return
    }

    let selectedAssigneeUsername: string | null = addForm.assignee
    if (isAdmin) {
      selectedAssigneeUsername =
        !selectedAssigneeUsername || selectedAssigneeUsername === "none"
          ? ""
          : selectedAssigneeUsername.trim()
    } else {
      selectedAssigneeUsername = currentUsername
    }

    if ((!selectedAssigneeUsername || !selectedAssigneeUsername.trim()) && !isAdmin) {
      toast({
        title: "Unable to assign",
        description: "Please sign in again and try once more.",
        variant: "destructive",
      })
      return
    }

    let clientIdToUse = addForm.client_id
    if ((!clientIdToUse || clientIdToUse === "none") && clientSearch.trim()) {
      const matched = clients.find(
        (client) => client.name.toLowerCase() === clientSearch.trim().toLowerCase(),
      )
      if (matched) {
        clientIdToUse = String(matched.id)
      }
    }

    const limitedDescription = enforceCharLimit(addForm.description, 150)
    if (limitedDescription.limited) {
      setDescriptionLimited((state) => ({ ...state, add: true }))
    }

    const { error } = await supabase.from("tasks").insert({
      title: addForm.title,
      description: limitedDescription.value || "",
      status: addForm.status,
      priority: addForm.priority,
      due_date: addForm.dueDate,
      assignee: selectedAssigneeUsername ?? "",
      completed_at: addForm.status === "completed" ? new Date().toISOString() : null,
      client_id: clientIdToUse && clientIdToUse !== "none" ? Number(clientIdToUse) : null,
    })

    if (error) {
      console.error("Failed to create task:", error)
      toast({
        title: "Create failed",
        description: "We couldn't create that task. Please try again.",
        variant: "destructive",
      })
      return
    }

    invalidateTasks(queryClient)
    toast({
      title: "Task created",
      description: `"${addForm.title}" has been added.`,
    })
    setShowAddDialog(false)
    updateAddForm(() => ({
      ...DEFAULT_FORM,
      assignee: isAdmin ? "none" : currentUsername,
    }))
    setClientSearch("")
  }, [addForm, clientSearch, clients, currentUsername, isAdmin, queryClient, toast, updateAddForm])

  const handleDeleteTask = useCallback(async (task: Task) => {
    const { error } = await supabase.from("tasks").delete().eq("id", Number(task.id))
    if (error) {
      console.error("Failed to delete task:", error)
      toast({
        title: "Delete failed",
        description: "We couldn't delete that task. Please try again.",
        variant: "destructive",
      })
      return
    }
    invalidateTasks(queryClient)
    toast({
      title: "Task deleted",
      description: `"${task.title}" has been removed.`,
    })
  }, [queryClient, toast])

  const handleChangeTaskStatus = useCallback(async (id: string, newStatus: TaskStatus) => {
    const existingTask = tasks.find((task) => task.id === id)
    const completedAtValue =
      newStatus === "completed" ? existingTask?.completedAt ?? new Date().toISOString() : null
    const { error } = await supabase
      .from("tasks")
      .update({ status: newStatus, completed_at: completedAtValue })
      .eq("id", Number(id))

    if (error) {
      console.error("Error updating task status:", error)
      toast({
        title: "Update failed",
        description: "We couldn't change the task status. Please try again.",
        variant: "destructive",
      })
      return
    }

    invalidateTasks(queryClient)
    toast({
      title: "Status updated",
      description: `Marked as ${newStatus.replace("-", " ")}.`,
    })
  }, [queryClient, tasks, toast])

  const handleToggleTaskStatus = useCallback(async (task: Task) => {
    const next =
      task.status === "completed" ? "in-progress" : task.status === "pending" ? "in-progress" : "completed"
    await handleChangeTaskStatus(task.id, next)
  }, [handleChangeTaskStatus])

  const handleOpenEditDialog = useCallback((task: Task) => {
    if (!isAdmin) {
      const normalizedAssignee = normalizeValue(task.assignee)
      if (
        normalizedAssignee !== normalizeValue(currentUsername) &&
        normalizedAssignee !== normalizeValue(currentAssignee)
      ) {
        toast({
          title: "Edit restricted",
          description: "You can only edit tasks assigned to you.",
          variant: "destructive",
        })
        return
      }
    }

    setEditingTask(task)
    const editAssigneeValue = isAdmin ? task.assignee || "none" : currentUsername
    updateEditForm(() => ({
      title: task.title,
      description: task.description,
      status: task.status,
      priority: task.priority,
      dueDate: task.dueDate,
      assignee: editAssigneeValue,
      client_id: task.client_id ? String(task.client_id) : "none",
      clientName: task.client_name || "",
    }))
    setClientSearch(task.client_name || "")
    setDescriptionLimited((prev) => ({ ...prev, edit: false }))
    setShowEditDialog(true)
  }, [currentAssignee, currentUsername, isAdmin, toast, updateEditForm])

  const handleSaveTask = useCallback(async () => {
    if (!editingTask || !user) return
    if (!currentAssignee) {
      toast({
        title: "Unable to edit",
        description: "Please sign in again and try once more.",
        variant: "destructive",
      })
      return
    }
    if (
      !isAdmin &&
      normalizeValue(editingTask.assignee) !== normalizeValue(currentUsername) &&
      normalizeValue(editingTask.assignee) !== normalizeValue(currentAssignee)
    ) {
      toast({
        title: "Edit restricted",
        description: "You can only modify tasks assigned to you.",
        variant: "destructive",
      })
      return
    }

    let assigneeUsernameForSave: string | null = editingTask.assignee
    if (isAdmin) {
      if (editForm.assignee && editForm.assignee.trim()) {
        assigneeUsernameForSave = editForm.assignee.trim()
      } else if (editForm.assignee === "none") {
        assigneeUsernameForSave = ""
      } else if (editingTask.assignee) {
        assigneeUsernameForSave = editingTask.assignee
      }
    } else {
      assigneeUsernameForSave = currentUsername
    }

    if ((!assigneeUsernameForSave || !assigneeUsernameForSave.trim()) && !isAdmin) {
      assigneeUsernameForSave = currentUsername
    }

    let clientIdForUpdate = editForm.client_id
    if ((!clientIdForUpdate || clientIdForUpdate === "none") && clientSearch.trim()) {
      const matched = clients.find(
        (client) => client.name.toLowerCase() === clientSearch.trim().toLowerCase(),
      )
      if (matched) {
        clientIdForUpdate = String(matched.id)
      }
    }

    const completedAtForUpdate =
      editForm.status === "completed"
        ? editingTask.completedAt ?? new Date().toISOString()
        : null
    const limitedDescription = enforceCharLimit(editForm.description, 150)
    if (limitedDescription.limited) {
      setDescriptionLimited((state) => ({ ...state, edit: true }))
    }

    const { error } = await supabase
      .from("tasks")
      .update({
        title: editForm.title,
        description: limitedDescription.value,
        status: editForm.status,
        priority: editForm.priority,
        due_date: editForm.dueDate,
        assignee: assigneeUsernameForSave ?? null,
        completed_at: completedAtForUpdate,
        client_id:
          clientIdForUpdate && clientIdForUpdate !== "none" ? Number(clientIdForUpdate) : null,
      })
      .eq("id", Number(editingTask.id))

    if (error) {
      console.error("Failed to update task:", error)
      toast({
        title: "Update failed",
        description: "We couldn't save changes to that task.",
        variant: "destructive",
      })
      return
    }

    invalidateTasks(queryClient)
    toast({
      title: "Task updated",
      description: `"${editForm.title}" has been saved.`,
    })
    setShowEditDialog(false)
    setEditingTask(null)
    setClientSearch("")
  }, [clientSearch, clients, currentAssignee, currentUsername, editForm, editingTask, isAdmin, queryClient, toast, updateEditForm, user])

  return (
    <div className="space-y-4 md:space-y-6">
      <header className="flex flex-col gap-4 md:gap-5">
        <TaskStats
          total={statsTasks.length}
          pending={pendingTasksCount}
          inProgress={inProgressTasksCount}
          completed={completedTasksCount}
          overdue={overdueTasks.length}
          activeType={showOverdueOnly ? "overdue" : (filter as TaskStatsProps["activeType"])}
          onSelect={handleSelectKpi}
        />
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 md:gap-4">
          <div className="flex items-center gap-3 rounded-lg border border-border bg-card px-4 py-2.5 w-full sm:w-auto">
            <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground whitespace-nowrap">View by</span>
            <Tabs
              value={dateMode}
              onValueChange={(value) => setDateMode(value as TaskDateMode)}
              className="w-full sm:w-auto sm:min-w-[210px]"
            >
              <TabsList className="inline-flex rounded-full bg-muted/40 p-1 w-full sm:w-auto">
                <TabsTrigger value="due" className="rounded-full px-3 py-1.5 text-sm flex-1 sm:flex-initial">
                  Due date
                </TabsTrigger>
                <TabsTrigger value="created" className="rounded-full px-3 py-1.5 text-sm flex-1 sm:flex-initial">
                  Created date
                </TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          <div className="flex items-center justify-end gap-3">
            {(showOverdueOnly || filter !== "all") && (
              <Button
                variant="ghost"
                size="default"
                onClick={() => {
                  setShowOverdueOnly(false)
                  setFilter("all")
                }}
                className="text-muted-foreground hover:text-foreground whitespace-nowrap"
              >
                Back to all tasks
              </Button>
            )}
            <Button 
              onClick={handleOpenAdd} 
              size="default"
              className="w-full sm:w-auto whitespace-nowrap"
            >
              <TaskIcon.Plus className="w-4 h-4" /> Add New Task
            </Button>
          </div>
        </div>
      </header>

      <TaskFilters
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        statusFilter={filter}
        onStatusChange={setFilter}
        assigneeFilter={assigneeFilter}
        onAssigneeChange={setAssigneeFilter}
        showBy={showBy}
        onShowByChange={setShowBy}
        dateMode={dateMode}
        onDateModeChange={setDateMode}
        selectedMonth={selectedMonth}
        onSelectedMonthChange={setSelectedMonth}
        selectedYear={selectedYear}
        onSelectedYearChange={setSelectedYear}
        assignees={assigneeOptions}
        onResetFilters={() => {
          setSearchQuery("")
          setFilter("all")
          setShowBy("month")
          setSelectedMonth(defaultMonth)
          setSelectedYear(defaultYear)
          setClientSearch("")
          setDateMode("due")
          updateAddForm((prev) => ({ ...prev, client_id: "none" }))
          if (isAdmin) {
            setAssigneeFilter("all")
          }
        }}
        isAdmin={isAdmin}
      />

      <TaskList
        tasks={tasksToDisplay}
        loading={loading}
        searchQuery={searchQuery}
        statusFilter={filter}
        onOpenTask={(task) => {
          setViewingTask(task)
          setShowViewDialog(true)
        }}
        onEditTask={handleOpenEditDialog}
        onDeleteTask={handleDeleteTask}
        onStatusChange={handleChangeTaskStatus}
        getPriorityBadge={getPriorityColor}
        getStatusBadge={getStatusBadgeClasses}
        getStatusIconColor={getStatusColor}
        getAssigneeLabel={getAssigneeLabel}
        formatDisplayDate={formatDisplayDate}
        formatDisplayDateTime={formatDisplayDateTime}
        isOverdue={isOverdue}
        dateMode={dateMode}
      />

      <TaskDialogAdd
        open={showAddDialog}
        loading={loading}
        formData={addForm}
        clients={clients}
        assigneeOptions={assigneeOptions}
        isAdmin={isAdmin}
        descriptionLimited={descriptionLimited.add}
        onOpenChange={setShowAddDialog}
        onFormChange={updateAddForm}
        onSubmit={handleAddTask}
      />

      <TaskDialogEdit
        open={showEditDialog}
        loading={loading}
        task={editingTask}
        formData={editForm}
        clients={clients}
        assigneeOptions={assigneeOptions}
        isAdmin={isAdmin}
        descriptionLimited={descriptionLimited.edit}
        onOpenChange={(open) => {
          setShowEditDialog(open)
          if (!open) setEditingTask(null)
        }}
        onFormChange={updateEditForm}
        onSubmit={handleSaveTask}
      />

      <TaskDialogView
        open={showViewDialog}
        task={viewingTask}
        onOpenChange={setShowViewDialog}
        onEdit={handleOpenEditDialog}
        onDelete={handleDeleteTask}
        onToggleStatus={handleToggleTaskStatus}
        formatDisplayDate={formatDisplayDate}
        formatDisplayDateTime={formatDisplayDateTime}
        getAssigneeLabel={getAssigneeLabel}
      />
    </div>
  )
}

