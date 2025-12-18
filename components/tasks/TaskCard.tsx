import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Eye } from "lucide-react"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import type { Task } from "@/lib/tasks/types"
import { TaskIcon } from "./TaskIcons"

interface TaskCardProps {
  task: Task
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
}

function TaskCardComponent({
  task,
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
}: TaskCardProps) {
  return (
    <Card
      className={`p-4 md:p-5 bg-card border border-border hover:border-primary/50 transition-colors ${
        task.status === "completed" ? "opacity-75" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <div className={`mt-1 shrink-0 ${getStatusIconColor(task.status)}`}>
          {task.status === "completed" ? <TaskIcon.CheckCircle className="h-6 w-6" /> : <TaskIcon.Circle className="h-6 w-6" />}
        </div>
        <div className="flex-1 min-w-0">
          <h3
            className={`font-semibold text-foreground wrap-break-word ${
              task.status === "completed" ? "line-through text-muted-foreground" : ""
            }`}
          >
            {task.title}
          </h3>
          {task.description && <p className="text-sm text-muted-foreground mt-1 wrap-break-word">{task.description}</p>}
          <div className="flex flex-wrap gap-2 mt-3">
            <span className={`text-xs px-2 py-1 rounded-full ${getPriorityBadge(task.priority)} capitalize`}>{task.priority}</span>
            {task.client_name && (
              <span className="text-xs px-2 py-1 rounded-full bg-purple-500/20 text-purple-600 dark:text-purple-400">
                {task.client_name}
              </span>
            )}
            <span className="text-xs px-2 py-1 rounded-full bg-primary/20 text-primary">{getAssigneeLabel(task.assignee)}</span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-border">
        <Select value={task.status} onValueChange={(value: Task["status"]) => onStatusChange(task.id, value)}>
          <SelectTrigger className={`w-full h-9 md:h-10 border ${getStatusBadge(task.status)}`}>
            <SelectValue />
          </SelectTrigger>
          <SelectContent className="bg-card border border-border">
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="in-progress">In Progress</SelectItem>
            <SelectItem value="completed">Completed</SelectItem>
          </SelectContent>
        </Select>

        <div className="flex flex-wrap gap-4 text-xs text-muted-foreground">
          <div className="flex flex-col">
            <span className="font-medium text-foreground/70">Created</span>
            <span>{formatDisplayDateTime(task.createdDate)}</span>
          </div>
          <div className="flex flex-col">
            <span className="font-medium text-foreground/70">Due</span>
            <span>{formatDisplayDate(task.dueDate)}</span>
          </div>
          {task.completedAt && (
            <div className="flex flex-col">
              <span className="font-medium text-foreground/70">Completed</span>
              <span>{formatDisplayDateTime(task.completedAt)}</span>
            </div>
          )}
        </div>

        <div className="flex gap-2">
          <Button
            variant="outline"
            size="default"
            onClick={(event) => {
              event.stopPropagation()
              onOpenTask(task)
            }}
            className="flex-1 h-9 md:h-10"
          >
            <Eye className="h-4 w-4" />
            <span className="ml-2">View</span>
          </Button>
          <Button
            variant="outline"
            size="default"
            onClick={(event) => {
              event.stopPropagation()
              onEditTask(task)
            }}
            className="flex-1 h-9 md:h-10"
          >
            <TaskIcon.PenSquare className="h-4 w-4" />
            <span className="ml-2">Edit</span>
          </Button>
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button
                variant="outline"
                size="default"
                onClick={(event) => event.stopPropagation()}
                className="flex-1 h-9 md:h-10 text-red-600 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/20"
              >
                <TaskIcon.Trash2 className="h-4 w-4" />
                <span className="ml-2">Delete</span>
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete task?</AlertDialogTitle>
                <AlertDialogDescription>
                  This action cannot be undone. This will permanently delete "{task.title}".
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => onDeleteTask(task)}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Delete
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </div>
    </Card>
  )
}

export const TaskCard = memo(TaskCardComponent)

