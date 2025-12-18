import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { Task, TaskPriority, TaskStatus } from "@/lib/tasks/types"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useMemo } from "react"

interface TaskDialogEditProps {
  open: boolean
  loading: boolean
  task: Task | null
  formData: {
    title: string
    description: string
    status: TaskStatus
    priority: TaskPriority
    dueDate: string
    assignee: string
    client_id: string
    clientName: string
  }
  clients: Array<{ id: number; name: string }>
  assigneeOptions: Array<{ username: string; label: string }>
  isAdmin: boolean
  descriptionLimited: boolean
  onOpenChange: (open: boolean) => void
  onFormChange: (updater: (prev: TaskDialogEditProps["formData"]) => TaskDialogEditProps["formData"]) => void
  onSubmit: () => void
}

export function TaskDialogEdit({
  open,
  loading,
  task,
  formData,
  clients,
  assigneeOptions,
  isAdmin,
  descriptionLimited,
  onOpenChange,
  onFormChange,
  onSubmit,
}: TaskDialogEditProps) {
  const selectedClient = useMemo(
    () => clients.find((client) => String(client.id) === formData.client_id) || null,
    [clients, formData.client_id],
  )

  const clientSuggestions = useMemo(() => {
    const query = formData.clientName.trim().toLowerCase()
    if (!query) {
      return clients.slice(0, 6)
    }
    return clients
      .filter((client) => client.name.toLowerCase().includes(query))
      .slice(0, 6)
  }, [clients, formData.clientName])

  if (!task) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg bg-card border border-border">
        <DialogHeader className="border-b border-border pb-4">
          <DialogTitle className="text-left text-foreground">Edit task</DialogTitle>
          <DialogDescription className="text-left text-xs text-muted-foreground">
            Update status, priority, or assignment to keep work accurate and on track.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-task-title">Title</Label>
            <Input
              id="edit-task-title"
              value={formData.title}
              onChange={(event) => onFormChange((prev) => ({ ...prev, title: event.target.value }))}
              placeholder="Task title"
              disabled={loading}
            />
          </div>

          <div className="flex flex-col gap-2">
            <Label htmlFor="edit-task-description">Description</Label>
            <Textarea
              id="edit-task-description"
              value={formData.description}
              onChange={(event) =>
                onFormChange((prev) => ({ ...prev, description: event.target.value }))
              }
              rows={4}
              placeholder="Details for the assignee"
              disabled={loading}
              maxLength={150}
            />
            <div className="text-right text-xs text-muted-foreground">
              {formData.description.length}/150 characters
            </div>
            {descriptionLimited && (
              <p className="text-xs text-amber-600 dark:text-amber-400">
                Description has been truncated to 150 characters.
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Status</Label>
              <Select
                value={formData.status}
                onValueChange={(value: TaskStatus) => onFormChange((prev) => ({ ...prev, status: value }))}
                disabled={loading}
              >
                <SelectTrigger className="border-border bg-background/80">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="in-progress">In Progress</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col gap-2">
              <Label>Priority</Label>
              <Select
                value={formData.priority}
                onValueChange={(value: TaskPriority) => onFormChange((prev) => ({ ...prev, priority: value }))}
                disabled={loading}
              >
                <SelectTrigger className="border-border bg-background/80">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="flex flex-col gap-2">
              <Label>Due date</Label>
              <Input
                type="date"
                value={formData.dueDate}
                onChange={(event) => onFormChange((prev) => ({ ...prev, dueDate: event.target.value }))}
                disabled={loading}
              />
            </div>

            <div className="flex flex-col gap-2">
              <Label>Assignee</Label>
              <Select
                value={formData.assignee}
                onValueChange={(value) => onFormChange((prev) => ({ ...prev, assignee: value }))}
                disabled={loading || !isAdmin}
              >
                <SelectTrigger className="border-border bg-background/80">
                  <SelectValue placeholder={isAdmin ? "Select user" : "Assigned to you"} />
                </SelectTrigger>
                <SelectContent className="bg-card border border-border">
                  {isAdmin ? (
                    <>
                      <SelectItem value="none">Unassigned</SelectItem>
                      {assigneeOptions.map((option) => (
                        <SelectItem key={option.username} value={option.username}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </>
                  ) : (
                    <SelectItem value={formData.assignee}>{formData.assignee}</SelectItem>
                  )}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Label>Client</Label>
            <Input
              value={formData.clientName}
              onChange={(event) =>
                onFormChange((prev) => ({
                  ...prev,
                  clientName: event.target.value,
                  client_id: "none",
                }))
              }
              placeholder="Type any client name"
              disabled={loading}
            />
            <p className="text-xs text-muted-foreground">
              Client doesn&apos;t need to exist in your master list—just enter the name you want to track.
            </p>
            {selectedClient && (
              <div className="text-xs text-muted-foreground">
                Selected: <span className="font-medium text-foreground">{selectedClient.name}</span>
              </div>
            )}
            {clientSuggestions.length > 0 && (
              <div className="max-h-48 overflow-y-auto rounded-lg border border-border bg-card">
                {clientSuggestions.map((client) => (
                  <button
                    key={client.id}
                    type="button"
                    onClick={() => {
                      onFormChange((prev) => ({
                        ...prev,
                        client_id: String(client.id),
                        clientName: client.name,
                      }))
                    }}
                    className="flex w-full items-center justify-between px-3 py-2 text-sm text-left hover:bg-muted/40"
                  >
                    <span>{client.name}</span>
                    {String(client.id) === formData.client_id && <span className="text-xs text-primary">Selected</span>}
                  </button>
                ))}
              </div>
            )}
            {(formData.clientName || "").trim() && clientSuggestions.length === 0 && (
              <div className="text-xs text-muted-foreground">
                No matching saved clients. We&apos;ll keep “{formData.clientName}” on the task.
              </div>
            )}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button variant="outline" onClick={() => onOpenChange(false)} disabled={loading}>
              Cancel
            </Button>
            <Button onClick={onSubmit} className="bg-primary hover:bg-primary/90" disabled={loading}>
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

