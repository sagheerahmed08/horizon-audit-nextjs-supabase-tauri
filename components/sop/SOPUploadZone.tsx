import { CloudUploadIcon } from "./icons"
import type { SopUploadZoneProps } from "./types"
import { cn } from "@/lib/utils"

export function SOPUploadZone({
  canManage,
  uploading,
  isDragOver,
  onDragOver,
  onDragLeave,
  onDrop,
  onClickUpload,
}: SopUploadZoneProps) {
  return (
    <div
      className={cn(
        "rounded-xl border-2 border-dashed transition p-6 text-center",
        canManage ? "cursor-pointer" : "cursor-not-allowed opacity-60",
        isDragOver ? "border-primary bg-primary/10" : "border-border",
      )}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      onClick={() => canManage && onClickUpload()}
      aria-disabled={!canManage}
      role="button"
    >
      <div className="flex flex-col items-center gap-2 text-sm text-muted-foreground">
        <CloudUploadIcon className="w-6 h-6" aria-hidden />
        <span>Drag and drop PDF/DOC/DOCX files here, or click to browse.</span>
        <span className="text-xs text-muted-foreground/80">
          Uploading a file will increment the minor version automatically.
        </span>
      </div>
      {(uploading || isDragOver) && (
        <p className="mt-3 text-xs text-primary">{uploading ? "Uploading…" : "Release to upload"}</p>
      )}
    </div>
  )
}


