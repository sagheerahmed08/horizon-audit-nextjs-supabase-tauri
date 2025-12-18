import type { ChangeEvent, DragEvent, RefObject } from "react"
import type { SopCategory, SopFileRecord, SopRecord, SopStatus } from "@/lib/sop/types"

export interface SopListFilters {
  query: string
  status: "all" | SopStatus
  category: "all" | SopCategory
}

export interface SopListProps {
  sops: SopRecord[]
  loading: boolean
  hasMore: boolean
  totalCount: number
  filteredCount: number
  filters: SopListFilters
  onFiltersChange: (filters: SopListFilters) => void
  onLoadMore: () => void
  onOpenDetail: (sop: SopRecord) => void
  onEdit: (sop: SopRecord) => void
  onDelete: (sop: SopRecord) => Promise<void> | void
  onDownloadLatest: (sop: SopRecord) => void
  onDownloadVersion: (sopId: string, version: string) => void
  canManage: boolean
}

export interface SopEditDialogState {
  title: string
  category: SopCategory
  status: SopStatus
  summary: string
}

export interface SopEditDialogProps {
  open: boolean
  sop: SopRecord | null
  canManage: boolean
  formState: SopEditDialogState
  isDragOver: boolean
  uploading: boolean
  fileInputRef: RefObject<HTMLInputElement | null>
  onOpenChange: (open: boolean) => void
  onFormChange: (updater: (prev: SopEditDialogState) => SopEditDialogState) => void
  onSubmit: () => Promise<void> | void
  onDragOver: (event: DragEvent<HTMLDivElement>) => void
  onDragLeave: (event: DragEvent<HTMLDivElement>) => void
  onDrop: (event: DragEvent<HTMLDivElement>) => void
  onUploadClick: () => void
  onFileInputChange: (event: ChangeEvent<HTMLInputElement>) => void
}

export interface SopDetailDialogProps {
  open: boolean
  sop: SopRecord | null
  files: SopFileRecord[]
  filesLoading: boolean
  canManage: boolean
  downloadVersion?: string
  onOpenChange: (open: boolean) => void
  onStatusChange: (status: SopStatus) => Promise<void> | void
  onCategoryChange: (category: SopCategory) => Promise<void> | void
  onSetDownloadVersion: (file: SopFileRecord) => Promise<void> | void
  onDeleteFile: (file: SopFileRecord) => Promise<void> | void
  onDownloadFile: (file: SopFileRecord) => void
}

export interface SopUploadZoneProps {
  canManage: boolean
  uploading: boolean
  isDragOver?: boolean
  onClickUpload: () => void
  onDrop: (event: DragEvent<HTMLDivElement>) => void
  onDragOver: (event: DragEvent<HTMLDivElement>) => void
  onDragLeave: (event: DragEvent<HTMLDivElement>) => void
}

export interface SopSearchBarProps {
  value: string
  onChange: (event: ChangeEvent<HTMLInputElement>) => void
  placeholder?: string
  className?: string
}

