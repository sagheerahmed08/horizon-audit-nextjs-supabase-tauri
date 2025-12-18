import { memo } from "react"
import { Card } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { SortableTableHead } from "@/components/ui/sortable-table-head"
import { useTableSort } from "@/hooks/useTableSort"
import { Eye, Pencil } from "lucide-react"
import { TableActions } from "@/components/ui/table-actions"
import { TaskIcon } from "./TaskIcons"
import type { Task } from "@/lib/tasks/types"

interface TaskTableProps {
  tasks: Task[]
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

function TaskTableComponent({
  tasks,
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
}: TaskTableProps) {
  const { sortedData, handleSort, getSortIcon } = useTableSort<Task>(tasks, {
    customSorters: {
      createdDate: (a, b) => {
        const dateA = new Date(a.createdDate).getTime()
        const dateB = new Date(b.createdDate).getTime()
        return dateA - dateB
      },
      dueDate: (a, b) => {
        const dateA = new Date(a.dueDate).getTime()
        const dateB = new Date(b.dueDate).getTime()
        return dateA - dateB
      },
    },
  })

  return (
    <Card className="hidden md:block bg-card border border-border overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-sm md:text-base table-fixed min-w-[800px]">
          <thead className="bg-muted/50 border-b border-border">
            <tr>
              <SortableTableHead
                sortDirection={getSortIcon("title") as any}
                onSort={() => handleSort("title")}
                className="px-3 md:px-4 py-3 md:py-3 w-[28%]"
              >
                Task
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("priority") as any}
                onSort={() => handleSort("priority")}
                className="px-3 md:px-4 py-3 md:py-3 w-[15%]"
              >
                Priority
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("assignee") as any}
                onSort={() => handleSort("assignee")}
                className="px-3 md:px-4 py-3 md:py-3 w-[18%]"
              >
                Assignee
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("client_name") as any}
                onSort={() => handleSort("client_name")}
                className="px-3 md:px-4 py-3 md:py-3 w-[15%]"
              >
                Client
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("dueDate") as any}
                onSort={() => handleSort("dueDate")}
                className="px-3 md:px-4 py-3 md:py-3 w-[16%]"
              >
                Created / Due
              </SortableTableHead>
              <SortableTableHead
                sortDirection={getSortIcon("status") as any}
                onSort={() => handleSort("status")}
                className="px-3 md:px-4 py-3 md:py-3 w-[18%]"
              >
                Status
              </SortableTableHead>
              <th className="px-3 md:px-4 py-3 md:py-3 text-right text-xs font-semibold text-muted-foreground uppercase tracking-wider w-[10%]">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {sortedData.map((task) => (
              <tr
                key={task.id}
                className={`hover:bg-muted/30 transition-colors ${task.status === "completed" ? "opacity-75" : ""}`}
              >
                <td className="px-3 md:px-4 py-3 md:py-4">
                  <div className="flex items-center gap-3">
                    <div className={`shrink-0 ${getStatusIconColor(task.status)}`}>
                      {task.status === "completed" ? <TaskIcon.CheckCircle className="h-6 w-6" /> : <TaskIcon.Circle className="h-6 w-6" />}
                    </div>
                    <div className="min-w-0 flex-1">
                      <h4
                        className={`font-semibold text-foreground truncate ${
                          task.status === "completed" ? "line-through text-muted-foreground" : ""
                        }`}
                      >
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-xs text-muted-foreground truncate max-w-md mt-1">{task.description}</p>
                      )}
                    </div>
                  </div>
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4">
                  <span className={`text-xs px-2 py-1 rounded-full ${getPriorityBadge(task.priority)} capitalize`}>
                    {task.priority}
                  </span>
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4">
                  <span className="text-sm text-foreground">{getAssigneeLabel(task.assignee)}</span>
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4">
                  {task.client_name ? (
                    <span className="text-sm text-foreground">{task.client_name}</span>
                  ) : (
                    <span className="text-sm text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4">
                  <div className="flex flex-col gap-2 text-xs text-muted-foreground">
                    <div>
                      <span className="font-medium text-foreground/70">Created</span>
                      <div>{formatDisplayDateTime(task.createdDate)}</div>
                    </div>
                    <div>
                      <span className="font-medium text-foreground/70">Due</span>
                      <div>{formatDisplayDate(task.dueDate)}</div>
                    </div>
                  </div>
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4 align-top">
                  <div className="flex flex-col gap-3 md:min-w-[220px]">
                    <Select
                      value={task.status}
                      onValueChange={(value: Task["status"]) => onStatusChange(task.id, value)}
                    >
                      <SelectTrigger className={`w-full md:w-32 h-9 md:h-10 text-xs md:text-sm border ${getStatusBadge(task.status)}`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent className="bg-card border border-border">
                        <SelectItem value="pending">Pending</SelectItem>
                        <SelectItem value="in-progress">In Progress</SelectItem>
                        <SelectItem value="completed">Completed</SelectItem>
                      </SelectContent>
                    </Select>
                    {task.completedAt && (
                      <div className="flex flex-col text-xs text-muted-foreground">
                        <span className="font-medium text-foreground/70">Completed</span>
                        <span>{formatDisplayDateTime(task.completedAt)}</span>
                      </div>
                    )}
                  </div>
                </td>
                <td className="px-3 md:px-4 py-3 md:py-4">
                  <TableActions
                    actions={[
                      {
                        label: "View",
                        icon: <Eye className="h-4 w-4" />,
                        onClick: () => onOpenTask(task),
                      },
                      {
                        label: "Edit",
                        icon: <Pencil className="h-4 w-4" />,
                        onClick: () => onEditTask(task),
                      },
                      {
                        label: "Delete",
                        icon: <TaskIcon.Trash2 className="h-4 w-4" />,
                        onClick: () => onDeleteTask(task),
                        variant: "destructive",
                        requiresConfirm: true,
                        confirmTitle: "Delete task?",
                        confirmDescription: `This will permanently remove "${task.title}". This action cannot be undone.`,
                      },
                    ]}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  )
}

export const TaskTable = memo(TaskTableComponent)

