import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Button } from "@/components/ui/button"
import { DownloadIcon, TrashIcon } from "./icons"
import { categoryColors, statusBadges } from "./constants"
import { SOP_CATEGORIES, type SopStatus } from "@/lib/sop/types"
import type { SopDetailDialogProps } from "./types"
import { Skeleton } from "@/components/ui/skeleton"

const STATUS_OPTIONS: SopStatus[] = ["draft", "active", "achieved"]

export function SOPDetailDialog({
  open,
  sop,
  files,
  filesLoading,
  canManage,
  downloadVersion,
  onOpenChange,
  onStatusChange,
  onCategoryChange,
  onSetDownloadVersion,
  onDeleteFile,
  onDownloadFile,
}: SopDetailDialogProps) {
  const effectiveVersion = downloadVersion ?? sop?.currentVersion ?? "v1.0"

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl bg-card border border-border">
        {sop ? (
          <DialogHeader>
            <DialogTitle className="text-foreground">{sop.title}</DialogTitle>
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className={`px-2 py-1 rounded-full capitalize ${categoryColors[sop.category]}`}>
                {sop.category}
              </span>
              <span className={`px-2 py-1 rounded-full capitalize ${statusBadges[sop.status]}`}>
                {sop.status}
              </span>
              <span className="px-2 py-1 rounded-full bg-primary/10 text-primary">{effectiveVersion}</span>
            </div>
            <DialogDescription className="text-xs text-muted-foreground">
              Updated {new Date(sop.lastUpdated).toLocaleDateString()}
            </DialogDescription>
          </DialogHeader>
        ) : (
          <DialogHeader>
            <DialogTitle className="text-foreground">Loading SOP…</DialogTitle>
          </DialogHeader>
        )}

        {sop && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Status</Label>
                <Select
                  value={sop.status}
                  onValueChange={(value: SopStatus) => {
                    if (!canManage) return
                    void onStatusChange(value)
                  }}
                  disabled={!canManage}
                >
                  <SelectTrigger>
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
              <div className="space-y-2">
                <Label>Category</Label>
                <Select
                  value={sop.category}
                  onValueChange={(value) => {
                    if (!canManage) return
                    void onCategoryChange(value as typeof sop.category)
                  }}
                  disabled={!canManage}
                >
                  <SelectTrigger>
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
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-foreground uppercase tracking-wider">
                Version history
              </h4>
              <p className="text-xs text-muted-foreground">
                Download button will use version: {effectiveVersion}
              </p>
              {filesLoading ? (
                <div className="space-y-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <Skeleton key={`detail-skeleton-${index}`} className="h-20 w-full rounded-lg" />
                  ))}
                </div>
              ) : files.length === 0 ? (
                <p className="text-sm text-muted-foreground">No files uploaded yet.</p>
              ) : (
                <div className="space-y-3 max-h-64 overflow-auto pr-1">
                  {files.map((file) => (
                    <div
                      key={file.id}
                      className="flex items-start gap-3 rounded-lg border border-border/80 px-4 py-3"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground wrap-anywhere">
                          {file.file_name}
                          <span className="ml-2 text-xs text-muted-foreground">{file.version}</span>
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Uploaded {new Date(file.created_at).toLocaleString()}
                        </p>
                        {file.notes && (
                          <p className="text-xs text-muted-foreground mt-1 whitespace-pre-wrap wrap-anywhere">
                            {file.notes}
                          </p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="icon"
                          onClick={() => onDownloadFile(file)}
                          aria-label={`Download ${file.file_name}`}
                        >
                          <DownloadIcon className="w-4 h-4" />
                        </Button>
                        {canManage && (
                          <Button
                            variant={effectiveVersion === file.version ? "default" : "outline"}
                            size="icon"
                            onClick={() => onSetDownloadVersion(file)}
                            aria-label={`Set ${file.version} as download version`}
                            className={
                              effectiveVersion === file.version
                                ? "bg-emerald-600 hover:bg-emerald-600 text-white"
                                : ""
                            }
                          >
                            <span className="text-xs font-semibold">Set</span>
                          </Button>
                        )}
                        {canManage && (
                          <Button
                            variant="destructive"
                            size="icon"
                            onClick={() => onDeleteFile(file)}
                            aria-label={`Delete ${file.file_name}`}
                          >
                            <TrashIcon className="w-4 h-4" />
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="flex justify-end">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Close
              </Button>
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
