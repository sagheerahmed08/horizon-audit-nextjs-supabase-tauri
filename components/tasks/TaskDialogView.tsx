import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import type { Task } from "@/lib/tasks/types"
import { TaskIcon } from "./TaskIcons"

interface TaskDialogViewProps {
  open: boolean
  task: Task | null
  onOpenChange: (open: boolean) => void
  onEdit: (task: Task) => void
  onDelete: (task: Task) => void
  onToggleStatus: (task: Task) => void
  formatDisplayDate: (date: string) => string
  formatDisplayDateTime: (date: string | null | undefined) => string
  getAssigneeLabel: (assignee: string) => string
}

export function TaskDialogView({
  open,
  task,
  onOpenChange,
  onEdit,
  onDelete,
  onToggleStatus,
  formatDisplayDate,
  formatDisplayDateTime,
  getAssigneeLabel,
}: TaskDialogViewProps) {
  if (!task) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border border-border">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-left text-foreground">{task.title}</DialogTitle>
          <DialogDescription className="text-left text-xs text-muted-foreground">
            Task Details
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {task.description && (
            <section className="rounded-lg border border-border/60 bg-muted/20 p-4">
              <h3 className="text-sm font-semibold text-foreground">Summary</h3>
              <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">{task.description}</p>
            </section>
          )}

          <section className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Assignee</span>
              <p className="mt-1 text-foreground font-medium">{getAssigneeLabel(task.assignee)}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Priority</span>
              <p className="mt-1 capitalize text-foreground font-medium">{task.priority}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Client</span>
              <p className="mt-1 text-foreground font-medium">{task.client_name ?? "—"}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Status</span>
              <p className="mt-1 text-foreground font-medium capitalize">{task.status}</p>
            </div>
          </section>

          <section className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Created</span>
              <p className="mt-1 text-foreground font-medium">{formatDisplayDateTime(task.createdDate)}</p>
            </div>
            <div>
              <span className="text-xs uppercase tracking-wide text-muted-foreground">Due</span>
              <p className="mt-1 text-foreground font-medium">{formatDisplayDate(task.dueDate)}</p>
            </div>
            {task.completedAt && (
              <div>
                <span className="text-xs uppercase tracking-wide text-muted-foreground">Completed</span>
                <p className="mt-1 text-foreground font-medium">{formatDisplayDateTime(task.completedAt)}</p>
              </div>
            )}
          </section>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => onToggleStatus(task)}>
              {task.status === "completed" ? "Mark as in progress" : "Mark as complete"}
            </Button>
            <Button variant="outline" onClick={() => onEdit(task)}>
              Edit
            </Button>
            <Button variant="destructive" onClick={() => onDelete(task)}>
              Delete
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

