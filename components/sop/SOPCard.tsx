import { Button } from "@/components/ui/button"
import { EyeIcon } from "lucide-react"
import { DownloadIcon, EditIcon, TrashIcon } from "./icons"
import type { SopRecord } from "@/lib/sop/types"
import { categoryColors, statusBadges } from "./constants"

interface SopCardProps {
  sop: SopRecord
  canManage: boolean
  onOpenDetail: (sop: SopRecord) => void
  onEdit: (sop: SopRecord) => void
  onDelete: (sop: SopRecord) => Promise<void> | void
  onDownloadLatest: (sop: SopRecord) => void
  onDownloadVersion: (sopId: string, version: string) => void
}

export function SOPCard({
  sop,
  canManage,
  onOpenDetail,
  onEdit,
  onDelete,
  onDownloadLatest,
  onDownloadVersion,
}: SopCardProps) {
  return (
    <article
      key={sop.id}
      className="group relative bg-card border border-border/80 rounded-2xl p-5 shadow-sm focus-within:ring-2 focus-within:ring-primary/70 transition"
    >
      <button
        type="button"
        onClick={() => onOpenDetail(sop)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault()
            onOpenDetail(sop)
          }
        }}
        className="absolute inset-0 focus:outline-none"
        aria-label={`Open ${sop.title}`}
      />
      <div className="relative z-10 space-y-3 pointer-events-none">
        <div className="flex items-start justify-between gap-3">
          <div className="flex-1 space-y-1">
            <h3 className="text-base font-semibold text-foreground line-clamp-2">{sop.title}</h3>
            <div className="flex items-center gap-2 text-xs">
              <span className={`px-2 py-1 rounded-full capitalize ${categoryColors[sop.category]}`}>{sop.category}</span>
              <span className={`px-2 py-1 rounded-full capitalize ${statusBadges[sop.status]}`}>{sop.status}</span>
            </div>
          </div>
          <span className="px-2 py-1 text-xs font-medium text-primary bg-primary/10 rounded-md">
            {sop.downloadVersion ?? sop.currentVersion}
          </span>
        </div>
        {sop.summary && (
          <p className="text-xs text-muted-foreground line-clamp-3 min-h-[42px] wrap-anywhere">{sop.summary}</p>
        )}
        <div className="text-[11px] text-muted-foreground">Updated {new Date(sop.lastUpdated).toLocaleDateString()}</div>
      </div>
      <div className="relative z-20 mt-4 flex items-center justify-end gap-1">
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={(e) => {
            e.stopPropagation()
            onOpenDetail(sop)
          }}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950/20"
          aria-label="View details"
        >
          <EyeIcon className="w-4 h-4" />
        </Button>
        {canManage && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation()
              onEdit(sop)
            }}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
            aria-label="Edit SOP"
          >
            <EditIcon className="w-4 h-4" />
          </Button>
        )}
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={async (e) => {
            e.stopPropagation()
            if (sop.downloadVersion) {
              await onDownloadVersion(sop.id, sop.downloadVersion)
            } else {
              onDownloadLatest(sop)
            }
          }}
          className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
          aria-label="Download latest SOP"
        >
          <DownloadIcon className="w-4 h-4" />
        </Button>
        {canManage && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={(e) => {
              e.stopPropagation()
              onDelete(sop)
            }}
            className="h-8 w-8 p-0 text-muted-foreground hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20"
            aria-label="Delete SOP"
          >
            <TrashIcon className="w-4 h-4" />
          </Button>
        )}
      </div>
    </article>
  )
}
