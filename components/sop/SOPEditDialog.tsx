import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { Button } from "@/components/ui/button"
import type { SopEditDialogProps } from "./types"
import { SOP_CATEGORIES, type SopStatus } from "@/lib/sop/types"
import { SOPUploadZone } from "./SOPUploadZone"

const STATUS_OPTIONS: SopStatus[] = ["draft", "active", "achieved"]

export function SOPEditDialog({
  open,
  sop,
  canManage,
  formState,
  isDragOver,
  uploading,
  fileInputRef,
  onOpenChange,
  onFormChange,
  onSubmit,
  onDragOver,
  onDragLeave,
  onDrop,
  onUploadClick,
  onFileInputChange,
}: SopEditDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl bg-card border border-border">
        <DialogHeader>
          <DialogTitle className="text-foreground">{sop ? "Edit SOP" : "Create SOP"}</DialogTitle>
          <DialogDescription className="text-muted-foreground">
            {sop ? "Update SOP metadata and attach new revisions." : "Provide SOP information and upload files."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="sop-title">SOP Name</Label>
              <Input
                id="sop-title"
                value={formState.title}
                onChange={(event) =>
                  onFormChange((prev) => ({
                    ...prev,
                    title: event.target.value,
                  }))
                }
                placeholder="e.g., Quality Audit Checklist"
                autoFocus
                disabled={!canManage}
                maxLength={120}
              />
              <p className="text-xs text-muted-foreground">Max 120 characters.</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sop-category">Audit Category</Label>
              <Select
                value={formState.category}
                onValueChange={(value) =>
                  onFormChange((prev) => ({
                    ...prev,
                    category: value as typeof prev.category,
                  }))
                }
                disabled={!canManage}
              >
                <SelectTrigger id="sop-category">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SOP_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category} className="capitalize">
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sop-status">Status</Label>
              <Select
                value={formState.status}
                onValueChange={(value) =>
                  onFormChange((prev) => ({
                    ...prev,
                    status: value as SopStatus,
                  }))
                }
              >
                <SelectTrigger id="sop-status">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((status) => (
                    <SelectItem key={status} value={status} className="capitalize">
                      {status}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="sop-summary">Summary / Notes</Label>
            <Textarea
              id="sop-summary"
              value={formState.summary}
              onChange={(event) =>
                onFormChange((prev) => ({
                  ...prev,
                  summary: event.target.value,
                }))
              }
              rows={3}
              placeholder="Short description or key highlights for this SOP."
              disabled={!canManage}
              maxLength={600}
              className="wrap-anywhere whitespace-pre-wrap"
            />
            <p className="text-xs text-muted-foreground">Max 600 characters.</p>
          </div>

          <SOPUploadZone
            canManage={canManage}
            uploading={uploading}
        isDragOver={isDragOver}
            onDragOver={onDragOver}
            onDragLeave={onDragLeave}
            onDrop={onDrop}
            onClickUpload={onUploadClick}
          />
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx"
            multiple
            hidden
            onChange={onFileInputChange}
            disabled={!canManage}
          />

          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            {canManage && (
              <Button onClick={onSubmit} className="bg-primary hover:bg-primary/90">
                {sop ? "Save Changes" : "Create SOP"}
              </Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

