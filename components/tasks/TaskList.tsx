import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import type { Task, TaskDateMode } from "@/lib/tasks/types"
import { groupTasksByDate } from "@/lib/tasks/utils"
import { TaskTable } from "./TaskTable"
import { TaskCard } from "./TaskCard"
import { format } from "date-fns"

interface TaskListProps {
  tasks: Task[]
  loading: boolean
  searchQuery: string
  statusFilter: string
  onOpenTask: (task: Task) => void
  onEditTask: (task: Task) => void
  onDeleteTask: (task: Task) => void
  onStatusChange: (id: string, status: Task["status"]) => void
  getPriorityBadge: (priority: Task["priority"]) => string
  getStatusBadge: (status: Task["status"]) => string
  getStatusIconColor: (status: Task["status"]) => string
  getAssigneeLabel: (assignee: string) => string
  formatDisplayDate: (date: string) => string
  formatDisplayDateTime: (date: string | null | undefined) => string
  isOverdue: (date: string) => boolean
  dateMode: TaskDateMode
}

function TaskListComponent({
  tasks,
  loading,
  searchQuery,
  statusFilter,
  onOpenTask,
  onEditTask,
  onDeleteTask,
  onStatusChange,
  getPriorityBadge,
  getStatusBadge,
  getStatusIconColor,
  getAssigneeLabel,
  formatDisplayDate,
  formatDisplayDateTime,
  isOverdue,
  dateMode,
}: TaskListProps) {
  if (loading) {
    return (
      <div className="space-y-4 md:space-y-6">
        {[...Array(3)].map((_, index) => (
          <Card key={index} className="border border-border bg-card p-4 md:p-6">
            <div className="space-y-4 md:space-y-5">
              <div className="space-y-2">
                <Skeleton className="h-4 md:h-5 w-32 md:w-40" />
                <Skeleton className="h-2 w-full" />
              </div>
              <div className="space-y-3 md:space-y-4">
                {[...Array(2)].map((__, taskIndex) => (
                  <Skeleton key={taskIndex} className="h-20 md:h-24 w-full rounded-lg" />
                ))}
              </div>
            </div>
          </Card>
        ))}
      </div>
    )
  }

  if (tasks.length === 0) {
    return (
      <Card className="p-8 md:p-12 bg-card border border-border text-center">
        <p className="text-sm md:text-base text-muted-foreground">
          {searchQuery
            ? "No tasks match your search"
            : statusFilter === "all"
              ? "No tasks found"
              : `No ${statusFilter.replace("-", " ")} tasks found`}
        </p>
      </Card>
    )
  }

  const grouped = groupTasksByDate(tasks, dateMode)

  return (
    <div className="space-y-4 md:space-y-6">
      {grouped.map(({ date, tasks: dateTasks }) => {
        const completed = dateTasks.filter((task) => task.status === "completed").length
        const completionPercent = Math.round((completed / dateTasks.length) * 100)

        const dateLabel = (() => {
          const taskDate = new Date(date)
          const today = new Date()
          taskDate.setHours(0, 0, 0, 0)
          today.setHours(0, 0, 0, 0)

          const diff = taskDate.getTime() - today.getTime()
          const oneDay = 24 * 60 * 60 * 1000

          if (diff === 0) return "Today"
          if (diff === -oneDay) return "Yesterday"
          if (diff === oneDay) return "Tomorrow"
          return format(taskDate, "PPPP")
        })()

        const highlightOverdue = dateMode === "due" && dateTasks.some((task) => isOverdue(task.dueDate))

        return (
          <div key={date} className="space-y-3 md:space-y-4">
            <header className="space-y-1.5 md:space-y-2">
              <div className="flex flex-wrap items-center gap-2 md:gap-3">
                <h3
                  className={`text-base md:text-lg lg:text-xl font-semibold ${
                    highlightOverdue && dateTasks.some((task) => task.status !== "completed")
                      ? "text-red-600 dark:text-red-400"
                      : "text-foreground"
                  }`}
                >
                  {dateLabel}
                </h3>
                <span className="text-xs md:text-sm text-muted-foreground">
                  ({dateTasks.length} task{dateTasks.length !== 1 ? "s" : ""})
                </span>
              </div>
              <progress
                max={100}
                value={completionPercent}
                className="block h-1 md:h-1.5 w-full overflow-hidden rounded bg-muted [&::-webkit-progress-bar]:bg-transparent [&::-webkit-progress-value]:rounded [&::-webkit-progress-value]:bg-emerald-500 [&::-moz-progress-bar]:bg-emerald-500"
              />
            </header>

            <TaskTable
              tasks={dateTasks}
              onOpenTask={onOpenTask}
              onEditTask={onEditTask}
              onDeleteTask={onDeleteTask}
              onStatusChange={onStatusChange}
              getPriorityBadge={getPriorityBadge}
              getStatusBadge={getStatusBadge}
              getStatusIconColor={getStatusIconColor}
              getAssigneeLabel={getAssigneeLabel}
              formatDisplayDate={formatDisplayDate}
              formatDisplayDateTime={formatDisplayDateTime}
            />

            <div className="md:hidden space-y-3">
              {dateTasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onOpenTask={onOpenTask}
                  onEditTask={onEditTask}
                  onDeleteTask={onDeleteTask}
                  onStatusChange={onStatusChange}
                  getPriorityBadge={getPriorityBadge}
                  getStatusBadge={getStatusBadge}
                  getStatusIconColor={getStatusIconColor}
                  getAssigneeLabel={getAssigneeLabel}
                  formatDisplayDate={formatDisplayDate}
                  formatDisplayDateTime={formatDisplayDateTime}
                />
              ))}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export const TaskList = memo(TaskListComponent)

